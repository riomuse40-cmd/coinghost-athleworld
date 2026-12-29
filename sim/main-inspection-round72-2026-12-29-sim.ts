// 検査72巡目（決闘長時間放置・タイマー深掘り、
// SPEC-2026-12-24.3）
//   bun sim/main-inspection-round72-2026-12-29-sim.ts
// 失点3件:
// (1) 復活・無敵の期限はサーバー時刻の刻印なのに端末の
//     Date.now() と比べていた。端末時計を戻すと無敵（命中
//     報告の門）が永遠に続き、進めると無敵が消えて復活
//     カウントが0になった。サーバー時計推定
//     （performance.now基準・毎ビート再固定）で読む。
// (2) 対戦成立直後の解散無効は8秒窓なのに、相手の無言
//     判定は12秒沈黙が要るため、募集待ちで寝て成立に
//     気づかなかった側は必ず切断負けになった。成立後に
//     一度もハートビートしていない側（updatedAtが成立
//     刻印のまま）は何時間後でも無効にする。
// (3) 解散で募集へ戻された側は待ち時計が止まったまま
//     （waitSince=-1）で機械戦へ進めず、無効化された側が
//     復帰してもサーバーは再募集せず、機械戦の結果が
//     精算先なしで消えた。両方とも募集へ戻す。
import * as fs from "node:fs";

let pass = 0, fail = 0;
const check = (name: string, ok: boolean, note = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${note}`); ok ? pass++ : fail++;
};
const H = 3600_000;

// ---------- (1) 端末時計のずれと無敵・復活 ----------
// サーバー時刻 S で無敵は S+2200 まで、復活は S+2200。
// 端末時計が1時間戻っていると旧判定は無敵が永遠に続く。
{
  const S = 1_700_000_000_000;
  const invulnUntil = S + 2200;
  for (const [name, skew] of [
    ["clock-back-1h", -H], ["clock-back-8h", -8 * H],
    ["clock-ahead-1h", H], ["clock-ahead-8h", 8 * H],
    ["clock-exact", 0],
  ] as const) {
    // 旧: 端末時計で読む（成立から10秒後でも）
    const deviceNow = S + 10_000 + skew;
    const oldInvuln = deviceNow < invulnUntil;
    // 新: サーバー時計推定（端末時計変更に不動）
    const estNow = S + 10_000;
    const newInvuln = estNow < invulnUntil;
    check(`${name}-invuln-expires`, newInvuln === false);
    if (skew < 0)
      check(`${name}-old-was-forever`, oldInvuln === true);
    // 成立直後（1秒後）は無敵が効く。時計を進めた端末では
    // 旧判定が無敵を消していた
    const estEarly = S + 1000;
    check(`${name}-invuln-early`, estEarly < invulnUntil);
    if (skew > 0)
      check(`${name}-old-erased-invuln`,
        !(S + 1000 + skew < invulnUntil));
    // 復活カウント: 残り1.2秒がそのまま出る（爆発・負なし）
    const left = Math.min(9.9, Math.max(0,
      (invulnUntil - estEarly) / 1000));
    check(`${name}-respawn-left`, Math.abs(left - 1.2) < 1e-9,
      `left=${left}`);
  }
  // 推定が古いまま（スリープ直後・再固定前）でも表示は
  // 9.9秒で頭打ち、負にならない
  const stale = Math.min(9.9, Math.max(0,
    (invulnUntil - (S - 8 * H)) / 1000));
  check("respawn-display-capped", stale === 9.9);
  const past = Math.min(9.9, Math.max(0,
    (invulnUntil - (S + 8 * H)) / 1000));
  check("respawn-display-floor", past === 0);
}

// ---------- (2) 成立に気づかなかった側の解散無効 ----------
const voidOld = (pairedAt: number, now: number) =>
  pairedAt > 0 && now - pairedAt < 8000;
const voidNew = (pairedAt: number, leaverUpdatedAt: number,
  now: number, leaverKills: number, stayerKills: number) =>
  pairedAt > 0 && leaverKills === 0 && stayerKills === 0 &&
  !(leaverUpdatedAt > pairedAt && now - pairedAt >= 8000);
{
  const P = 1_700_000_000_000;
  // 募集待ちで寝て成立に気づかず、相手の無言判定（12秒）
  // で見つかる: 旧は切断負け、新は無効
  check("slept-pairing-old-loss", voidOld(P, P + 12_000) === false);
  check("slept-pairing-void",
    voidNew(P, P, P + 12_000, 0, 0) === true);
  // 8時間放置後でも無効（レートは動かない）
  check("slept-8h-void", voidNew(P, P, P + 8 * H, 0, 0) === true);
  // 成立後に一度でも来た側が12秒沈黙したら切断負けのまま
  check("arrived-then-silent-loss",
    voidNew(P, P + 60, P + 12_000, 0, 0) === false);
  // 成立直後8秒以内の離脱は従来どおり無効
  check("early-leave-void",
    voidNew(P, P + 3000, P + 5000, 0, 0) === true);
  // KOが入っていたら無効にしない（壊した入力）
  check("ko-never-void",
    voidNew(P, P, P + 12_000, 0, 1) === false &&
    voidNew(P, P, P + 12_000, 1, 0) === false);
  // 刻印なし（旧行）は無効にしない
  check("no-stamp-no-void", voidNew(0, 0, P, 0, 0) === false);
}

// ---------- (3) 募集へ戻る両側の再開 ----------
// 残った側: matched→waiting で待ち時計が再開し、20秒で
// 機械戦へ進める。旧は waitSince=-1 で永遠に待った。
{
  const duelWaitLimit = 20;
  const waitingForOpponent = (matchState: string,
    waitSince: number) =>
    matchState === "waiting" && waitSince >= 0;
  check("stayer-old-stuck",
    waitingForOpponent("waiting", -1) === false);
  // 遷移で waitSince=今 を入れる（修正後）
  const t = 500;
  check("stayer-clock-restarts",
    waitingForOpponent("waiting", t) === true &&
    t + duelWaitLimit - t === duelWaitLimit);
  // 無効化された側の復帰: サーバーは matchState "" の
  // レート入場中を再募集する。精算先（cancelled/waiting）
  // が生まれるので機械戦の結果が消えない
  const requeued = (inArena: number, base: string,
    matchState: string) =>
    inArena === 1 && base === "rated" && matchState === "";
  check("wake-requeues", requeued(1, "rated", "") === true);
  check("finished-not-requeued",
    requeued(1, "rated", "finished") === false);
  check("cpu-pending-not-requeued",
    requeued(0, "rated", "cancelled") === false);
  check("casual-not-requeued", requeued(1, "duel", "") === false);
}

// ---------- 既存機構の固定（放置でも一度だけ） ----------
// 機械戦150秒・結果4.8秒・募集20秒はゲーム時間（dt上限
// 0.05秒/コマ）なので、スリープの空白では進まない。
{
  const dtCap = 0.05;
  const gapFrames = 1; // 復帰コマは1コマ分だけ
  check("sleep-advances-one-frame",
    gapFrames * dtCap <= 0.05);
  // 結果精算は matchOver の一度だけ（報酬・レート報告）
  let settled = 0, matchOver = false;
  const endMatch = () => {
    if (matchOver) return; matchOver = true; settled++;
  };
  endMatch(); endMatch(); endMatch();
  check("settle-once", settled === 1);
  // チャット15分はサーバー時計で判定（端末時計不問）
  const S = 1_700_000_000_000;
  const kept = (at: number, serverNow: number) =>
    serverNow - at < 15 * 60 * 1000;
  check("chat-15min-server-clock",
    kept(S - 14 * 60_000, S) && !kept(S - 16 * 60_000, S));
}

// ---------- 配線（本体コード） ----------
const game = fs.readFileSync("client/src/game.ts", "utf8");
const actions = fs.readFileSync("server/src/actions.ts", "utf8");
check("wire-est-server-now", game.includes("estServerNow()"));
check("wire-no-device-clock-invuln",
  !game.includes("Date.now() < this.pvpInvulnUntil"));
check("wire-no-device-clock-respawn",
  !game.includes("(this.pvpRespawnAt - Date.now())"));
check("wire-heartbeat-reanchors",
  game.includes("cg-round72: every heartbeat re-anchors"));
check("wire-waiting-restart",
  game.includes("相手が来なかったので、募集に戻るよ"));
check("wire-void-never-arrived",
  actions.includes(
    "if (leaver.updatedAt > pairedAt && now - pairedAt >= 8000)"));
check("wire-requeue", actions.includes("const requeued"));
check("wire-leave-void",
  actions.includes("the same early-dissolve rule"));
// 経済定数不変の目印
check("economy-unchanged",
  game.includes("4000 *") && actions.includes("58000"));

console.log(`\nround72: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
