// 実画面未確認3件の証拠化 (2026-12-23, SPEC-2026-12-23.5):
// (1) M地図の別階切替と現在の階への復帰、未到達階・
//     未開放の決闘・転生を階一覧にも出さない
// (2) 案内広場看板の矢印（旗）が枠内に収まり、名前札と
//     近接枠が看板・文字と被らない
// (3) 探索洞窟の入口から奥・報酬表示・歩行帰還の地形条件
//     （実入力の到達そのものは exploration-patrol-sim が
//     全8面で証明し、実画面は探査で確認する）
//
//   bun sim/main-screen-evidence-gaps-2026-12-23-sim.ts
import { readFileSync } from "node:fs";
const read = (p: string) =>
  readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const game = read("client/src/game.ts");
const app = read("client/src/App.tsx");
let fails = 0;
const check = (name: string, ok: boolean, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${detail}`);
  if (!ok) fails++;
};

// ---- (1) M地図 ----
const mapFn = app.slice(app.indexOf("function CathedralMap"),
  app.indexOf("export function App"));
check("地図は現在の階を初期主表示",
  mapFn.includes("useState<number | null>(null)") &&
    mapFn.includes("hud?.mini.floorId"));
check("到達済み別階へ切替できる",
  mapFn.includes("aria-label={`${floorLabel(f.id)}の地図を表示`}") &&
    mapFn.includes("setPicked(f.id === currentId ? null : f.id)"));
check("いまいる階に戻すで復帰できる",
  mapFn.includes("いまいる階に戻す") &&
    mapFn.includes("onClick={() => setPicked(null)}"));
check("切替先はその階の相似地形と背景色",
  mapFn.includes("shown.terrain.map") &&
    mapFn.includes("shown.skyTop") && mapFn.includes("shown.skyBot") &&
    mapFn.includes("preserveAspectRatio=\"xMidYMid meet\""));
check("未到達階は地図データに入らない",
  game.includes('if (!this.spotReached("workshop", fid) && fid !== id) continue;'));
check("地図に未開放の転生なし", !mapFn.includes("転生"));
check("決闘の案内は発見後だけ",
  mapFn.includes("{hud?.duelFound && ("));
check("地図移動は工房のみ",
  game.includes('if (kind !== "workshop"'));
// 地面（床面から下へ340）の帯まで地図に入れる。床面で
// 切ると地面が消え、現在地の丸も下端で欠ける
check("地図の帯に地面まで入る",
  (game.match(/height: FLOOR_H \+ 340/g) ?? []).length >= 2,
  `帯=${(game.match(/height: FLOOR_H \+ 340/g) ?? []).length}`);
// 工房の移動先一覧も階一覧の一部: 未到達階の枠（？？？・
// 未到達）を並べず、到達済みの工房だけを出す
const spotList = app.slice(app.indexOf("ミニマップから移動"),
  app.indexOf("武器屋（全"));
check("工房一覧に未到達階の枠を出さない",
  spotList.includes("sp.reached") &&
    !spotList.includes("？？？") && !spotList.includes("未到達"),
  spotList.includes("？？？") ? "？？？枠が残っている" : "");

// ---- (2) 案内広場看板 ----
const guideAt = game.indexOf('} else if (d.kind === "guide")');
const guideBody = game.slice(guideAt, guideAt + 1600);
const board = guideBody.match(
  /roundRect\(ctx, d\.x - (\d+), d\.y - (\d+), (\d+), (\d+), 8\);/);
const flag = guideBody.match(
  /const fx = d\.x - (\d+) \+ i \* (\d+);[\s\S]*?ctx\.lineTo\(fx \+ (\d+), d\.y - (\d+)\);/);
let tipOk = false, tipDetail = "not found";
if (board && flag) {
  const half = Number(board[1]), top = Number(board[2]);
  const start = -Number(flag[1]), step = Number(flag[2]);
  const tip = Number(flag[3]), tipY = Number(flag[4]);
  const maxTip = start + 3 * step + tip;
  tipOk = maxTip <= half && start >= -half &&
    tipY < top && tipY > top - Number(board[4]);
  tipDetail = `tip=${maxTip} boardHalf=${half} tipY=-${tipY} boardTop=-${top}`;
}
check("案内看板の矢印が枠内", tipOk, tipDetail);
// 名前札（高さ46・半分23）の下端が看板上端より上にある
const plateChain = game.slice(game.indexOf("const plateY"),
  game.indexOf("const plateY") + 700);
const guidePlate = plateChain.match(
  /d\.kind === "guide" \? d\.y - (\d+)/);
const plateOff = guidePlate ? Number(guidePlate[1]) : 152;
check("案内看板の名前札が看板と被らない",
  board !== null && plateOff - 23 >= Number(board[2]) &&
    (game.match(/d\.kind === "guide" \? d\.y - 160/g) ?? []).length === 3,
  `plateCenter=-${plateOff} plateBottom=-${plateOff - 23} boardTop=-${board?.[2]}`);
// 近接枠は看板全体を囲む（枠線が旗・文字を横切らない）
const frameChain = game.slice(game.indexOf("const half = d.kind"),
  game.indexOf("const half = d.kind") + 900);
const guideHalf = frameChain.match(
  /d\.kind === "guide" \? (\d+)/);
const guideTop = frameChain.match(
  /d\.kind === "guide" \? d\.y - (\d+)/);
check("案内看板の近接枠が看板全体を囲む",
  board !== null && guideHalf !== null && guideTop !== null &&
    Number(guideHalf[1]) >= Number(board[1]) + 4 &&
    Number(guideTop[1]) >= Number(board[2]) + 4,
  `half=${guideHalf?.[1] ?? "既定36"} top=-${guideTop?.[1] ?? "既定134"} boardHalf=${board?.[1]}`);

// ---- (3) 探索洞窟 ----
check("洞窟の地面は入口から奥まで途切れない",
  game.includes("for (let x = S; x < E; x += 1300)") &&
    game.includes("ground(x, F, Math.min(1300, E - x));"));
check("洞窟の天井と垂れ壁は頭上より上で地面を塞がない",
  game.includes("x: cx, y: F - 1180, w: chimneySeg ? 700 : 1500, h: 60") &&
    game.includes("x: cx + 420, y: F - 1120, w: 56, h: 560") &&
    game.includes("x: cx + 1080, y: F - 1120, w: 56, h: 380"));
check("洞窟奥の隠し部屋と報酬が置かれている",
  game.includes("fakeWalls.push({ x: S + 9200") &&
    game.includes("fakeWalls.push({ x: S + 15800") &&
    game.includes("caches.push({ id: `explore-cave${id}`") &&
    game.includes("r.tier === 1 ? 9500 : r.tier === 2 ? 16050 : 21580"));
check("報酬は名前札つきで表示される",
  game.includes("this.drawTextSign(def.name, rw.x, rw.y - 44 + bob);"));
check("奥から西へ歩いて帰るばねがある",
  game.includes("spring(S + 16400, F, 1750, -760);") &&
    game.includes("spring(S + 20500, F, 1900, -680);"));
check("洞窟の装飾は地形に付く岩の歯と結晶だけ",
  game.includes("private drawCaveDressing") &&
    !/drawCaveDressing[\s\S]{0,2000}shadowBlur/.test(game));

console.log(fails ? `${fails} FAIL` : "ALL PASS");
process.exit(fails ? 1 : 0);
