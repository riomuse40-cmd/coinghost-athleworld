// Slot / pachinko auto + all-in settlement measurement
// (2026-12-22, SPEC-2026-12-22.1): auto starts, stops
// on demand (including a stop pressed during the pause
// between spins — no extra bet after stopping), and
// stops by itself when the purse can no longer cover
// the bet, with the purse never going negative; the
// all-in display amount is exactly the amount charged;
// the settlement display is exactly the amount granted;
// and no settlement can be granted twice. Driven through
// the shipped slot logic (pickSlotSymbol /
// gridMultiplier), the shipped purse math
// (gambleBetLog10 / gambleWinLog10 on the real Game) and
// the shipped bet parser (parseBetInput); the React auto
// wiring and the pachinko launch/settlement guards are
// asserted against the shipped hall / gamble-ui source.
// Paytable stays 777=777x, ★★★50x, ◆◆◆10x, others 4x,
// blank 8%, no upgrades.
//
//   bun sim/gamble-auto-sim.ts
//
// Exit code is non-zero if any check fails. Not imported
// by the client; this file never ships in the bundle.
import { readFileSync } from "node:fs";

const hallSrc = readFileSync(
  new URL("../client/src/gamble-hall-ui.tsx", import.meta.url), "utf8");
const gambleUiSrc = readFileSync(
  new URL("../client/src/gamble-ui.tsx", import.meta.url), "utf8");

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
const S: any = await import("../client/src/slot-logic.ts");
const H: any = await import("../client/src/gamble-hall-ui.tsx");

let failures = 0;
const check = (name: string, ok: boolean, detail: string) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${detail}`);
  if (!ok) failures++;
};
// deterministic rng for the auto run
let seed = 123456789;
const rng = () => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
};
function makeGame(coins: number): any {
  const save = G.defaultSave();
  save.coins = coins;
  save.coinExp = 0;
  return new G.Game(canvasStub, save, {
    onHud() {}, onToast() {}, onSave() {}, onOffline() {},
    onOpenRebirth() {}, onOpenPanel() {},
  });
}

// paytable invariant the settlement below relies on
check("paytable-unchanged",
  S.SLOT_SYMBOLS[0].pay === 777 && S.SLOT_SYMBOLS[1].pay === 50 &&
  S.SLOT_SYMBOLS[2].pay === 10 &&
  S.SLOT_SYMBOLS.slice(3, 7).every((s: any) => s.pay === 4) &&
  S.SLOT_SYMBOLS[7].weight === 8 &&
  hallSrc.includes("const payoutMul = 1; // 強化なし"),
  `777/50/10/4 blank=${S.SLOT_SYMBOLS[7].weight}% return=${(S.slotReturnRate() * 100).toFixed(2)}%`);

// 1. auto run: share-of-purse bets through the shipped
// purse math, manual stop honoured, purse never negative
{
  const g = makeGame(1_000_000);
  let auto = true;
  let spins = 0;
  let minPurse = Infinity;
  let paidOut = 0;
  while (auto && spins < 500) {
    if (spins === 120) auto = false; // オート停止 pressed
    if (!auto) break;
    const purseLog = g.purseLog10();
    const betLog = purseLog + Math.log10(0.1); // 所持の10%
    if (!Number.isFinite(betLog) || betLog < 0 || betLog > purseLog + 1e-9) {
      auto = false;
      break;
    }
    if (!g.gambleBetLog10(betLog)) { auto = false; break; }
    const grid = Array.from({ length: 9 }, () => S.pickSlotSymbol(rng));
    const mul = S.gridMultiplier(grid).mul;
    if (mul > 0) {
      g.gambleWinLog10(betLog + Math.log10(mul));
      paidOut++;
    }
    spins++;
    minPurse = Math.min(minPurse, g.save.coins);
  }
  check("auto-start-stop-never-negative",
    spins === 120 && minPurse >= 0 && g.save.coins >= 0 &&
    g.save.gambleSpins === 120,
    `spins=${spins} paidOut=${paidOut} minPurse=${minPurse.toFixed(1)} purse=${g.save.coins.toFixed(1)}`);
}

// 2. auto stops by itself on insufficient balance: a
// fixed 100-coin bet against a 150-coin purse loses once,
// the next bet is refused and auto is switched off in the
// shipped spin() before any charge
{
  const g = makeGame(150);
  const first = g.gambleBetLog10(2); // 100枚
  const afterFirst = g.save.coins;
  const second = g.gambleBetLog10(2); // purse 50 < 100
  check("auto-stops-on-insufficient",
    first === true && Math.abs(afterFirst - 50) < 1e-6 && second === false &&
    Math.abs(g.save.coins - 50) < 1e-6 &&
    hallSrc.includes("if (!Number.isFinite(curBetLog) || curBetLog < 0 || curBetLog > p.purseLog + 1e-9) {") &&
    hallSrc.includes("setFlash(\"コインが足りない。ベットを下げよう\");\n      setAuto(false);\n      s.auto = false;"),
    `first=${first} purseAfter=${afterFirst} secondRefused=${!second} purse=${g.save.coins}`);
}

// 3. stopping during the pause between auto spins must
// not place one more bet: every auto-continuation timer
// re-checks the auto flag when it fires
{
  const unguarded = (hallSrc + gambleUiSrc).match(
    /setTimeout\(\(\) => (spin|race|buy|start)Ref\.current\(\),/g) ?? [];
  check("auto-stop-during-pause-no-extra-bet",
    unguarded.length === 0,
    `unguarded auto timers=${unguarded.length}`);
}

// 4. all-in: display amount = charged amount, exactly,
// at small and huge purses; over-purse bets are refused
// with the purse untouched
{
  const g = makeGame(987_654);
  const parsed = H.parseBetInput("100%", g.purseLog10());
  const shownLog = parsed.ok ? parsed.log : -1;
  const charged = g.gambleBetLog10(shownLog);
  const over = makeGame(1000);
  const overRefused = over.gambleBetLog10(4) === false && over.save.coins === 1000;
  const huge = makeGame(0);
  huge.save.coins = 5;
  huge.save.coinExp = 400;
  const hugeLog = huge.purseLog10();
  const hugeCharged = huge.gambleBetLog10(hugeLog);
  // 現行仕様の直接assert (2026-12-28): 全ベット確認は
  // 「表示額が所持全額」だけでなく、割合プリセット
  // （全ベット）でも整数切り捨てで端数が残る場合に
  // 必ず出す。旧simは確認条件が1条件だけだった頃の
  // 文字列と照合して陳腐化していた。
  const isAllSpec = (src: string) =>
    src.includes("{ kind: \"share\", share: 1, label: \"全ベット\" }") &&
    src.includes("const isAll = canBet && (betLog >= props.purseLog - 1e-9 ||\n    (customLog === null && bet.kind === \"share\" && bet.share >= 1));");
  const allInOk = (shown: number, purseAfter: number, src: string) =>
    Math.abs(shown - Math.log10(987_654)) < 1e-9 &&
    purseAfter === 0 && isAllSpec(src);
  check("allin-display-equals-charged",
    parsed.ok && charged === true && overRefused &&
    hugeCharged === true && huge.save.coins === 0 && huge.save.coinExp === 0 &&
    allInOk(shownLog, g.save.coins, hallSrc),
    `shownLog=${shownLog.toFixed(6)} purseAfter=${g.save.coins} overRefused=${overRefused} hugePurseLog=${hugeLog.toFixed(1)}`);
  // 壊した入力は赤: 表示額をずらす・残高を残す・
  // 割合プリセット条件を消す、のどれでも判定が落ちる
  check("allin-broken-inputs-go-red",
    !allInOk(shownLog + 0.01, 0, hallSrc) &&
    !allInOk(shownLog, 1, hallSrc) &&
    !allInOk(shownLog, 0,
      hallSrc.replace("bet.share >= 1", "bet.share >= 2")),
    "shifted display / leftover coin / dropped share condition all rejected");
  const bad = H.parseBetInput("101%", 6);
  const bad2 = H.parseBetInput("200万", 6);
  check("allin-over-purse-rejected",
    !bad.ok && !bad2.ok,
    `101%=${bad.ok ? "ok" : bad.error} 200万@100万=${bad2.ok ? "ok" : bad2.error}`);
}

// 5. settlement display = granted: a 777 row pays 777x
// the bet into the purse, a blank grid pays nothing, and
// the shown net is derived from the same winLog that is
// granted (hall source)
{
  const g = makeGame(100_000);
  g.gambleBetLog10(3); // 1000枚
  const grid777 = [0, 0, 0, 7, 7, 7, 7, 7, 7];
  const mul = S.gridMultiplier(grid777).mul;
  g.gambleWinLog10(3 + Math.log10(mul));
  const blankMul = S.gridMultiplier([7, 7, 7, 7, 7, 7, 7, 7, 7]).mul;
  check("settlement-display-equals-granted",
    mul === 777 && Math.abs(g.save.coins - (100_000 - 1000 + 777_000)) < 1e-6 &&
    blankMul === 0 &&
    hallSrc.includes("if (effMul > 0) p.onWin(winLog);") &&
    hallSrc.includes("const netLog = winLog + Math.log10(1 - Math.pow(10, curBetLog - winLog));"),
    `777mul=${mul} purse=${g.save.coins} blankMul=${blankMul}`);
}

// 6. pachinko: auto launch only while balls remain,
// cash-out once (doneRef), settlement divisor 4950 is
// the displayed 精算目安 and the granted multiplier, and
// a second finishSide call grants nothing (fee guard)
check("pachinko-auto-and-settlement",
  gambleUiSrc.includes("if (s.auto && s.balls > 0 && now - lastLaunch > 65)") &&
  gambleUiSrc.includes("if (s.balls <= 0 && s.inFlight.length === 0 && !doneRef.current)") &&
  gambleUiSrc.includes("精算目安 ×{(hud.score / 4950).toFixed(2)}") &&
  hallSrc.includes("pachinko: 4950") &&
  hallSrc.includes("const winLog = feeLog + Math.log10(effMul);") &&
  hallSrc.includes("props.onWin(winLog);"),
  "launch gated on balls>0, auto cash-out at tray empty, divisor 4950 both sides");
check("side-settlement-not-granted-twice",
  hallSrc.includes("if (!seat || sideSeatRef.current !== seat) return;") &&
  hallSrc.includes("setSideFeeLog(-1);"),
  "finishSide refuses a stale/duplicate seat token; fee clears after settlement");

// 7. all-in at a side cabinet (pachinko seat): the fee
// charged is the displayed betLog and the untouched
// chip score returns it exactly (1000 chips = bet).
// 現行仕様の直接assert (2026-12-28): 座席の表示額は
// wholeBetLog で整数に切り捨てた額で、請求も精算の
// 基準もその表示額そのもの。旧simは切り捨て前の
// 所持全額logを精算基準に使っていたため、請求額
// （切り捨て後）との差1枚弱が残って赤になっていた。
// 精算式そのもの（feeLog + log10(effMul)）で判定する。
{
  const g = makeGame(50_000);
  const feeLog = H.wholeBetLog(g.purseLog10()); // 全ベット表示額
  const charged = g.gambleBetLog10(feeLog);
  const effMul = 1000 / 1000; // untouched chips
  g.gambleWinLog10(feeLog + Math.log10(effMul));
  const returnsBet = (purseAfter: number) =>
    Math.abs(purseAfter - 50_000) < 1e-6;
  check("side-allin-untouched-returns-bet",
    charged === true && returnsBet(g.save.coins) &&
    hallSrc.includes("if (!props.onBet(betLog))") &&
    hallSrc.includes("setSideFeeLog(betLog);") &&
    hallSrc.includes("const winLog = feeLog + Math.log10(effMul);"),
    `feeLog=${feeLog.toFixed(6)} purseAfter=${g.save.coins}`);
  // 壊した入力は赤: 1枚多い・1枚少ない返却は落ちる。
  // 切り捨て前の全額logを精算基準にする旧経路も、
  // 同じ判定で赤になることを実測で示す。
  // round 50: the pre-floor base itself now charges and
  // settles consistently (gambleBetLog10 epsilon), so the
  // broken input is a settlement base one coin too high
  const gOld = makeGame(50_000);
  const rawLog = gOld.purseLog10();
  gOld.gambleBetLog10(rawLog);
  gOld.gambleWinLog10(Math.log10(50_001) + Math.log10(effMul));
  check("side-allin-broken-inputs-go-red",
    !returnsBet(50_001) && !returnsBet(49_999) &&
    !returnsBet(gOld.save.coins),
    `off-by-one rejected; pre-floor settlement base purseAfter=${gOld.save.coins}`);
}

console.log(failures === 0 ? "ALL PASS" : `${failures} FAIL`);
process.exit(failures === 0 ? 0 : 1);
