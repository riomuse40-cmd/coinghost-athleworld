// 壁キック全壁面 (2026-12-23 ユーザー指示「壁キックはどこの壁でも」):
// noKick 例外の完全削除、全壁面で蹴れること、同じ壁面の
// 再キック間隔（登攀バランス）維持、技なしでは蹴れないこと。
import { readFileSync } from "node:fs";
import { G, check, finish, makeGame, step, coreRegression } from "./main-slice-harness.ts";
const src = readFileSync("client/src/game.ts", "utf8");
check("noKick完全削除", !src.includes("noKick"), `残存=${(src.match(/noKick/g) ?? []).length}`);
const g = makeGame(["double","triple","dash","glide","wallkick"]);
// 全ソリッドの左右面: 隣に浮かせて跳ぶと蹴れる（vyが跳躍級に反転）
// 埋没面（隣が別ソリッド内）は物理的に触れないので除外し件数を出す
let faces=0, kicked=0, buried=0; const fails:string[]=[];
const solids = g.scene.solids.filter((s:any)=>!s.oneWay && s.h>=44 && g.solidLive(s) && !s.arena && s.y<2000);
for (const s of solids) {
  for (const side of [-1,1]) {
    const px = side<0 ? s.x-34-2 : s.x+s.w+2;
    const py = s.y + Math.min(s.h-50, 120);
    const inside = g.scene.solids.some((o:any)=>o!==s && !o.oneWay && px<o.x+o.w && px+34>o.x && py<o.y+o.h && py+44>o.y);
    const headroom = g.scene.solids.some((o:any)=>o!==s && !o.oneWay && px<o.x+o.w && px+34>o.x && py-190<o.y+o.h && py>o.y);
    if (inside || headroom) { buried++; continue; }
    faces++;
    g.px=px; g.py=py; g.vx=0; g.vy=120; g.grounded=false; g.airJumps=99;
    g.lastKickSol=null; g.lastKickLock=0; g.wallCoyote=0; g.glideAuto=false; g.gliding=false; g.dashTime=0;
    g.camX=g.px-300; g.camY=g.py-400; g.viewW=900; g.viewH=700;
    step(g,{jump:true, left:side>0, right:side<0});
    if (g.vy < -500) kicked++; else if (fails.length<8) fails.push(`${s.kind}@${s.x},${s.y} ${s.w}x${s.h} side${side} vy=${Math.round(g.vy)}`);
  }
}
check("全壁面で蹴れる", faces>0 && kicked===faces, `面${faces} 蹴${kicked} 埋没除外${buried} ${fails.join(" / ")}`);
// 同じ壁面の再キック間隔: 直後は同じ面を蹴れない（1.2秒ロック維持）
const wall = solids.find((s:any)=>s.h>=400 && s.w<=44);
if (wall) {
  g.px=wall.x-36; g.py=wall.y+120; g.vx=0; g.vy=120; g.grounded=false; g.airJumps=99;
  g.lastKickSol=null; g.lastKickLock=0; g.camX=g.px-300; g.camY=g.py-400;
  step(g,{jump:true,right:true});
  const first=g.vy;
  g.px=wall.x-36; g.py=wall.y+120; g.vx=0; g.vy=120; g.grounded=false;
  step(g,{jump:false}); step(g,{jump:true,right:true});
  check("同じ壁面の再キック間隔維持", first<-500 && g.vy>-500, `1回目vy=${Math.round(first)} 直後vy=${Math.round(g.vy)} lock=${g.lastKickLock.toFixed(2)}`);
}
// 技なし・OFFでは蹴れない
for (const [label,gg] of [["技なし",makeGame([])],["壁キックOFF",makeGame(["wallkick"],["wallkick"])]] as const) {
  const w2 = gg.scene.solids.find((s:any)=>s.h>=400 && s.w<=44 && !s.oneWay);
  gg.px=w2.x-36; gg.py=w2.y+120; gg.vx=0; gg.vy=120; gg.grounded=false; gg.airJumps=99;
  gg.camX=gg.px-300; gg.camY=gg.py-400; gg.viewW=900; gg.viewH=700;
  step(gg,{jump:true,right:true});
  check(`${label}では蹴れない`, gg.vy>-500, `vy=${Math.round(gg.vy)}`);
}
coreRegression();
finish();
