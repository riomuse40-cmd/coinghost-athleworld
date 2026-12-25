// 引き継ぎコードの後戻り拒否（2026-12-26）:
// ギャンブルで負ける前に発行したコードを負けた後に
// 読み込んでも、コイン・所持品・進行が発行時点へ
// 戻らないことを保存実データで直接assertする。
// 空きスロット読み込みの完全一致、同じコードの
// 再読み込みで増えないこと、期限切れ・改変コードの
// 拒否、世代記録のない既存セーブの初回許可と以後の
// 世代記録も同じ置き場で測る。判定は出荷コードの
// judgeTransferImport（server/src/transfer-judge.ts、
// サーバーと画面が共有）と decodeSaveCode を使う。
//
//   bun sim/main-savecode-rollback-2026-12-26-sim.ts
//
// Exit code is non-zero if any check fails. Not imported
// by the client; this file never ships in the bundle.
import { readFileSync } from "node:fs";

const grad = { addColorStop() {} };
const ctxStub: any = new Proxy({}, {
  get(_t, p) {
    if (p === "measureText") return (s: string) => ({ width: String(s).length * 10 });
    if (p === "createLinearGradient" || p === "createRadialGradient" || p === "createPattern")
      return () => grad;
    if (p === "getImageData") return () => ({ data: new Uint8ClampedArray(4) });
    if (p === "canvas") return canvasStub;
    return (..._a: any[]) => undefined;
  },
  set() { return true; },
});
const canvasStub: any = {
  width: 390, height: 844, style: {}, parentElement: null,
  getContext: () => ctxStub,
  getBoundingClientRect: () => ({ left: 0, top: 0, width: 390, height: 844 }),
  addEventListener() {}, removeEventListener() {}, setAttribute() {},
};
(globalThis as any).window = {
  innerWidth: 390, innerHeight: 844,
  addEventListener() {}, removeEventListener() {},
  devicePixelRatio: 1,
  matchMedia: () => ({ matches: false, addEventListener() {} }),
  scrollTo() {}, scrollX: 0, scrollY: 0,
  location: { href: "http://sim/", origin: "http://sim" },
  history: { pushState() {}, replaceState() {} },
  getComputedStyle: () => ({ getPropertyValue: () => "" }),
};
(globalThis as any).document = {
  createElement: () => ({ ...canvasStub, style: {} }),
  fonts: undefined, hidden: false, addEventListener() {},
  querySelectorAll: () => [], querySelector: () => null,
  getElementById: () => null, activeElement: null,
  documentElement: {
    hasAttribute: () => false, getAttribute: () => null,
    setAttribute() {}, style: {},
    classList: { add() {}, remove() {}, toggle() {} },
  },
  body: { style: {}, classList: { add() {}, remove() {} } },
};
Object.defineProperty(globalThis, "navigator", {
  value: { hardwareConcurrency: 8, userAgent: "sim" }, configurable: true,
});
(globalThis as any).localStorage = {
  getItem: () => null, setItem() {}, removeItem() {},
};
(globalThis as any).requestAnimationFrame = () => 0;
(globalThis as any).cancelAnimationFrame = () => {};
(globalThis as any).MutationObserver =
  class { observe() {} disconnect() {} };
(globalThis as any).ResizeObserver =
  class { observe() {} disconnect() {} };

const G: any = await import("../client/src/game.ts");
const S: any = await import("../client/src/savecode.ts");
const J: any = await import("../server/src/transfer-judge.ts");

let failures = 0;
const check = (name: string, ok: boolean, detail: string) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${detail}`);
  if (!ok) failures++;
};

// 保存済みセーブの置き場（サーバーの saves 行に相当）。
// 保存は App.writeSave と同じく世代記録を進め、
// 読み込みは importTransferSave と同じ判定・刻印を行う。
type Row = { data: string; updatedAt: number };
const rows = new Map<number, Row>();
function serverSave(slot: number, save: any, now: number) {
  save.savedAt = now;
  save.recordGen = (save.recordGen ?? 0) + 1;
  rows.set(slot, { data: JSON.stringify(save), updatedAt: now });
}
function serverImport(slot: number, decoded: any, now: number) {
  const row = rows.get(slot);
  const dest = row ? JSON.parse(row.data) : null;
  const incoming = JSON.parse(JSON.stringify(decoded.save));
  const verdict = J.judgeTransferImport(
    {
      exists: !!row,
      updatedAt: row ? row.updatedAt : null,
      recordGen: dest ? dest.recordGen ?? 0 : 0,
      sameContent: dest ? J.sameSaveContent(dest, incoming) : false,
    },
    { exportedAt: decoded.info.exportedAt, recordGen: decoded.info.recordGen },
  );
  if (!verdict.ok) return { ok: false, reason: verdict.reason };
  incoming.recordGen =
    Math.max(dest ? dest.recordGen ?? 0 : 0, decoded.info.recordGen) + 1;
  incoming.savedAt = now;
  rows.set(slot, { data: JSON.stringify(incoming), updatedAt: now });
  return { ok: true, reason: verdict.reason };
}
const stored = (slot: number) => JSON.parse(rows.get(slot)!.data);
const hats = (save: any) => (save.ownedHats ?? []).length;

// 発行時刻を指定したコード（旧コードの再現にも使う）
function codeAt(save: any, slot: number, exportedAt: number): string {
  const clean = G.normalizeSave(JSON.parse(JSON.stringify(save)));
  clean.playerName = "";
  clean.savedAt = 0;
  const payload = JSON.stringify({
    app: "coinghost-athleworld", kind: "save-transfer",
    format: 1, slot, exportedAt, save: clean,
  });
  const json = new TextEncoder().encode(payload);
  const b64 = Buffer.from(json).toString("base64")
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const body = `CGSAVE1.${b64}`;
  let h = 0x811c9dc5;
  for (let i = 0; i < body.length; i++) {
    h ^= body.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return `${body}.${(h >>> 0).toString(16).padStart(8, "0")}`;
}

const T = Date.now() - 3_600_000; // 1時間前
function richSave(): any {
  const save = G.defaultSave();
  save.coins = 100_000;
  save.ownedHats = ["cap", "straw"];
  save.hat = "cap";
  save.cleared = [1, 2, 3];
  save.recordGen = 5;
  return G.normalizeSave(JSON.parse(JSON.stringify(save)));
}

// ---- 是正の本丸: 負けた後に古いコードで戻せない ----
{
  const code = codeAt(richSave(), 1, T);
  // スロット1: 発行後にギャンブルで負け、保存済み
  const afterLoss = richSave();
  afterLoss.coins = 100;
  serverSave(1, afterLoss, T + 60_000); // 世代6・最終保存は発行後
  const beforeData = rows.get(1)!.data;
  const decoded = await S.decodeSaveCode(code);
  const res = serverImport(1, decoded, T + 120_000);
  const after = stored(1);
  check("古いコードの読み込みを拒否し保存済みセーブ不変",
    !res.ok && res.reason === "rollback" &&
    rows.get(1)!.data === beforeData &&
    after.coins - 100 === 0 && hats(after) - 3 === 0 &&
    after.cleared.length - 3 === 0,
    `拒否=${!res.ok} コイン変化量=${after.coins - 100} ` +
    `帽子変化量=${hats(after) - 3} クリア変化量=${after.cleared.length - 3}`);
}

// ---- 空きスロット: 発行時点と完全一致 ----
{
  const src = richSave();
  const code = codeAt(src, 1, T);
  const decoded = await S.decodeSaveCode(code);
  const res = serverImport(2, decoded, T + 120_000);
  const after = stored(2);
  check("空きスロットへの読み込みは発行時点と完全一致",
    res.ok && after.coins === src.coins && hats(after) === hats(src) &&
    JSON.stringify(after.cleared) === JSON.stringify(src.cleared) &&
    after.recordGen > decoded.info.recordGen,
    `コイン=${after.coins} 帽子=${hats(after)} クリア=${after.cleared.join(",")} ` +
    `世代=${decoded.info.recordGen}->${after.recordGen}`);
  // 同じコードの再読み込み: 増えない
  const beforeData = rows.get(2)!.data;
  const again = serverImport(2, await S.decodeSaveCode(code), T + 180_000);
  const after2 = stored(2);
  check("同じコードの再読み込みでコイン・所持が増えない",
    after2.coins - src.coins <= 0 && hats(after2) - hats(src) <= 0 &&
    after2.coins === src.coins,
    `許可=${again.ok} コイン変化量=${after2.coins - src.coins} ` +
    `帽子変化量=${hats(after2) - hats(src)}`);
  void beforeData;
  // 再読み込み後に負けて保存したら、同じコードでも拒否
  const lost = stored(2);
  lost.coins = 50;
  serverSave(2, lost, T + 240_000);
  const res3 = serverImport(2, await S.decodeSaveCode(code), T + 300_000);
  check("負けて保存した後は同じコードでも拒否・変化量0",
    !res3.ok && stored(2).coins === 50,
    `拒否=${!res3.ok} コイン=${stored(2).coins}`);
}

// ---- 期限切れ・改変コードの拒否が後退しない ----
{
  const DAY = 86_400_000;
  const beforeData = rows.get(1)!.data;
  let expired = "";
  try {
    await S.decodeSaveCode(codeAt(richSave(), 1, Date.now() - 91 * DAY));
  } catch (e) { expired = e instanceof Error ? e.message : ""; }
  const good = codeAt(richSave(), 1, T);
  const [prefix, body, sum] = good.split(".") as [string, string, string];
  const flipped = body.slice(0, 10) +
    (body[10] === "A" ? "B" : "A") + body.slice(11);
  let tampered = "";
  try {
    await S.decodeSaveCode(`${prefix}.${flipped}.${sum}`);
  } catch (e) { tampered = e instanceof Error ? e.message : ""; }
  check("期限切れ（91日）・改変コードは拒否・保存済み不変",
    expired.includes("90日") && tampered.length > 0 &&
    rows.get(1)!.data === beforeData,
    `期限切れ文=${expired.slice(0, 30)} 改変拒否=${tampered.length > 0}`);
}

// ---- 世代記録のない既存セーブ: 壊さず初回許可・以後記録 ----
{
  const legacy = richSave();
  legacy.coins = 500;
  legacy.ownedOutfits = ["vest"];
  legacy.outfit = "vest";
  legacy.best = { "1": { time: 42, rec: [] } };
  const legacyJson = JSON.parse(JSON.stringify(legacy));
  delete legacyJson.recordGen; // 世代記録のない旧セーブ
  const normalized = G.normalizeSave(legacyJson);
  check("世代記録なし既存セーブは所持・装備・記録を失わず読める",
    normalized.coins === 500 && hats(normalized) === 3 &&
    normalized.outfit === "vest" && normalized.best["1"].time === 42 &&
    normalized.recordGen === 0,
    `コイン=${normalized.coins} 帽子=${hats(normalized)} ` +
    `服=${normalized.outfit} 記録=${normalized.best["1"].time}秒 世代=${normalized.recordGen}`);
  rows.set(3, { data: JSON.stringify(legacyJson), updatedAt: T + 60_000 });
  const code = codeAt(richSave(), 1, T); // 保存済みより古い発行
  const res = serverImport(3, await S.decodeSaveCode(code), T + 120_000);
  const after = stored(3);
  check("世代記録なし既存セーブへは初回読み込みを許可し世代を記録",
    res.ok && res.reason === "legacy" && after.coins === 100_000 &&
    after.recordGen >= 1,
    `許可=${res.ok} 理由=${res.reason} コイン=${after.coins} 世代=${after.recordGen}`);
  const lost = stored(3);
  lost.coins = 10;
  serverSave(3, lost, T + 180_000);
  const res2 = serverImport(3, await S.decodeSaveCode(code), T + 240_000);
  check("世代記録後は古いコードを拒否・変化量0",
    !res2.ok && stored(3).coins === 10,
    `拒否=${!res2.ok} コイン=${stored(3).coins}`);
}

// ---- 新しいコードは使用中スロットでも許可 ----
{
  const dest = richSave();
  dest.coins = 100;
  serverSave(1, dest, T); // 最終保存は発行より前
  const fresh = richSave();
  fresh.recordGen = 2; // 別環境の世代は小さくても発行が新しければ許可
  const code = codeAt(fresh, 2, T + 60_000);
  const res = serverImport(1, await S.decodeSaveCode(code), T + 120_000);
  check("保存済みより新しいコードは読み込める",
    res.ok && stored(1).coins === 100_000,
    `許可=${res.ok} コイン=${stored(1).coins}`);
}

// ---- 拒否文言: 理由と次の行動を具体名で ----
{
  const msg = J.rollbackMessage(1);
  check("拒否文言に理由と次の行動・指示語と英語なし",
    msg.includes("スロット1") && msg.includes("後戻り") &&
    msg.includes("作り直") && msg.includes("空きスロット") &&
    msg.includes("変更していない") &&
    !/(これ|それ|あれ|この|その|あの|ここ|そこ)/.test(msg) &&
    !/[A-Za-z]/.test(msg),
    msg);
}

// ---- サーバー経路が同じ判定を使う（補助確認） ----
{
  const actions = readFileSync("server/src/actions.ts", "utf8");
  const app = readFileSync("client/src/App.tsx", "utf8");
  check("サーバー照合と画面事前判定が同じ判定を使う",
    actions.includes("importTransferSave") &&
    actions.includes("judgeTransferImport(") &&
    app.includes("api.importTransferSave") &&
    app.includes("judgeTransferImport("),
    "importTransferSave / judgeTransferImport 接続済み");
}

console.log(failures === 0 ? "ALL PASS" : `${failures} FAIL`);
process.exit(failures === 0 ? 0 : 1);
