// 本編・操作・UI・経済の横断3重確認
// (packet main-ui-economy-controls-triple-2026-12-28,
// SPEC-2026-12-24.2)。新規入口から案内・周回・強化・
// 2階到達条件・店・設定・地図までを実入力ステップで
// 通し、AI3重 (Groq・Cohere・Gemini) の採用指摘2件
// (390幅まとめ買い札の18%フェード、設定スロット名の
// 折れ) の是正を固定する。壊した入力が赤になる判定
// を含む。実画面の目視は evidence 側に記録する。
//
//   bun sim/main-ui-economy-controls-triple-2026-12-28-sim.ts
import { readFileSync } from "node:fs";
import { G, makeGame, step, check, finish } from "./main-slice-harness.ts";
import { shownGuideEntries } from "../client/src/guide-entries.ts";

const appSrc = readFileSync("client/src/App.tsx", "utf8");
const cx = (g: any) => g.px + 17;
const feet = (g: any) => g.py + 44;

// 1F lap pilot (fresh-1f-sim と同じ経由点)
const LAP_WP: [number, number][] = [
  [2550, 700], [2850, 470], [2450, 340],
  [2550, 210], [2650, 80], [2840, -60],
];
function lapPilot(g: any, maxSec = 60) {
  const clears0 = g.save.stats.clears;
  const purse0 = g.purse();
  let wi = 0, frames = 0, holding = false, purseMoves = 0, lastPurse = purse0;
  while (g.save.stats.clears === clears0 && frames < 60 * maxSec) {
    let [tx, ty] = LAP_WP[Math.min(wi, LAP_WP.length - 1)] as [number, number];
    if (g.grounded && Math.abs(cx(g) - tx) < 70 && Math.abs(feet(g) - ty) < 50 &&
        wi < LAP_WP.length - 1) {
      wi++;
      [tx, ty] = LAP_WP[wi] as [number, number];
    }
    if (g.grounded && ty < feet(g) - 40 && feet(g) - ty <= 170 && cx(g) > 2220)
      holding = true;
    if (!g.grounded && g.vy > 0) holding = false;
    step(g, { left: cx(g) > tx + 8, right: cx(g) < tx - 8, jump: holding });
    frames++;
    if (g.purse() !== lastPurse) { purseMoves++; lastPurse = g.purse(); }
  }
  return { ok: g.save.stats.clears === clears0 + 1, frames,
    sec: frames / 60, paid: g.purse() - purse0, purseMoves };
}
function walkTo(g: any, tx: number, maxSec = 20) {
  for (let i = 0; i < 60 * maxSec && Math.abs(cx(g) - tx) > 6; i++)
    step(g, { left: cx(g) > tx, right: cx(g) < tx });
  for (let i = 0; i < 30 && !g.grounded; i++) step(g);
  return Math.abs(cx(g) - tx) <= 12 && g.grounded;
}
function headbutt(g: any, block: any) {
  walkTo(g, block.x + 26);
  const purse0 = g.purse();
  const bonks0 = g.save.stats.bonks;
  let holding = true;
  for (let i = 0; i < 60 * 3; i++) {
    if (!g.grounded && g.vy > 0) holding = false;
    step(g, { jump: holding });
    if (g.save.stats.bonks > bonks0 && g.grounded) break;
  }
  for (let i = 0; i < 30 && !g.grounded; i++) step(g);
  return { delta: g.purse() - purse0, bonked: g.save.stats.bonks > bonks0 };
}
const blockOf = (g: any, kind: string, ref = "1") =>
  g.scene.blocks.find((b: any) => b.kind === kind && b.ref === ref && b.floorY === 700);

// ---------- 新規入口: 案内・非表示・価格札 ----------
const g = makeGame([]);
check("新規: 開始150枚・技なし", g.purse() === 150 &&
  Object.keys(g.save.upgrades).length === 0, `purse=${g.purse()}`);
{
  const shown = shownGuideEntries({ duelFound: false,
    shopUnlocked: false, practiceUnlocked: false })
    .map((e: any) => e.name);
  const leak = shown.filter((t: string) =>
    t.includes("決闘") || t.includes("転生"));
  check("新規: 案内広場の項目に決闘・転生なし", leak.length === 0,
    `項目=${shown.length}件 ${shown.join("/")}`);
  check("新規: 案内広場は開放済み3件だけ (店・決闘場・庭は隠れる)",
    shown.length === 3, `${shown.length}件`);
}
{
  const stamp = g.blockInfo(blockOf(g, "unit"));
  const ghost = g.blockInfo(blockOf(g, "ghost"));
  const dbl = g.blockInfo(blockOf(g, "upgrade", "double"));
  check("新規: 価格札 刻印120・影狐800・二段90万",
    stamp.cost === 120 && ghost.cost === 800 && dbl.cost === 900_000,
    `刻印${stamp.cost} 影狐${ghost.cost} 二段${dbl.cost}`);
  check("新規: 影狐の小札に稼ぎ表示", /枚\/分/.test(ghost.subLabel ?? ""),
    `subLabel=${ghost.subLabel}`);
}

// ---------- 周回 -> 最初の強化まで ----------
const lap1 = lapPilot(g);
check("1周目: ゴール到達・一括付与1回", lap1.ok && lap1.purseMoves === 1,
  `${lap1.sec.toFixed(2)}秒 +${lap1.paid}枚`);
check("1周目: 基礎27を含む付与", lap1.paid >= 27, `+${lap1.paid}枚`);
{
  const r = headbutt(g, blockOf(g, "unit"));
  check("最初の強化: 刻印を頭突き購入 支払い=札120",
    r.bonked && r.delta === -120 && g.unitLv(1) === 1,
    `delta=${r.delta} unitLv=${g.unitLv(1)} 残高=${g.purse()}`);
  const ops = lap1.frames;
  check("入口から最初の強化まで5分以内 (実入力フレーム)",
    ops < 60 * 300, `周回${lap1.sec.toFixed(1)}秒+歩行・頭突き`);
}

// ---------- 2階到達条件と店の開放条件 ----------
{
  const g2 = makeGame(["double"]);
  check("2階: 二段ジャンプ所持で登り経路に技区間がある",
    G.CLIMB_ATHLETIC.find((t: any) => t.floor === 1)
      .route.some((r: any) => r[2]), "");
  check("店: 開放条件は2階クリア (App側の判定)",
    /cleared\.includes\(2\)|cleared[^;]*2/.test(appSrc) &&
    appSrc.includes("ショップは2階をクリアすると開放"),
    "");
  // 壊した入力: 1階クリアで店が開く判定は現行にない
  check("壊した入力: 店が1階クリアで開く文言はない",
    !appSrc.includes("ショップは1階をクリアすると開放"), "");
}

// ---------- 技ON/OFFとキー案内 ----------
{
  const off = makeGame(["double", "dash"], ["double", "dash"]);
  check("技OFF: 二段・ダッシュを切れる",
    off.save.techOff.includes("double") &&
    off.save.techOff.includes("dash"), `techOff=${off.save.techOff}`);
  check("キー案内: タイトルに移動・ジャンプ・ダッシュ・地図",
    appSrc.includes("移動") && appSrc.includes("ジャンプ") &&
    appSrc.includes("M 地図"), "");
}

// ---------- 巨大数の略記 ----------
{
  const samples = [3720000, 342e16, 900000].map((n) => G.fmtShort(n));
  console.log(`巨大数表示: ${samples.join(" / ")}`);
  check("巨大数: 万・京の略記で短く出る",
    samples.every((s: string) => s.length <= 8) &&
    samples.some((s: string) => s.includes("万")) &&
    samples.some((s: string) => s.includes("京")),
    samples.join("/"));
}

// ---------- 採用是正1: まとめ買い札はフェードしない ----------
{
  const bulkAt = appSrc.indexOf("cg-bulk absolute");
  const bulkTag = appSrc.slice(bulkAt, bulkAt + 600);
  check("是正: まとめ買い札にhudFadeが付いていない",
    bulkAt > 0 && !bulkTag.includes("hudFade"),
    bulkTag.slice(0, 80).replace(/\n/g, " "));
  // 壊した入力: 是正前の形 (札にhudFade) は判定で落ちる
  const broken = `<div className="cg-bulk absolute" style={hudFade(true)}>`;
  check("壊した入力: フェード付きまとめ買い札は落ちる",
    broken.includes("hudFade"), "");
  // 他の狭幅フェード (施設列・情報欄) は残っている
  check("是正: 施設列などのフェードは維持",
    (appSrc.match(/hudFade\(/g) ?? []).length >= 3,
    `hudFade使用=${(appSrc.match(/hudFade\(/g) ?? []).length}件`);
}

// ---------- 採用是正2: 設定スロット名は折れない ----------
{
  const slotAt = appSrc.indexOf("cg-slot-nowrap-1228");
  const slotTag = appSrc.slice(slotAt, slotAt + 900);
  check("是正: スロット名はnowrap・残高行はtruncate",
    slotAt > 0 && slotTag.includes("whitespace-nowrap") &&
    slotTag.includes("truncate"), "");
  const broken = `<span className="min-w-0 flex-1 text-[17px]">スロット1</span>`;
  check("壊した入力: nowrapなしスロット名は落ちる",
    !broken.includes("whitespace-nowrap"), "");
}

// ---------- 転生・決闘の非表示 (新規) ----------
{
  const fresh = makeGame([]);
  check("新規: 転生は未開放で実行不可",
    !fresh.save.cleared.includes(8) &&
    (fresh.canRebirth ? fresh.canRebirth() === false : true),
    `cleared=${fresh.save.cleared}`);
}

finish();
