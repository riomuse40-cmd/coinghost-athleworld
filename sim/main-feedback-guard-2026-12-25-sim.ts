// フィードバック送信の表示名検証と送信間隔制限
// (packet main-feedback-guard-2026-12-25, SPEC-2026-12-24.2):
// the shipped sendFeedback handler runs against an in-memory
// database built from the real migrations, and every check
// asserts on the stored feedback rows themselves (name value,
// row count, stored timestamp), never on source strings.
// Interval: 30s per sender (playerId, or the cleaned display
// name when no playerId rides along) — long enough to stop
// flooding, short enough that a player who spots a second bug
// right after sending is only briefly held. Display names use
// the existing cleanName rule (control chars stripped, 12-char
// cap, empty falls back to 名無しの狐), same as chat/presence.
//
//   bun sim/main-feedback-guard-2026-12-25-sim.ts
import { readFileSync, readdirSync } from "node:fs";
import { check, finish } from "./main-slice-harness.ts";

const { Database } = await import("bun:sqlite");
const { drizzle } = await import("drizzle-orm/bun-sqlite");
const sqlite = new Database(":memory:");
for (const file of readdirSync("drizzle")
    .filter((f: string) => f.endsWith(".sql")).sort()) {
  const sql = readFileSync(`drizzle/${file}`, "utf8");
  for (const stmt of sql.split("--> statement-breakpoint"))
    if (stmt.trim()) sqlite.exec(stmt);
}
const db = drizzle(sqlite);
const ctx: any = { db: () => db };
const { Actions }: any = await import("../server/src/actions.ts");
const send = (args: any) => Actions.sendFeedback.handler(ctx, args);
const rows = (): any[] =>
  sqlite.query("SELECT player_id, name, text, at FROM feedback ORDER BY id").all();
const count = () => rows().length;

// ---------- normal single send stored as-is ----------
{
  const before = count();
  const r = await send({
    playerId: "sim-feedback-normal",
    secret: "sim-feedback-device-secret-01",
    name: "あかぎつね",
    text: "2階の階段で壁に引っかかった",
  });
  const stored = rows()[rows().length - 1];
  check("通常の1回送信は保存され表示名・本文がそのまま読める",
    r.ok === true && count() === before + 1 &&
    stored.name === "あかぎつね" &&
    stored.text === "2階の階段で壁に引っかかった",
    `ok=${r.ok} 保存名=${JSON.stringify(stored.name)} 本文=${JSON.stringify(stored.text)}`);
}

// ---------- over-long / control-char names cleaned ----------
{
  // 16 chars (the request schema's old cap) incl. newline+tab:
  // stored name must follow cleanName: control stripped, <=12.
  const r = await send({
    playerId: "sim-feedback-longname",
    secret: "sim-feedback-device-secret-01",
    name: "ながいなまえ\n\tですよーーーー",
    text: "名前の長さ確認",
  });
  const stored = rows()[rows().length - 1];
  check("長すぎる表示名・制御文字入り表示名は既存の名前規則で保存される",
    r.ok === true && stored.name.length <= 12 &&
    !/[\u0000-\u001f\u007f]/.test(stored.name) &&
    stored.name === "ながいなまえですよーーー",
    `保存名=${JSON.stringify(stored.name)} 長さ=${stored.name.length}`);
  const r2 = await send({
    playerId: "sim-feedback-emptyname",
    secret: "sim-feedback-device-secret-01",
    name: "\n\t  ",
    text: "空名の確認",
  });
  const stored2 = rows()[rows().length - 1];
  check("制御文字だけの表示名は既定表示に落ちる",
    r2.ok === true && stored2.name === "名無しの狐",
    `保存名=${JSON.stringify(stored2.name)}`);
}

// ---------- rapid resend rejected, count unchanged ----------
{
  const first = await send({
    playerId: "sim-feedback-rapid",
    secret: "sim-feedback-device-secret-01",
    name: "れんだ狐",
    text: "1回目",
  });
  const afterFirst = count();
  const second = await send({
    playerId: "sim-feedback-rapid",
    secret: "sim-feedback-device-secret-01",
    name: "れんだ狐",
    text: "間隔内の2回目",
  });
  check("間隔内の再送信は保存件数が増えず拒否応答になる",
    first.ok === true && second.ok === false &&
    count() === afterFirst &&
    typeof second.reason === "string" && second.reason.includes("30秒") &&
    !rows().some((row) => row.text === "間隔内の2回目"),
    `1回目ok=${first.ok} 2回目ok=${second.ok} 件数=${afterFirst}->${count()} 理由=${JSON.stringify(second.reason ?? "")}`);
  // a different sender is not held by someone else's interval
  const other = await send({
    playerId: "sim-feedback-other",
    secret: "sim-feedback-device-secret-01",
    name: "べつの狐",
    text: "別の送信者",
  });
  check("別の送信者は他人の送信間隔に巻き込まれない",
    other.ok === true && count() === afterFirst + 1,
    `ok=${other.ok} 件数=${count()}`);
  // anonymous sends (no playerId) are held by cleaned name
  const anon1 = await send({ name: "ななし狐", text: "匿名1回目" });
  const afterAnon = count();
  const anon2 = await send({ name: "ななし狐", text: "匿名2回目" });
  check("送信者番号なしの連投も表示名単位で止まる",
    anon1.ok === true && anon2.ok === false && count() === afterAnon,
    `1回目ok=${anon1.ok} 2回目ok=${anon2.ok} 件数=${afterAnon}->${count()}`);
}

// ---------- after the interval, sending works again ----------
{
  // move the stored timestamp back past 30s (time substitution
  // on the real stored row), then the same sender can send.
  sqlite.exec(
    `UPDATE feedback SET at = ${Date.now() - 31_000} WHERE player_id = 'sim-feedback-rapid'`,
  );
  const before = count();
  const r = await send({
    playerId: "sim-feedback-rapid",
    secret: "sim-feedback-device-secret-01",
    name: "れんだ狐",
    text: "間隔経過後の送信",
  });
  const stored = rows()[rows().length - 1];
  check("間隔経過後は同じ送信者がまた保存できる",
    r.ok === true && count() === before + 1 &&
    stored.text === "間隔経過後の送信" &&
    stored.player_id === "sim-feedback-rapid",
    `ok=${r.ok} 件数=${before}->${count()} 保存送信者=${JSON.stringify(stored.player_id)}`);
}

// ---------- impersonation of a registered sender rejected ----------
{
  const secret = "sim-feedback-secret-0123456789";
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(secret),
  );
  const hash = [...new Uint8Array(digest)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  sqlite.exec(
    `INSERT INTO online_players (id, name, secret_hash, created_at, last_seen)
     VALUES ('sim-feedback-owner', 'ほんもの狐', '${hash}', ${Date.now()}, 0)`,
  );
  const before = count();
  const fake = await send({
    playerId: "sim-feedback-owner",
    secret: "sim-feedback-wrong-secret-9999",
    name: "ほんもの狐",
    text: "なりすまし送信",
  });
  const noSecret = await send({
    playerId: "sim-feedback-owner",
    name: "ほんもの狐",
    text: "秘密なしなりすまし送信",
  });
  const real = await send({
    playerId: "sim-feedback-owner",
    secret,
    name: "ほんもの狐",
    text: "本人の送信",
  });
  check("登録済み送信者のなりすましは保存されず本人の送信だけ通る",
    fake.ok === false && noSecret.ok === false &&
    real.ok === true && count() === before + 1 &&
    !rows().some((row) => row.text === "なりすまし送信") &&
    !rows().some((row) => row.text === "秘密なしなりすまし送信") &&
    rows().some((row) => row.text === "本人の送信"),
    `なりすましok=${fake.ok} 秘密なしok=${noSecret.ok} 本人ok=${real.ok} 件数=${before}->${count()}`);
}

finish();
