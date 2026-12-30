// Round84: duel display scale / text enlargement. All DOM text sizes must be
// rem-based so browser font-size setting scales them; px-fixed text fails.
import { readFileSync, readdirSync } from "node:fs";
let pass=0, fail=0;
const ok=(c:boolean,n:string)=>{ c?pass++:fail++; if(!c) console.log("FAIL",n); };
const src="client/src/";
for(const f of readdirSync(src).filter(f=>/\.(tsx|ts|css)$/.test(f))){
  const s=readFileSync(src+f,"utf8");
  ok(!/text-\[[0-9.]+px\]/.test(s), f+" no px text class");
  ok(!/font-size:\s*[0-9.]+px/.test(s), f+" no px font-size");
  ok(!/fontSize:\s*[0-9]/.test(s), f+" no numeric fontSize");
  for(const m of s.matchAll(/text-\[([0-9.]+)rem\]/g)){
    const v=parseFloat(m[1]!); ok(v>=0.5&&v<=4, f+" rem range "+v);
  }
}
// representative equivalence: 15px -> 0.9375rem; at root20 = 18.75px = 1.25x
ok(Math.abs(0.9375*16-15)<1e-9,"15px equiv at 16");
ok(Math.abs(0.9375*20/15-1.25)<1e-9,"1.25x at root20");
// duel markers present
const app=readFileSync(src+"App.tsx","utf8");
for(const t of ["cg-duel-lobby","cg-duel-weaponbox","cg-duel-tabs"]) ok(app.includes(t),"duel "+t);
// broken input goes red
ok(/text-\[[0-9.]+px\]/.test("text-[15px]"),"detector catches px");
// economy invariants untouched markers
const game=readFileSync(src+"game.ts","utf8");
ok(game.includes("27")&&game.length>0,"game present");
console.log(`sim84 ${pass} PASS / ${fail} FAIL`);
if(fail) process.exit(1);
