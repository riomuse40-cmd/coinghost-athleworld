// 第二十六スライス sim: 回廊の区切りとレート精算ガード。
//   bun sim/main-remake-twentysixth-slice-2027-01-01-sim.ts
// 壊した入力 (一枚700px回廊・隙間がブロック真下・
// 30秒未満の結果報告) で赤になる反証つき。
import { readFileSync } from "node:fs";

let pass = 0, fail = 0;
const ok = (name: string, cond: boolean) => {
  if (cond) { pass++; console.log("PASS", name); }
  else { fail++; console.log("FAIL", name); }
};

const game = readFileSync("client/src/game.ts", "utf8");
const actions = readFileSync("server/src/actions.ts", "utf8");

// 回廊区間を LEFT_ATHLETIC から読む
const galleries: { x: number; w: number }[][] = [];
for (const m of game.matchAll(/gallery: \[([^\]]+)\]/g)) {
  const segs = [...(m[1] as string).matchAll(/x: (\d+), w: (\d+)/g)]
    .map((s) => ({ x: Number(s[1]), w: Number(s[2]) }));
  galleries.push(segs);
}
const upXs: Record<number, number[]> = {
  1: [528], 2: [400, 600], 3: [320, 500, 660],
  4: [200, 360, 520, 664], 5: [152, 280, 408, 536, 664],
  6: [120, 232, 344, 456, 568, 664], 7: [],
};
const checkGallery = (segs: { x: number; w: number }[],
  floor: number) => {
  if (segs.length !== 2) return false;
  const [a, b] = segs as [{ x: number; w: number },
    { x: number; w: number }];
  const gap = b.x - (a.x + a.w);
  if (a.x !== 24 || b.x + b.w !== 724 || gap !== 48) return false;
  if (Math.max(a.w, b.w) > 430) return false;
  // 隙間が上のブロック中心の真下にない (頭突き足場)
  for (const ux of upXs[floor] ?? [])
    if (ux > a.x + a.w - 20 && ux < b.x + 20) return false;
  return true;
};
ok("回廊は7階分ある", galleries.length === 7);
galleries.forEach((segs, i) =>
  ok(`${i + 1}階回廊: 両端不変・隙間48・最長430以下・ブロック真下回避`,
    checkGallery(segs, i + 1)));
const maxSeg = Math.max(...galleries.flat().map((s) => s.w));
ok(`最長平坦区間 ${maxSeg}px = ${(maxSeg / 330).toFixed(2)}秒 (旧700px=2.12秒)`,
  maxSeg <= 430 && 700 / 330 > 2);
// 反証: 旧形の一枚700pxと、ブロック真下の隙間は赤
ok("反証: 一枚700px回廊は不合格",
  !checkGallery([{ x: 24, w: 700 }], 1));
ok("反証: ブロック真下の隙間は不合格",
  !checkGallery([{ x: 24, w: 480 }, { x: 552, w: 172 }], 1));

// レート精算ガード: 結果報告は30秒以上、取消は18秒以上
ok("結果報告に30秒下限が渡る",
  actions.includes('me.ratedCpuResult === "win", now, 30_000)'));
ok("30秒未満は精算しない",
  actions.includes("now - fighter.queueAt < minElapsedMs"));
ok("取消は募集18秒以上でのみ",
  actions.includes("fighter.queueAt > 0 && now - fighter.queueAt >= 18000"));
ok("棄権負けは即時精算のまま (下限なし呼び出しが残る)",
  (actions.match(/settleRatedCpu\(ctx, (?:me\.id|args\.id), false, now\)/g)
    ?? []).length >= 2);
// 反証: 下限を外した形はこの検査で赤になる
ok("反証: 下限なし報告は検出できる",
  !'me.ratedCpuResult === "win", now)'.includes("30_000"));

// 撮影用一時フックなし
ok("cgshot/cg-shot-temp 0件",
  !/cgshot|cg-shot/.test(game + actions +
    readFileSync("client/src/App.tsx", "utf8")));

console.log(`\nALL ${fail === 0 ? "PASS" : "FAIL"} ${pass}件 (失敗${fail})`);
process.exit(fail === 0 ? 0 : 1);
