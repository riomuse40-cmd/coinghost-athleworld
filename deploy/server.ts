// Public server for コインゴースト アスレワールド.
//
// One Bun process serves the built client and answers the game's
// actions at POST /actions, running the very same
// server/src/actions.ts as the Muse build (see sdk-shim.ts), so
// online duels, chat, rankings, the trade exchange and ratings
// all work for anyone who opens the URL — LINE included.
//
// Database, in order:
//   TURSO_DATABASE_URL (+ TURSO_AUTH_TOKEN) — Turso/libSQL over
//     HTTPS. This is the free-hosting route: the compute host's
//     disk may be wiped on every sleep/restart, the data is not.
//   DATABASE_PATH — a local SQLite file. For a VM with a real
//     disk (Oracle Always Free) or local testing.
//   neither — ./data/game.db next to the working directory.
//
// Environment:
//   PORT                 listen port (hosts inject this; 8080)
//   CG_ALLOW_DEV_CHEAT   "1" re-enables the developer cheat
//                        action. Leave unset in public: the code
//                        is known, and it must not mint coins
//                        for every visitor.
//   CG_CLAIM_LEGACY_SAVES "1" only for the one open that adopts
//                        a carried-over database's unowned save
//                        (see resolveSaveOwner); unset after.
//   CG_TRUST_PROXY       "1" when a reverse proxy (Caddy, the
//                        host's router) sets X-Forwarded-For, so
//                        rate limits key on the real visitor.
import { Database } from "bun:sqlite";
import { createClient } from "@libsql/client/web";
import { drizzle as drizzleLibsql } from "drizzle-orm/libsql";
import { drizzle as drizzleBunSqlite } from "drizzle-orm/bun-sqlite";
import { existsSync, mkdirSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { Actions } from "../server/src/actions";
import * as schema from "../server/src/schema";
import type { Ctx } from "./sdk-shim";


// Works both unbundled (deploy/server.ts) and bundled
// (deploy/dist-server/server.js): the repo root is the first
// ancestor holding the migrations and the built client.
const rootDir = [
  resolve(import.meta.dir, ".."),
  resolve(import.meta.dir, "../.."),
  process.cwd(),
].find(
  (dir) =>
    existsSync(join(dir, "drizzle")) &&
    existsSync(join(dir, "deploy", "dist-client")),
) ?? resolve(import.meta.dir, "..");
const clientDir = join(rootDir, "deploy", "dist-client");
const migrationsDir = join(rootDir, "drizzle");
const port = Number(process.env.PORT ?? 8080);

// ---------- database ----------
type Exec = (sql: string) => Promise<void>;
let db: unknown;
let execSql: Exec;
let queryAll: (sql: string) => Promise<Record<string, unknown>[]>;

const tursoUrl = process.env.TURSO_DATABASE_URL;
if (tursoUrl) {
  const client = createClient({
    url: tursoUrl,
    authToken: process.env.TURSO_AUTH_TOKEN,
  });
  db = drizzleLibsql(client, { schema });
  execSql = async (sql) => {
    await client.execute(sql);
  };
  queryAll = async (sql) => {
    const res = await client.execute(sql);
    return res.rows as unknown as Record<string, unknown>[];
  };
  console.log("database: Turso/libSQL (remote)");
} else {
  const dbPath = resolve(
    process.env.DATABASE_PATH ?? join(rootDir, "data", "game.db"),
  );
  mkdirSync(dirname(dbPath), { recursive: true });
  const sqlite = new Database(dbPath, { create: true });
  sqlite.exec("PRAGMA journal_mode = WAL;");
  sqlite.exec("PRAGMA synchronous = NORMAL;");
  db = drizzleBunSqlite(sqlite, { schema });
  execSql = async (sql) => {
    sqlite.exec(sql);
  };
  queryAll = async (sql) =>
    sqlite.query(sql).all() as Record<string, unknown>[];
  console.log(`database: local SQLite file ${dbPath}`);
}

// Apply drizzle/*.sql in filename order, once each. The same
// migrations the Muse build applies, so both databases have the
// identical shape and a database can move between them.
async function migrate() {
  await execSql(
    "CREATE TABLE IF NOT EXISTS _cg_migrations (" +
      "name TEXT PRIMARY KEY, applied_at INTEGER NOT NULL)",
  );
  const done = new Set(
    (await queryAll("SELECT name FROM _cg_migrations")).map((r) =>
      String(r.name),
    ),
  );
  const files = readdirSync(migrationsDir)
    .filter((f) => f.endsWith(".sql"))
    .sort();
  for (const file of files) {
    if (done.has(file)) continue;
    const sql = readFileSync(join(migrationsDir, file), "utf8");
    for (const statement of sql.split("--> statement-breakpoint")) {
      const trimmed = statement.trim();
      if (trimmed) await execSql(trimmed);
    }
    await execSql(
      `INSERT INTO _cg_migrations (name, applied_at) VALUES ('${file}', ${Date.now()})`,
    );
    console.log(`migration applied: ${file}`);
  }
}

const unavailable = (what: string) =>
  new Proxy(
    {},
    {
      get() {
        throw new Error(`${what} is not available on the public server`);
      },
    },
  );

function makeCtx(): Ctx {
  return {
    slug: "2dopunwarudoasure",
    invocationId: crypto.randomUUID(),
    spaceDir: rootDir,
    db: () => db,
    viewer: undefined,
    // save slots key on the device account secret here, while
    // inside Muse they key on the signed-in viewer
    publicServer: true,
    claimLegacySaves: process.env.CG_CLAIM_LEGACY_SAVES === "1",
    blobs: unavailable("blobs"),
    emit: () => undefined,
    invalidateQueries: () => undefined,
    agent: unavailable("agent"),
    inference: unavailable("inference"),
    tool: unavailable("tool"),
  };
}

// ---------- rate limit ----------
// The arena heartbeat alone is 5 requests/second/player; 1200 a
// minute per address leaves room for a household behind one NAT
// while still blunting a script hammering the free tier.
const RATE_LIMIT_PER_MINUTE = 1200;
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function rateLimited(ip: string): boolean {
  const now = Date.now();
  const bucket = rateBuckets.get(ip);
  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(ip, { count: 1, resetAt: now + 60_000 });
    if (rateBuckets.size > 10_000) {
      for (const [key, value] of rateBuckets)
        if (now > value.resetAt) rateBuckets.delete(key);
    }
    return false;
  }
  bucket.count += 1;
  return bucket.count > RATE_LIMIT_PER_MINUTE;
}

function clientIp(req: Request, server: Bun.Server<unknown>): string {
  if (process.env.CG_TRUST_PROXY === "1") {
    const forwarded = req.headers.get("x-forwarded-for");
    if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return server.requestIP(req)?.address ?? "unknown";
}

// ---------- static client ----------
const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
};

async function serveStatic(req: Request, pathname: string): Promise<Response> {
  const rel = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
  // never serve anything outside the built client
  const filePath = resolve(clientDir, rel);
  if (!filePath.startsWith(clientDir) || !existsSync(filePath)) {
    // unknown paths get the game page (the client has no router,
    // but a mistyped or LINE-rewritten URL should still land in
    // the game, not on a 404)
    const index = Bun.file(join(clientDir, "index.html"));
    return new Response(index, {
      headers: { "content-type": MIME[".html"]!, "cache-control": "no-cache" },
    });
  }
  const ext = rel.slice(rel.lastIndexOf("."));
  const hashed = /-[a-z0-9]{8,}\./.test(rel);
  const headers: Record<string, string> = {
    "content-type": MIME[ext] ?? "application/octet-stream",
    "cache-control": hashed
      ? "public, max-age=31536000, immutable"
      : "no-cache",
  };
  // pre-gzipped siblings written by deploy/build.ts keep the
  // free bandwidth allowance for actual play
  const gzPath = `${filePath}.gz`;
  if (
    (req.headers.get("accept-encoding") ?? "").includes("gzip") &&
    existsSync(gzPath)
  ) {
    headers["content-encoding"] = "gzip";
    headers["vary"] = "Accept-Encoding";
    return new Response(Bun.file(gzPath), { headers });
  }
  return new Response(Bun.file(filePath), { headers });
}

// ---------- actions ----------
const MAX_BODY_BYTES = 3_000_000; // a save document caps at 2 MB

async function handleAction(req: Request): Promise<Response> {
  const text = await req.text();
  if (text.length > MAX_BODY_BYTES)
    return Response.json(
      { error: { message: "request too large" } },
      { status: 413 },
    );
  let body: { action?: unknown; args?: unknown };
  try {
    body = JSON.parse(text) as typeof body;
  } catch {
    return Response.json(
      { error: { message: "invalid JSON" } },
      { status: 400 },
    );
  }
  const name = typeof body.action === "string" ? body.action : "";
  const definition = (
    Actions as Record<string, (typeof Actions)[keyof typeof Actions]>
  )[name];
  if (!definition)
    return Response.json(
      { error: { message: `unknown action: ${name}` } },
      { status: 404 },
    );
  // the developer cheat stays off in public unless explicitly
  // enabled; answer as a plain refusal so the client behaves
  if (name === "devCheat" && process.env.CG_ALLOW_DEV_CHEAT !== "1")
    return Response.json({ data: { ok: false, disabled: true } });
  let args: unknown;
  try {
    args = definition.request.parse(body.args ?? {});
  } catch (e) {
    return Response.json(
      {
        error: {
          message:
            e instanceof Error ? e.message : "invalid request arguments",
        },
      },
      { status: 400 },
    );
  }
  try {
    const result = await definition.handler(makeCtx() as never, args as never);
    return Response.json({ data: definition.response.parse(result) });
  } catch (e) {
    console.error(`action ${name} failed:`, e);
    return Response.json(
      { error: { message: "the server hit a problem; try again" } },
      { status: 500 },
    );
  }
}

await migrate();

const server = Bun.serve({
  port,
  // a waking free host plus a slow phone should not drop the
  // first save load mid-flight
  idleTimeout: 60,
  async fetch(req, srv) {
    const url = new URL(req.url);
    if (url.pathname === "/healthz")
      return Response.json({ ok: true, game: "coinghost-athleworld" });
    if (url.pathname === "/actions") {
      if (req.method !== "POST")
        return Response.json(
          { error: { message: "POST only" } },
          { status: 405 },
        );
      if (rateLimited(clientIp(req, srv)))
        return Response.json(
          { error: { message: "too many requests; slow down" } },
          { status: 429 },
        );
      return handleAction(req);
    }
    if (req.method !== "GET" && req.method !== "HEAD")
      return new Response("method not allowed", { status: 405 });
    return serveStatic(req, url.pathname);
  },
});

console.log(`コインゴースト アスレワールド public server on :${server.port}`);
