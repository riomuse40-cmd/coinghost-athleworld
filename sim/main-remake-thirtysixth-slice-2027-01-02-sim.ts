// Slice 36 sim: the auto playthrough's floor-4 glide stall.
// Reproduced 2027-01-02: the pilot landed on the lip shelf
// west of the fin (top 860), jumped, and was pushed back
// onto the fin's west face at cx483, cycling h860-1094 for
// the 25s waypoint limit; all five recoveries relaunched
// with the same mover phase and stalled again, so the run
// ended at 4.14h with floor 6 never reached (undefined).
// The pilot now retreats west off the lip and re-enters
// from the step top (725), the line successful runs take.
// This sim runs the full fresh-save auto playthrough
// several times (the stall was intermittent, roughly one
// run in three) and requires every run to reach the
// summit inside the 4.5-7.0h band with floor 6 tabled in
// numbers. CG36_BREAK=1 flips expectations so it must go
// red. Economy constants, prices and payouts are untouched.
import { readFileSync, readdirSync } from "node:fs";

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
  devicePixelRatio: 1, matchMedia: () => ({ matches: false, addEventListener() {} }),
};
(globalThis as any).document = {
  createElement: () => ({ ...canvasStub, style: {} }),
  fonts: undefined, hidden: false, addEventListener() {},
};
Object.defineProperty(globalThis, "navigator", {
  value: { hardwareConcurrency: 8, userAgent: "sim" }, configurable: true,
});
(globalThis as any).localStorage = {
  getItem: () => null, setItem() {}, removeItem() {},
};
(globalThis as any).requestAnimationFrame = () => 0;
(globalThis as any).cancelAnimationFrame = () => {};

const G: any = await import("../client/src/game.ts");
const cb = { onHud() {}, onToast() {}, onSave() {}, onOffline() {}, onOpenRebirth() {} };
const breakIt = process.env.CG36_BREAK === "1";
let fail = 0;
const check = (name: string, ok: boolean, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? " " + detail : ""}`);
  if (!ok) fail++;
};

// the lip-retreat rule is present in the shipped pilot
const gameSrc = readFileSync("client/src/game.ts", "utf8");
check("4階張り出し棚からの西退避が操縦にある",
  gameSrc.includes("h > 830 && h < 890") !== breakIt);

// word invariants over the client source
const srcFiles = readdirSync("client/src")
  .filter((f) => /\.(ts|tsx)$/.test(f));
let chigyu = 0, rateShown = 0;
for (const f of srcFiles) {
  const s = readFileSync(`client/src/${f}`, "utf8");
  chigyu += (s.match(/チー牛/g) ?? []).length;
  for (const line of s.split("\n"))
    if (line.includes("還元率") && !line.trim().startsWith("//"))
      rateShown++;
}
check("チー牛0件", (chigyu === 0) !== breakIt, `count=${chigyu}`);
check("還元率の表示なし（コメントのみ）",
  (rateShown === 0) !== breakIt, `shown=${rateShown}`);

// full auto playthrough, repeated: the stall was
// intermittent, so one green run proves nothing
const RUNS = 8;
for (let run = 1; run <= RUNS; run++) {
  const save = G.defaultSave();
  save.quality = "performance";
  const g: any = new G.Game(canvasStub, save, cb);
  g.beginAutoMeasure();
  let done = false;
  const t0 = performance.now();
  while (!done) {
    done = g.autoMeasureAdvance(5000);
    if (performance.now() - t0 > 300_000) break;
  }
  const r = g.autoMeasureResult((performance.now() - t0) / 1000, []);
  const f1 = r.floors.find((f: any) => f.floor === 1);
  const f6 = r.floors.find((f: any) => f.floor === 6);
  const totalH = r.gameSeconds / 3600;
  const lipStall = (r.recovered ?? []).some(
    (s: string) => s.includes("横位置483"));
  console.log(
    `run${run}: ok=${r.ok} 合計${totalH.toFixed(2)}時間 ` +
    `階別分=${r.floors.map((f: any) => Math.round(f.seconds / 60)).join("/")} ` +
    `二段${((f1?.seconds ?? 0) / 60).toFixed(1)}分 最速${f1?.bestLap?.toFixed(2)}秒 ` +
    `6階${f6?.seconds.toFixed(0)}秒・${f6?.laps}周・購入${f6?.purchases.length}件 ` +
    `回復${r.recovered.length}件 報酬間隔最大${r.rewardGapMax.toFixed(1)}秒`);
  check(`run${run} 詰まりなしで頂上到達`,
    (r.ok === true && r.stuck === null && !lipStall) !== breakIt,
    `stuck=${r.stuck} recovered=${JSON.stringify(r.recovered)}`);
  check(`run${run} 総時間4.5〜7.0時間帯`,
    (totalH >= 4.5 && totalH <= 7.0) !== breakIt,
    `${totalH.toFixed(2)}時間`);
  check(`run${run} 壁キック取得後の6階が数値で示される`,
    (!!f6 && f6.laps === 1 && f6.purchases.length === 0 &&
     f6.seconds > 10 && f6.seconds < 180) !== breakIt,
    `6階${f6?.seconds.toFixed(0)}秒 ${f6?.laps}周 購入${f6?.purchases.length}件`);
}

console.log(fail === 0 ? "ALL PASS" : `${fail} FAILURES`);
process.exit(fail === 0 ? 0 : 1);
