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
//   (the developer cheat works on the public server too,
//    gated by its code, same as inside Muse)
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
import { and, eq } from "drizzle-orm";
import type { LibSQLDatabase } from "drizzle-orm/libsql";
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
  // the developer cheat is available on the public server
  // too; the code check inside the action is the gate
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


// ---------- Googleアカウント連携 ----------
// Optional Google sign-in for the public server. When
// GOOGLE_CLIENT_ID + GOOGLE_CLIENT_SECRET are set (Render
// env vars; see deploy/README.md for the Google Cloud
// Console steps), /auth/google runs the OAuth authorization
// code flow and links the Google account (`sub`) to a fox
// identity (player_id):
//   - first login from a device that already has a fox:
//     the client first POSTs /auth/link with its current
//     playerId + secret, so that very fox becomes the
//     Google account's fox — name, rating, wallet, trade
//     and save slots carry over, nothing is reset;
//   - later logins on any device return the same fox.
// A login mints an extra credential (only its SHA-256 is
// stored in account_credentials) which the actions accept
// alongside the original device secret; neither replaces
// the other. Logout revokes that session credential; a
// device with no identity of its own asks logout for a
// fresh device credential (keepFox) so its fox — save
// included — keeps working logged out. Save slots of a
// linked fox key on the player
// (resolveSaveOwner in actions.ts), and linking copies the
// device-keyed slots over so the tower follows the account.
// Without the env vars every /auth route reports
// google:false and the game plays exactly as before.
// GOOGLE_AUTH_URL / GOOGLE_TOKEN_URL / GOOGLE_USERINFO_URL
// override Google's endpoints for local mock testing only.
const googleClientId = process.env.GOOGLE_CLIENT_ID ?? "";
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET ?? "";
const googleConfigured = !!(googleClientId && googleClientSecret);
const sessionSecret =
  process.env.SESSION_SECRET || googleClientSecret;
const GOOGLE_AUTH_URL =
  process.env.GOOGLE_AUTH_URL ??
  "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN_URL =
  process.env.GOOGLE_TOKEN_URL ?? "https://oauth2.googleapis.com/token";
const GOOGLE_USERINFO_URL =
  process.env.GOOGLE_USERINFO_URL ??
  "https://openidconnect.googleapis.com/v1/userinfo";
const SESSION_MAX_AGE = 180 * 24 * 60 * 60; // 180 days

type Db = LibSQLDatabase<typeof schema>;
const dbx = () => db as Db;

const b64url = (bytes: Uint8Array) =>
  Buffer.from(bytes).toString("base64url");
const randomToken = (n = 32) =>
  b64url(crypto.getRandomValues(new Uint8Array(n)));

async function sha256HexAuth(value: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value),
  );
  return [...new Uint8Array(digest)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function signPayload(payload: object): Promise<string> {
  const body = b64url(new TextEncoder().encode(JSON.stringify(payload)));
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(sessionSecret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign(
    "HMAC", key, new TextEncoder().encode(body));
  return `${body}.${b64url(new Uint8Array(sig))}`;
}

async function verifyPayload<T>(token: string): Promise<T | null> {
  const dot = token.lastIndexOf(".");
  if (dot < 1 || !sessionSecret) return null;
  const body = token.slice(0, dot);
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(sessionSecret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"],
  );
  let sig: Uint8Array;
  try {
    sig = new Uint8Array(Buffer.from(token.slice(dot + 1), "base64url"));
  } catch {
    return null;
  }
  const ok = await crypto.subtle.verify(
    "HMAC", key, sig, new TextEncoder().encode(body));
  if (!ok) return null;
  try {
    return JSON.parse(
      Buffer.from(body, "base64url").toString("utf8")) as T;
  } catch {
    return null;
  }
}

function cookieValue(req: Request, name: string): string {
  const header = req.headers.get("cookie") ?? "";
  for (const part of header.split(";")) {
    const eqAt = part.indexOf("=");
    if (eqAt > 0 && part.slice(0, eqAt).trim() === name)
      return decodeURIComponent(part.slice(eqAt + 1).trim());
  }
  return "";
}

function publicOrigin(req: Request, url: URL): string {
  const env = (process.env.PUBLIC_URL ?? "").replace(/\/+$/, "");
  if (env) return env;
  if (process.env.CG_TRUST_PROXY === "1") {
    const proto = req.headers.get("x-forwarded-proto") ?? "https";
    const host = req.headers.get("x-forwarded-host") ??
      req.headers.get("host") ?? url.host;
    return `${proto}://${host}`;
  }
  return url.origin;
}

function setCookie(
  name: string, value: string, maxAge: number, secure: boolean,
): string {
  return `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; ` +
    `SameSite=Lax; Max-Age=${maxAge}${secure ? "; Secure" : ""}`;
}

interface SessionPayload {
  playerId: string;
  sub: string;
  cred: string;
  exp: number;
}
interface LinkPayload {
  playerId: string;
  saveOwner: string;
  exp: number;
}

async function readSession(req: Request): Promise<SessionPayload | null> {
  const raw = cookieValue(req, "cg_session");
  if (!raw) return null;
  const payload = await verifyPayload<SessionPayload>(raw);
  if (!payload || payload.exp < Date.now()) return null;
  return payload;
}

function redirect(location: string, cookies: string[] = []): Response {
  const headers = new Headers({ location });
  for (const c of cookies) headers.append("set-cookie", c);
  return new Response(null, { status: 302, headers });
}

async function handleAuth(
  req: Request, url: URL,
): Promise<Response> {
  const origin = publicOrigin(req, url);
  const secure = origin.startsWith("https://");
  const redirectUri =
    process.env.GOOGLE_REDIRECT_URI || `${origin}/auth/google/callback`;

  if (url.pathname === "/auth/status" && req.method === "GET") {
    const session = googleConfigured ? await readSession(req) : null;
    if (!session)
      return Response.json({ google: googleConfigured, loggedIn: false });
    const [player, account] = await Promise.all([
      dbx().select({ name: schema.onlinePlayers.name })
        .from(schema.onlinePlayers)
        .where(eq(schema.onlinePlayers.id, session.playerId))
        .limit(1),
      dbx().select({ email: schema.googleAccounts.email })
        .from(schema.googleAccounts)
        .where(eq(schema.googleAccounts.sub, session.sub))
        .limit(1),
    ]);
    return Response.json({
      google: true,
      loggedIn: true,
      playerId: session.playerId,
      // the device credential this login minted; the client
      // stores it as its account secret so every action
      // proves the same fox. Same-origin + SameSite=Lax
      // cookie only, never readable cross-origin.
      credential: session.cred,
      name: player[0]?.name ?? "",
      email: account[0]?.email ?? "",
    });
  }

  if (url.pathname === "/auth/link" && req.method === "POST") {
    if (!googleConfigured)
      return Response.json({ ok: false, reason: "unconfigured" });
    let body: { playerId?: unknown; secret?: unknown };
    try {
      body = (await req.json()) as typeof body;
    } catch {
      return Response.json({ ok: false, reason: "bad json" }, { status: 400 });
    }
    const playerId = typeof body.playerId === "string" ? body.playerId : "";
    const secret = typeof body.secret === "string" ? body.secret : "";
    if (!/^[A-Za-z0-9_-]{8,64}$/.test(playerId) ||
        secret.length < 16 || secret.length > 128)
      return Response.json({ ok: false, reason: "bad identity" }, { status: 400 });
    const hash = await sha256HexAuth(secret);
    const [player, cred] = await Promise.all([
      dbx().select({ secretHash: schema.onlinePlayers.secretHash })
        .from(schema.onlinePlayers)
        .where(eq(schema.onlinePlayers.id, playerId))
        .limit(1),
      dbx().select({ playerId: schema.accountCredentials.playerId })
        .from(schema.accountCredentials)
        .where(eq(schema.accountCredentials.secretHash, hash))
        .limit(1),
    ]);
    const primary = player[0]?.secretHash === hash;
    if (!primary && cred[0]?.playerId !== playerId)
      return Response.json({ ok: false, reason: "not your fox" }, { status: 403 });
    const payload: LinkPayload = {
      playerId,
      saveOwner: primary ? `device:${hash}` : `player:${playerId}`,
      exp: Date.now() + 10 * 60 * 1000,
    };
    return Response.json(
      { ok: true },
      { headers: { "set-cookie": setCookie(
        "cg_link", await signPayload(payload), 600, secure) } },
    );
  }

  if (url.pathname === "/auth/google" && req.method === "GET") {
    if (!googleConfigured) return redirect("/?google=unconfigured");
    const state = randomToken(24);
    const auth = new URL(GOOGLE_AUTH_URL);
    auth.searchParams.set("client_id", googleClientId);
    auth.searchParams.set("redirect_uri", redirectUri);
    auth.searchParams.set("response_type", "code");
    auth.searchParams.set("scope", "openid email profile");
    auth.searchParams.set("state", state);
    auth.searchParams.set("prompt", "select_account");
    return redirect(auth.toString(), [
      setCookie("cg_oauth_state", state, 600, secure),
    ]);
  }

  if (url.pathname === "/auth/google/callback" && req.method === "GET") {
    const clear = [
      setCookie("cg_oauth_state", "", 0, secure),
      setCookie("cg_link", "", 0, secure),
    ];
    if (!googleConfigured) return redirect("/?google=unconfigured", clear);
    const code = url.searchParams.get("code") ?? "";
    const state = url.searchParams.get("state") ?? "";
    if (!code || !state || state !== cookieValue(req, "cg_oauth_state"))
      return redirect("/?google=error", clear);
    try {
      const tokenRes = await fetch(GOOGLE_TOKEN_URL, {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          code,
          client_id: googleClientId,
          client_secret: googleClientSecret,
          redirect_uri: redirectUri,
          grant_type: "authorization_code",
        }),
      });
      if (!tokenRes.ok) return redirect("/?google=error", clear);
      const token = (await tokenRes.json()) as { access_token?: string };
      if (!token.access_token) return redirect("/?google=error", clear);
      const infoRes = await fetch(GOOGLE_USERINFO_URL, {
        headers: { authorization: `Bearer ${token.access_token}` },
      });
      if (!infoRes.ok) return redirect("/?google=error", clear);
      const info = (await infoRes.json()) as {
        sub?: string; email?: string; name?: string;
      };
      if (!info.sub) return redirect("/?google=error", clear);
      const now = Date.now();
      const existing = await dbx()
        .select()
        .from(schema.googleAccounts)
        .where(eq(schema.googleAccounts.sub, info.sub))
        .limit(1);
      const linkRaw = cookieValue(req, "cg_link");
      const link = linkRaw
        ? await verifyPayload<LinkPayload>(linkRaw)
        : null;
      const cred = randomToken(32);
      const credHash = await sha256HexAuth(cred);
      let playerId = existing[0]?.playerId ?? "";
      let outcome = "ok";
      if (playerId) {
        await dbx().update(schema.googleAccounts)
          .set({ email: info.email ?? existing[0]?.email ?? "",
            lastLoginAt: now })
          .where(eq(schema.googleAccounts.sub, info.sub));
      } else if (link && link.exp > now) {
        // first Google login for this fox: link it, and copy
        // its device-keyed save slots to the player key so
        // the tower follows the account from now on
        playerId = link.playerId;
        outcome = "linked";
        await dbx().insert(schema.googleAccounts).values({
          sub: info.sub, playerId, email: info.email ?? "",
          createdAt: now, lastLoginAt: now,
        });
        if (link.saveOwner !== `player:${playerId}`) {
          const slots = await dbx().select().from(schema.saves)
            .where(eq(schema.saves.owner, link.saveOwner));
          for (const slot of slots)
            await dbx().insert(schema.saves)
              .values({ ...slot, owner: `player:${playerId}` })
              .onConflictDoNothing();
          const clocks = await dbx().select().from(schema.ghostAccrual)
            .where(eq(schema.ghostAccrual.owner, link.saveOwner));
          for (const clock of clocks)
            await dbx().insert(schema.ghostAccrual)
              .values({ ...clock, owner: `player:${playerId}` })
              .onConflictDoNothing();
        }
      } else {
        // a brand-new fox for this Google account
        playerId = `g-${randomToken(12).replace(/[^A-Za-z0-9_-]/g, "x")}`;
        outcome = "new";
        await dbx().insert(schema.onlinePlayers).values({
          id: playerId,
          name: (info.name ?? "").trim().slice(0, 12) || "名無しの狐",
          secretHash: credHash,
          createdAt: now,
          lastSeen: 0,
        });
        await dbx().insert(schema.googleAccounts).values({
          sub: info.sub, playerId, email: info.email ?? "",
          createdAt: now, lastLoginAt: now,
        });
      }
      await dbx().insert(schema.accountCredentials).values({
        secretHash: credHash, playerId, kind: "google",
        createdAt: now, lastUsedAt: now,
      }).onConflictDoNothing();
      const session: SessionPayload = {
        playerId, sub: info.sub, cred,
        exp: now + SESSION_MAX_AGE * 1000,
      };
      return redirect(`/?google=${outcome}`, [
        ...clear,
        setCookie("cg_session", await signPayload(session),
          SESSION_MAX_AGE, secure),
      ]);
    } catch (e) {
      console.error("google callback failed:", e);
      return redirect("/?google=error", clear);
    }
  }

  // Is this identity still valid for that fox? The client
  // asks when it holds a Google-minted credential but no
  // session (logged out in another tab, session expired):
  // a revoked credential must never keep playing, or its
  // saves would land in a device-keyed slot nobody reads.
  if (url.pathname === "/auth/verify" && req.method === "POST") {
    if (!googleConfigured)
      return Response.json({ valid: false, reason: "unconfigured" });
    let body: { playerId?: unknown; secret?: unknown };
    try {
      body = (await req.json()) as typeof body;
    } catch {
      return Response.json({ valid: false }, { status: 400 });
    }
    const playerId = typeof body.playerId === "string" ? body.playerId : "";
    const secret = typeof body.secret === "string" ? body.secret : "";
    if (!/^[A-Za-z0-9_-]{8,64}$/.test(playerId) ||
        secret.length < 16 || secret.length > 128)
      return Response.json({ valid: false });
    const hash = await sha256HexAuth(secret);
    const [player, cred] = await Promise.all([
      dbx().select({ secretHash: schema.onlinePlayers.secretHash })
        .from(schema.onlinePlayers)
        .where(eq(schema.onlinePlayers.id, playerId))
        .limit(1),
      dbx().select({ playerId: schema.accountCredentials.playerId })
        .from(schema.accountCredentials)
        .where(eq(schema.accountCredentials.secretHash, hash))
        .limit(1),
    ]);
    return Response.json({
      valid: player[0]?.secretHash === hash ||
        cred[0]?.playerId === playerId,
    });
  }

  if (url.pathname === "/auth/logout" && req.method === "POST") {
    const session = await readSession(req);
    let keepFox = false;
    try {
      const body = (await req.json()) as { keepFox?: unknown };
      keepFox = body.keepFox === true;
    } catch {
      // a bodyless logout is the plain kind
    }
    let credential = "";
    if (session) {
      const hash = await sha256HexAuth(session.cred);
      await dbx().delete(schema.accountCredentials)
        .where(and(
          eq(schema.accountCredentials.secretHash, hash),
          eq(schema.accountCredentials.playerId, session.playerId),
        ));
      if (keepFox) {
        // The device has no identity of its own to fall back
        // to (its fox came from this Google login): hand it a
        // fresh device credential for the same fox, so the
        // save, name, rating and wallet keep working here
        // after logout and a later Google login lands on the
        // very same fox again. The revoked session credential
        // stays revoked.
        credential = randomToken(32);
        await dbx().insert(schema.accountCredentials).values({
          secretHash: await sha256HexAuth(credential),
          playerId: session.playerId, kind: "device",
          createdAt: Date.now(), lastUsedAt: Date.now(),
        }).onConflictDoNothing();
      }
    }
    return Response.json(
      credential ? { ok: true, credential } : { ok: true },
      { headers: { "set-cookie": setCookie("cg_session", "", 0, secure) } },
    );
  }

  return Response.json({ error: { message: "not found" } }, { status: 404 });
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
    if (url.pathname.startsWith("/auth/")) {
      if (rateLimited(clientIp(req, srv)))
        return Response.json(
          { error: { message: "too many requests; slow down" } },
          { status: 429 },
        );
      return handleAuth(req, url);
    }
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
