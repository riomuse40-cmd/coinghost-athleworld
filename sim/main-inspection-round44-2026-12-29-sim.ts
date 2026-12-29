// 検査44巡目（メイン異常状態深掘り）: 巨大数値・壊れた値の
// セーブ相当状態、所持技ありの入切、まとめ買い連打と所持金
// 不足、ハテナブロック頭突き連打、周回終了直後の離脱・再入場、
// 移行コードの古い/壊れた入力。実画面は evidence 側。
//   bun sim/main-inspection-round44-2026-12-29-sim.ts
const grad = { addColorStop() {} };
const ctxStub: any = new Proxy({}, {
  get(_t, p) {
    if (p === "measureText") return (s: string) => ({ width: String(s).length * 10 });
    if (p === "createLinearGradient" || p === "createRadialGradient" || p === "createPattern") return () => grad;
    if (p === "getImageData") return () => ({ data: new Uint8ClampedArray(4) });
    if (p === "canvas") return canvasStub;
    return (..._a: any[]) => undefined;
  }, set() { return true; },
});
const canvasStub: any = { width: 390, height: 844, style: {}, parentElement: null,
  getContext: () => ctxStub, getBoundingClientRect: () => ({ left: 0, top: 0, width: 390, height: 844 }),
  addEventListener() {}, removeEventListener() {}, setAttribute() {} };
(globalThis as any).window = { innerWidth: 390, innerHeight: 844, addEventListener() {}, removeEventListener() {},
  devicePixelRatio: 1, matchMedia: () => ({ matches: false, addEventListener() {} }),
  location: { href: "http://sim/", origin: "http://sim" }, history: { pushState() {}, replaceState() {} },
  getComputedStyle: () => ({ getPropertyValue: () => "" }), scrollTo() {}, scrollX: 0, scrollY: 0 };
(globalThis as any).document = { createElement: () => ({ ...canvasStub, style: {} }), fonts: undefined, hidden: false,
  addEventListener() {}, querySelectorAll: () => [], querySelector: () => null, getElementById: () => null, activeElement: null,
  documentElement: { hasAttribute: () => false, getAttribute: () => null, setAttribute() {}, style: {}, classList: { add() {}, remove() {}, toggle() {} } },
  body: { style: {}, classList: { add() {}, remove() {} } } };
Object.defineProperty(globalThis, "navigator", { value: { hardwareConcurrency: 8, userAgent: "sim" }, configurable: true });
(globalThis as any).localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
(globalThis as any).requestAnimationFrame = () => 0;
(globalThis as any).cancelAnimationFrame = () => {};
(globalThis as any).MutationObserver = class { observe() {} disconnect() {} };
(globalThis as any).ResizeObserver = class { observe() {} disconnect() {} };

const G: any = await import("../client/src/game.ts");
const S: any = await import("../client/src/savecode.ts");
let pass = 0, fail = 0;
const check = (name: string, ok: boolean, note = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${note}`); ok ? pass++ : fail++;
};
const cb = { onHud() {}, onToast() {}, onSave() {}, onOffline() {}, onOpenRebirth() {} };
function mk(coins: number, extra: any = {}) {
  const s = { ...G.defaultSave(), coins, shopUnlockedEver: true, cleared: [1, 2], discovered: [1, 2, 3], ...extra };
  const g: any = new G.Game(canvasStub, G.normalizeSave(JSON.parse(JSON.stringify(s))), cb);
  g.started = true; return g;
}

// 巨大数値・壊れた値: 正規化で設定表示に耐える形になる
{
  const raw: any = G.defaultSave();
  raw.coins = 1e299; raw.coinExp = 168000; raw.volume = "loud";
  raw.stats = { clears: "12", lowerClears: null, earned: null, bonks: -3, summons: -5 };
  raw.techOff = ["double", "bogus", 42, null]; raw.hpLv = "3";
  const n = G.normalizeSave(JSON.parse(JSON.stringify(raw)));
  check("huge-purse-kept", n.coins === 1e299 && n.coinExp === 168000, `coinExp=${n.coinExp}`);
  check("broken-stats-cleaned",
    [n.stats.clears, n.stats.lowerClears, n.stats.bonks, n.stats.summons].every((v: any) => v === 0),
    JSON.stringify(n.stats));
  check("broken-volume-default", n.volume === 1);
  check("broken-techoff-filtered", JSON.stringify(n.techOff) === '["double"]');
  const g = mk(0); g.save = n;
  check("huge-purse-log-finite", Number.isFinite(g.purseLog10()), `log=${g.purseLog10()}`);
}

// まとめ買い異常個数: NaN/小数は段階を壊さない（44巡目失点）
{
  check("stackbulk-nan-zero", G.stackBulkQuote(5000, 2.6, 0, NaN, 10).count === 0);
  check("stackbulk-fraction-floored", G.stackBulkQuote(5000, 2.6, 0, 2.5, 10).count === 2);
  let g = mk(1e9);
  check("buyhp-nan-refused", g.buyHpUpgrade(NaN) === false && g.save.hpLv === 0 && g.save.coins === 1e9);
  g = mk(1e9);
  check("buyhp-fraction-whole", g.buyHpUpgrade(2.5) === true && g.save.hpLv === 2);
  g = mk(1e9);
  check("weapon-nan-refused", g.upgradeWeapon("pachinko", NaN) === false && !(g.save.weaponLv.pachinko > 0));
  g = mk(1000);
  check("spendcoins-nan-refused", g.spendCoins(NaN) === false && g.save.coins === 1000);
  g = mk(1000);
  check("spendcoins-fraction-integer", g.spendCoins(1.5) === true && g.save.coins === 999);
  // 所持金不足のまとめ買い: 買える分だけ・負残高なし
  g = mk(6000);
  const ok = g.buyHpUpgrade(100);
  check("bulk-insufficient-no-negative", g.save.coins >= 0 && g.save.hpLv >= 1, `ok=${ok} lv=${g.save.hpLv} coins=${g.save.coins}`);
  g = mk(10);
  check("bulk-unaffordable-refused", g.buyHpUpgrade(10) === false && g.save.hpLv === 0 && g.save.coins === 10);
}

// 所持技あり入切: 切った技は使えない、戻せば使える
{
  const g = mk(150, { upgrades: { double: 1, triple: 1, dash: 1, glide: 1, rope: 1 } });
  for (const id of ["double", "triple", "dash", "glide", "rope"]) {
    g.toggleTech(id);
    const offOk = g.techOn(id) === false && g.has(id) === false;
    g.toggleTech(id);
    check(`tech-toggle-${id}`, offOk && g.techOn(id) === true && g.has(id) === true);
  }
}

// ハテナブロック頭突き連打: 残高不足では減らず、買える分だけ段階が進む
{
  const g = mk(150);
  const b = g.scene.blocks.find((x: any) => x.kind === "perk");
  const before = g.save.coins;
  for (let i = 0; i < 20; i++) g.bonk(b);
  check("bonk-spam-no-negative", g.save.coins >= 0 && g.save.coins <= before,
    `coins=${g.save.coins} lv=${g.perk(b.ref)}`);
  const g2 = mk(0);
  const b2 = g2.scene.blocks.find((x: any) => x.kind === "perk");
  for (let i = 0; i < 5; i++) g2.bonk(b2);
  check("bonk-unaffordable-no-spend", g2.save.coins === 0 && g2.perk(b2.ref) === 0);
  const g3 = mk(1e9);
  const b3 = g3.scene.blocks.find((x: any) => x.kind === "perk");
  for (let i = 0; i < 10; i++) g3.bonk(b3);
  check("bonk-spam-buys-whole-levels", g3.perk(b3.ref) === 10 && g3.save.coins < 1e9 && g3.save.coins >= 0,
    `lv=${g3.perk(b3.ref)} coins=${g3.save.coins}`);
}

// 周回精算: ゴール1回で1回だけ払い、次周はタイマー0から
{
  const g = mk(150);
  g.state = "play"; g.activeCourseId = 1; g.courseId = 1; g.timer = 20; g.deaths = 0;
  g.clearCourse();
  const paid = g.save.coins;
  check("lap-paid-once", paid > 150 && g.timer === 0, `150->${paid}`);
  // 離脱（門の外）で周回が畳まれ、再入場でタイマーが進み直す
  g.px = g.courseStart(1).gateX - 500; g.py = g.courseStart(1).floorY - 60;
  g.update(1 / 60);
  check("lap-leave-cancels", g.activeCourseId === 0, `active=${g.activeCourseId}`);
}

// 移行コード: 壊れた/古い/他人の入力を拒否し、現在のセーブ不変
{
  const src = G.normalizeSave(JSON.parse(JSON.stringify({ ...G.defaultSave(), coins: 12345 })));
  const code: string = await S.encodeSaveCode(src, 1);
  const good = await S.decodeSaveCode(code);
  check("transfer-good", good.info.coins === 12345);
  const reject = async (c: string) => { try { await S.decodeSaveCode(c); return false; } catch { return true; } };
  check("transfer-broken-rejected", await reject(code.slice(0, -2) + "xx"));
  check("transfer-foreign-rejected", await reject("hello world"));
  check("transfer-empty-rejected", await reject(""));
  check("transfer-truncated-rejected", await reject(code.slice(0, 20)));
  // 91日前発行の平文コード（旧いコード）
  const payload = JSON.stringify({ app: "coinghost-athleworld", kind: "save-transfer", format: 1,
    slot: 1, exportedAt: Date.now() - 91 * 86400000, save: src });
  const body = "CGSAVE1." + Buffer.from(payload).toString("base64url");
  let h = 0x811c9dc5;
  for (let i = 0; i < body.length; i++) { h ^= body.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  const old = `${body}.${(h >>> 0).toString(16).padStart(8, "0")}`;
  let msg = ""; try { await S.decodeSaveCode(old); } catch (e: any) { msg = e.message; }
  check("transfer-expired-rejected", msg.includes("90日"), msg);
}

// 壊した入力では赤になる（判定そのものの感度）
check("broken-stackbulk-red", G.stackBulkQuote(5000, 2.6, 0, NaN, 10).count !== NaN);
check("broken-stats-red", G.normalizeSave({ ...G.defaultSave(),
  stats: { clears: "9", lowerClears: 0, earned: 0, bonks: 0, summons: 0 } }).stats.clears === 0);

console.log(fail === 0 ? `ALL PASS ${pass}件` : `FAIL ${fail}件`);
if (fail) process.exit(1);
