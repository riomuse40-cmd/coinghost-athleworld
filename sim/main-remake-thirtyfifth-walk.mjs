// Slice 35 real-input walk: Playwright keyboard hold against
// the local public-server build (temporary DB). Position
// feedback comes from the presence table the 1s heartbeat
// writes; steering is keyboard only, cheat code entry only
// (all techniques + all stages; exploration items NOT
// granted, so branch chests are obtained by touching them).
// Route: workshop gallery -> climb shelves -> seal roof ->
// east room ground -> exploration ground -> stairs -> road
// over the cave -> 4 branch chests -> road east end ->
// walk back west to the east room.
import { chromium } from "/opt/muse/assets/spaces/ts-runtime/dist/node_modules/playwright-core/index.mjs";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";

const tag = process.argv[2] ?? "desktop";
const width = +(process.argv[3] ?? 1280);
const height = +(process.argv[4] ?? 800);
const dbPath = process.argv[5] ?? "/tmp/cg30.db";
const out = "/home/hatch/workspace/ts-spaces/2dopunwarudoasure/evidence/main-remake-thirtyfifth-slice-2027-01-02-screens";
mkdirSync(out, { recursive: true });
const db = new DatabaseSync(dbPath, { readOnly: true });
const tStart = Date.now();
function pos() {
  const r = db.prepare(
    "select x,y from online_players where created_at>? order by last_seen desc limit 1",
  ).get(tStart - 5000);
  return r ? { x: Math.round(r.x), h: Math.round(700 - (r.y + 44)) } : null;
}
function chests() {
  const rows = db.prepare("select data from saves").all();
  const found = [];
  for (const r of rows) {
    const m = String(r.data).match(/explore-road1-\d/g);
    if (m) found.push(...m);
  }
  return [...new Set(found)].sort();
}

const b = await chromium.launch({ executablePath: process.env.CG_CHROME });
const page = await b.newPage({ viewport: { width, height } });
const log = [];
const shot = async (n) => {
  await page.screenshot({ path: `${out}/${tag}-${n}.png` });
  const p = pos();
  console.log(tag, n, JSON.stringify(p), "chests", chests().join(","));
  log.push({ screen: `${tag}-${n}.png`, pos: p, chests: chests() });
};
await page.goto(`http://localhost:${process.argv[6] ?? 18130}/`);
await page.getByRole("button", { name: "塔へ入る" }).click({ timeout: 20000 });
await page.waitForTimeout(1500);
await shot("開始直後");
await page.getByRole("button", { name: "設定", exact: true }).click();
await page.getByLabel("チートコード").fill("1021021");
await page.getByRole("button", { name: "開発者モードを解錠する" }).click();
await page.getByRole("button", { name: "チート：全ての技を習得" }).click();
await page.getByRole("button", { name: "チート：全ステージ解放・クリア済み" }).click();
await page.waitForTimeout(600);
await page.getByRole("button", { name: /軽量/ }).first().click().catch(() => {});
await page.waitForTimeout(400);
await page.getByRole("button", { name: "設定を閉じる" }).click();
await page.waitForTimeout(600);
await page.mouse.click(width / 2, height / 2);
await shot("チート適用後");

const held = new Set();
async function setKeys(keys) {
  for (const k of [...held]) if (!keys.includes(k)) {
    await page.keyboard.up(k); held.delete(k);
  }
  for (const k of keys) if (!held.has(k)) {
    await page.keyboard.down(k); held.add(k);
  }
}
async function jumpPulse() {
  // hold near apex: releasing early cuts the jump velocity
  await page.keyboard.down("ArrowUp");
  await page.waitForTimeout(220);
  await page.keyboard.up("ArrowUp");
}
// Closed-loop goTo at heartbeat rate: hold toward tx, pulse
// jump when below th (spaced so air jumps are not wasted),
// dash with Shift when far and roughly level if dash=true.
async function goTo(tx, th, label, timeout = 60000, opts = {}) {
  const t0 = Date.now();
  let lastJump = 0, lastPos = null, stuckSince = Date.now(), lastEsc = 0;
  let ok = false;
  while (Date.now() - t0 < timeout) {
    const p = pos();
    if (!p) { await page.waitForTimeout(200); continue; }
    const dx = tx - p.x;
    if (Math.abs(dx) < (opts.tolX ?? 55) &&
        Math.abs(p.h - th) < (opts.tolH ?? 55)) { ok = true; break; }
    if (lastPos && Math.abs(p.x - lastPos.x) > 12) stuckSince = Date.now();
    lastPos = p;
    const keys = [];
    // above the target shelf and close: release and drop on
    const dropping = p.h > th - 20 && p.h < th + 120 &&
      Math.abs(dx) < 130 && th > 100;
    if (!dropping && dx > 90) keys.push("ArrowRight");
    else if (!dropping && dx < -90) keys.push("ArrowLeft");
    if (opts.dash && Math.abs(dx) > 500 && Math.abs(p.h - th) < 120)
      keys.push("Shift");
    await setKeys(keys);
    const needUp = th > p.h + 40;
    const stuck = Date.now() - stuckSince > 2500 && Math.abs(dx) > 60;
    // head-butting a workshop block opens its panel and
    // freezes the fox; Escape closes a panel, but opens
    // pause when none is up, so only press it when a panel
    // or the pause sheet is actually on screen
    if (Date.now() - stuckSince > 3000 && Date.now() - lastEsc > 4000) {
      lastEsc = Date.now();
      const panelOpen = await page.evaluate(() => {
        const t = document.body.innerText;
        return t.includes("ポーズ") ||
          [...document.querySelectorAll("button")]
            .some((b) => b.textContent.includes("閉じる") &&
              b.getBoundingClientRect().width > 0);
      }).catch(() => false);
      if (panelOpen) {
        await setKeys([]);
        await page.keyboard.press("Escape");
        await page.waitForTimeout(400);
      } else if (p.h <= th + 80) {
        await setKeys([dx > 0 ? "ArrowLeft" : "ArrowRight"]);
        await page.waitForTimeout(500);
        await setKeys([dx > 0 ? "ArrowRight" : "ArrowLeft", "Shift"]);
        await page.waitForTimeout(250);
        await jumpPulse();
        await page.waitForTimeout(450);
        await jumpPulse();
      } else if (p.h > th + 80 && Math.abs(dx) <= 130) {
        // drop through the one-way shelf underfoot
        await page.keyboard.down("ArrowDown");
        await page.waitForTimeout(350);
        await page.keyboard.up("ArrowDown");
      } else if (p.h > th + 80) {
        // above the target but blocked sideways (cave
        // roof rocks): jump toward the target over them
        await setKeys([dx > 0 ? "ArrowRight" : "ArrowLeft"]);
        await jumpPulse();
        await page.waitForTimeout(450);
        await jumpPulse();
        await page.waitForTimeout(450);
        await jumpPulse();
      }
      stuckSince = Date.now();
      continue;
    }
    const inWindow = !opts.jumpWindow ||
      Math.abs(dx) < opts.jumpWindow || stuck;
    const aboveTarget = p.h > th + 120 && Math.abs(dx) < 200;
    if ((needUp || stuck || opts.hop) && inWindow && !aboveTarget &&
        Date.now() - lastJump > (opts.jumpGap ?? 750)) {
      lastJump = Date.now();
      // against a wall, holding toward it pins the fox and
      // eats the jump; release horizontal for the first pulse
      if (stuck && needUp) await setKeys([]);
      await jumpPulse();
      if (stuck && needUp) await setKeys(keys);
      if (opts.double || opts.triple) {
        await page.waitForTimeout(450); await jumpPulse();
      }
      if (opts.triple) { await page.waitForTimeout(450); await jumpPulse(); }
    }
    await page.waitForTimeout(160);
  }
  await setKeys([]);
  await page.waitForTimeout(600);
  await shot(label);
  console.log(tag, "goTo", label, ok ? "OK" : "TIMEOUT", JSON.stringify(pos()));
  return ok;
}


// Road segments (floor 1): anchors at h1040, between them
// 380px shelves alternating h1040/1260 with 95px gaps.
// Travel shelf-centre to shelf-centre so each gap/rise is
// jumped deliberately instead of walking off an edge.
function roadSegs() {
  const anchors = [[6400, 6650],
    ...[9000, 13000, 17000, 21000].map((bx) => [bx - 220, bx + 220]),
    [22480, 22700]];
  const out = anchors.map(([x0, x1]) => ({ x: x0, h: 1040, w: x1 - x0 }));
  for (let a = 0; a + 1 < anchors.length; a++) {
    const from = anchors[a][1], to = anchors[a + 1][0];
    const span = to - from;
    const n = Math.max(1, Math.round(span / 475));
    const w = (span - (n + 1) * 95) / n;
    for (let i = 0; i < n; i++) {
      const x = from + 95 + i * (w + 95);
      const under = a >= 1 && a <= 4 && x < from + 1180;
      out.push({ x, h: 1040 + (under ? 0 : [0, 220][i % 2]), w });
    }
  }
  return out.sort((p, q) => p.x - q.x)
    .map((g) => ({ cx: 3360 + g.x + g.w / 2, h: g.h }));
}
// slice 34: continuous held-key run with double-jump
// pulses. Stopping on every road shelf (slice 33) with
// 1s-old position feedback walked the fox off shelf
// edges into the cave at 390px; holding the direction
// and pulsing jumps crosses the 95px gaps and 220px
// rises the way a player holding the key does.
async function runHold(tx, label, dir, timeout = 90000, opts = {}) {
  const t0 = Date.now();
  const key = dir > 0 ? "ArrowRight" : "ArrowLeft";
  let ok = false;
  while (Date.now() - t0 < timeout) {
    const p = pos();
    if (p && (dir > 0 ? p.x >= tx - 60 : p.x <= tx + 60) &&
        (!opts.minH || p.h >= opts.minH)) { ok = true; break; }
    if (p && opts.minH && p.h < opts.minH &&
        Date.now() - t0 > 4000) break;
    await setKeys(opts.dash ? [key, "Shift"] : [key]);
    await jumpPulse();
    await page.waitForTimeout(380);
    await jumpPulse();
    await page.waitForTimeout(380);
    await jumpPulse();
    await page.waitForTimeout(520);
  }
  await setKeys([]);
  await page.waitForTimeout(600);
  await shot(label);
  console.log(tag, "runHold", label, ok ? "OK" : "FAIL",
    JSON.stringify(pos()));
  return ok;
}
// short taps with a heartbeat wait between them: precise
// positioning on the branch anchor despite 1s-old feedback
async function nudgeTo(tx, label) {
  await page.waitForTimeout(1800); // let the fox land first
  for (let i = 0; i < 24; i++) {
    const p = pos();
    if (!p) { await page.waitForTimeout(1100); continue; }
    if (Math.abs(p.x - tx) <= 60 && p.h > 900) break;
    if (p.h <= 900) break;
    const key = p.x < tx ? "ArrowRight" : "ArrowLeft";
    await page.keyboard.down(key);
    await page.waitForTimeout(130);
    await page.keyboard.up(key);
    await page.waitForTimeout(1100);
  }
  await shot(label);
  console.log(tag, "nudgeTo", label, JSON.stringify(pos()));
}
// hold one direction on the ground, no jumps: through
// the seal gate gap at the west wall's foot
async function runFlat(tx, label, dir, timeout = 30000) {
  const t0 = Date.now();
  const key = dir > 0 ? "ArrowRight" : "ArrowLeft";
  let ok = false;
  while (Date.now() - t0 < timeout) {
    const p = pos();
    if (p && (dir > 0 ? p.x >= tx : p.x <= tx)) { ok = true; break; }
    await setKeys([key]);
    await page.waitForTimeout(200);
  }
  await setKeys([]);
  await page.waitForTimeout(500);
  await shot(label);
  console.log(tag, "runFlat", label, ok ? "OK" : "FAIL",
    JSON.stringify(pos()));
  return ok;
}
async function roadTo(tx, label) {
  const p0 = pos(); if (!p0) return false;
  const dir = tx > p0.x ? 1 : -1;
  // 1s-old feedback overshoots the stop by ~330px;
  // aim short so the fox settles near the target
  return runHold(tx - dir * 330, label, dir, 90000, { minH: 750 });
}


// --- west climb to the seal roof (floor 1, world coords) ---
await goTo(1750, 285, "回廊・段の西", 30000, { double: true, hop: true, jumpGap: 600 });
await goTo(2050, 285, "回廊・段を越えた東", 30000, { double: true, hop: true, jumpGap: 600 });
for (let ropeTry = 0; ropeTry < 1; ropeTry++) {
  const rp = pos();
  if (rp && rp.x > 3100) break;
  await goTo(1850, 285, "回廊・ロープの足場", 30000,
    { triple: true, hop: true, jumpGap: 600, tolX: 90, tolH: 90 });
  await page.keyboard.down("ArrowUp");
  await page.keyboard.press("q");
  await page.waitForTimeout(3000);
  await page.keyboard.up("ArrowUp");
  await page.keyboard.down("ArrowRight");
  await page.waitForTimeout(600);
  await page.keyboard.up("ArrowRight");
  await jumpPulse();
  await page.waitForTimeout(1200);
  await shot("登り棚・ロープ");
  await goTo(2400, 1062, "結界の屋根", 35000,
    { triple: true, jumpGap: 900, tolX: 140, tolH: 130 });
  await goTo(3200, 1062, "結界の屋根・東端", 35000,
    { triple: true, hop: true, jumpGap: 700, tolX: 120, tolH: 130 });
  await goTo(3400, 0, "屋根から東の部屋", 30000,
    { triple: true, hop: true, jumpGap: 700, dash: true });
}
for (let round = 0; round < 8; round++) {
  const p = pos();
  if (p && p.x > 3150) break;
  if (round % 2 === 1) {
    // climb shelves west of the seal, over its roof
    await goTo(1890, 720, "登り棚・720", 35000, { triple: true, jumpGap: 1200, tolX: 120, tolH: 110 });
    await goTo(1600, 845, "登り棚・845", 35000, { triple: true, jumpGap: 1200, tolX: 120, tolH: 110 });
    await goTo(1850, 945, "登り棚・945", 35000, { triple: true, jumpGap: 1200, tolX: 120, tolH: 110 });
    await goTo(2400, 1062, "結界の屋根", 35000, { triple: true, jumpGap: 1200, tolX: 120, tolH: 110 });
    await goTo(3400, 0, "屋根から東の部屋", 30000,
      { triple: true, hop: true, jumpGap: 700, dash: true });
  } else {
    await goTo(1980, 0, "結界の西・地面", 30000,
      { triple: true, hop: true, jumpGap: 700 });
    await runFlat(2320, "周回入口・地面", 1, 30000);
    await goTo(2500, 220, "周回・バネの棚", 40000,
      { triple: true, hop: true, jumpGap: 700, dash: true, tolX: 140, tolH: 140 });
    await goTo(2500, 500, "周回・中段の棚", 30000,
      { triple: true, hop: true, jumpGap: 700, tolX: 140, tolH: 140 });
    await goTo(2680, 680, "周回・上段の雲", 30000,
      { triple: true, hop: true, jumpGap: 700, tolX: 140, tolH: 140 });
    await goTo(2850, 760, "周回・ゴールの橋", 30000,
      { triple: true, hop: true, jumpGap: 700, tolX: 140, tolH: 140 });
    await goTo(3400, 0, "結界の東壁を越える", 40000,
      { triple: true, hop: true, jumpGap: 700, dash: true });
  }
}
await goTo(3300, 0, "東の部屋・地面", 45000, { hop: true });
await goTo(3750, 0, "探索入口・一本道", 45000, { hop: true });
// --- exploration ground east to the stairs ---
await goTo(7900, 0, "探索の地面・東へ", 90000, { dash: true, hop: true, double: true, jumpGap: 650 });
for (const [sx, sh, sl] of [
  [8000, 200, "道への階段・1段目"], [8280, 370, "道への階段・2段目"],
  [8560, 540, "道への階段・中段"], [8840, 710, "道への階段・4段目"],
  [9120, 880, "道への階段・上段"], [9400, 1050, "道への階段・最上段"],
]) await goTo(sx, sh, sl, 45000, { triple: true, hop: true, jumpGap: 700, tolX: 90, tolH: 80 });
await goTo(9900, 1040, "洞窟の上の道・西端", 60000, { double: true, jumpGap: 600 });
// --- road east, all four branch chests (bx 9000/13000/
// 17000/21000, S=3360; chest h1438 at S+bx+530, branch 4
// at S+bx+930). Slice 35: branches 2-4 chest + walk-back
// at both widths, branch 1 maintained. Each branch:
// road anchor -> branch athletics -> chest -> drop back
// to the road anchor (recorded), then east to the next.
const branches = [
  { n: 1, ex: 12360, cx: 12890 },
  { n: 2, ex: 16360, cx: 16890 },
  { n: 3, ex: 20360, cx: 20990 },
  { n: 4, ex: 24360, cx: 25290 },
];
// stepping ledges per branch (world x, height), from
// game.ts branch terrain: b2 platform h1220 + patrol
// cloud h1400, b3 narrow ledges h1200/h1330 + cloud
// h1400, b4 cloud h1240 + spring + cloud h1400
const branchLedges = {
  1: [[12950, 1400]],
  2: [[16510, 1220], [16850, 1400]],
  3: [[20445, 1200], [20735, 1330], [21090, 1400]],
  4: [[24510, 1240], [25290, 1400]],
};
async function recoverToRoad(ex, el) {
  const pp = pos();
  if (pp && pp.h >= 700) return;
  await runHold(8800, "洞窟から階段へ戻る", -1, 90000, {});
  await goTo(8735, 540, "階段の中段へ", 45000,
    { triple: true, hop: true, jumpGap: 800, tolX: 130, tolH: 130 });
  await goTo(9900, 1040, "道へ戻る", 90000,
    { triple: true, hop: true, jumpGap: 900, tolX: 130, tolH: 130 });
  await roadTo(ex - 190, el);
}
// held-east launch sweep: from west of the branch entry,
// hold Right and pulse triple jumps, glide, brake. The
// timing variants cover the branch 1 spring (slice 34)
// and plain ledge crossings on branches 2-4.
async function launchSweep(ex, cx, cl, t) {
  await nudgeTo(ex - 120, `分岐入口・西`);
  if ((pos()?.h ?? 0) <= 900) return false;
  const v = [
    { pre: 600, gap: 380, glide: 400, brake: 350 },
    { pre: 150, gap: 380, glide: 500, brake: 250 },
    { pre: 450, gap: 380, glide: 300, brake: 450 },
    { pre: 200, gap: 520, glide: 600, brake: 200 },
    { pre: 100, gap: 330, glide: 900, brake: 500 },
    { pre: 300, gap: 450, glide: 800, brake: 350 },
    { pre: 250, gap: 410, glide: 650, brake: 400 },
  ][t % 7];
  console.log(tag, "launch variant", t, JSON.stringify(v),
    JSON.stringify(pos()));
  await page.keyboard.down("ArrowRight");
  await page.waitForTimeout(v.pre);
  await jumpPulse();
  await page.waitForTimeout(v.gap);
  await jumpPulse();
  await page.waitForTimeout(v.gap);
  await jumpPulse();
  await page.waitForTimeout(700);
  if (v.glide > 0) {
    await page.keyboard.down("ArrowUp");
    await page.waitForTimeout(v.glide);
    await page.keyboard.up("ArrowUp");
  }
  await page.keyboard.up("ArrowRight");
  await page.keyboard.down("ArrowLeft");
  await page.waitForTimeout(v.brake);
  await page.keyboard.up("ArrowLeft");
  await page.waitForTimeout(1200);
  await shot(cl);
  await page.waitForTimeout(1500);
  return true;
}
for (const br of branches) {
  const el = `分岐${br.n}・入口`;
  const cl = `分岐${br.n}・宝箱`;
  const chestId = `explore-road1-${br.n}`;
  await roadTo(br.ex - 190, el);
  for (let t = 0; t < 16 && !chests().includes(chestId); t++) {
    await recoverToRoad(br.ex, el);
    const p = pos();
    if (!p || p.h <= 700) continue;
    // east of the chest already (overshoot): walk back
    // west along the road to the branch entry first
    if (p.x > br.cx + 500) {
      await roadTo(br.ex - 190, el);
      continue;
    }
    if (br.n === 1) {
      await launchSweep(br.ex, br.cx, cl, t);
    } else if (t % 3 === 2) {
      await launchSweep(br.ex, br.cx, cl, t);
    } else {
      // ledge by ledge with held keys + triple pulses
      for (const [lx, lh] of branchLedges[br.n]) {
        await goTo(lx, lh, `${cl}・足場${lx}`, 45000,
          { triple: true, hop: true, jumpGap: 650, tolX: 80, tolH: 90 });
        if (chests().includes(chestId)) break;
        const q = pos();
        if (!q || q.h < 700) break;
      }
      if (!chests().includes(chestId)) {
        await goTo(br.cx, 1438, cl, 45000,
          { triple: true, hop: true, dash: true, jumpGap: 700, tolX: 70, tolH: 90 });
        await page.waitForTimeout(1500);
      }
    }
    if (chests().includes(chestId)) break;
    // branch 4 spring: stand on the west cloud, walk east
    // onto the spring without jump pulses, ride the launch
    if (br.n === 4 && !chests().includes(chestId)) {
      const q = pos();
      if (q && q.h > 1100 && q.x < br.cx) {
        await page.keyboard.down("ArrowRight");
        await page.waitForTimeout(1100);
        await jumpPulse();
        await page.waitForTimeout(450);
        await jumpPulse();
        await page.keyboard.up("ArrowRight");
        await page.waitForTimeout(1500);
        await shot(cl);
        await page.waitForTimeout(1200);
      }
    }
  }
  await shot(cl);
  console.log(tag, "branch", br.n, "chest",
    chests().includes(chestId) ? "OK" : "MISSING",
    JSON.stringify(pos()), chests().join(","));
  // drop back to the road anchor west of the branch:
  // the walk-back start for this branch, recorded
  await recoverToRoad(br.ex, el);
  await goTo(br.ex - 60, 1040, `分岐${br.n}・道へ戻る`, 60000,
    { double: true, hop: true, jumpGap: 700, tolX: 90, tolH: 90 });
  console.log(tag, "branch", br.n, "back-on-road",
    JSON.stringify(pos()));
}
// --- walk back west from branch 4, stopping at each
// branch anchor on the road (walk-back proof per branch)
let fellOnReturn = false;
for (const br of [...branches].reverse()) {
  if (fellOnReturn) break;
  await roadTo(br.ex, `帰り道・分岐${br.n}入口`);
  const p = pos();
  console.log(tag, "return-stop branch", br.n, JSON.stringify(p));
  if (!p || p.h < 700) fellOnReturn = true;
}
if (!fellOnReturn) await roadTo(9900, "帰り道・道の西端");
await goTo(8735, 540, "帰り道・階段の中段", 60000, { hop: true });
await goTo(7000, 0, "帰り道・探索の地面", 90000, { dash: true, hop: true, double: true, jumpGap: 650 });
await goTo(3900, 0, "歩いて帰還・東の部屋", 90000, { dash: true, hop: true, jumpGap: 800 });

console.log(tag, "FINAL", JSON.stringify(pos()), "chests", chests().join(","));
console.log(JSON.stringify(log));
await b.close();
