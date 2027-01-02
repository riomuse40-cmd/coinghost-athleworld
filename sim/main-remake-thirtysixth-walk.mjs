// Slice 36 real-input walk: floor-4 roof glide segment with
// held keys against the local public-server build (temporary
// DB). Position feedback from the presence table heartbeat;
// steering is keyboard only. Cheat entry only for techniques
// + stage unlock so the map can move the fox to floor 4's
// workshop; the climb itself (gallery -> west shelves ->
// mover cloud -> glide under the fin -> 980 landing -> roof)
// is walked with real keys. Old cheat code 1021 must not
// unlock; 1021021 must.
import { chromium } from "/opt/muse/assets/spaces/ts-runtime/dist/node_modules/playwright-core/index.mjs";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";

const tag = process.argv[2] ?? "desktop";
const width = +(process.argv[3] ?? 1280);
const height = +(process.argv[4] ?? 800);
const dbPath = process.argv[5] ?? "/tmp/cg36.db";
const port = process.argv[6] ?? 18136;
const out = "/home/hatch/workspace/ts-spaces/2dopunwarudoasure/evidence/main-remake-thirtysixth-slice-2027-01-02-screens";
mkdirSync(out, { recursive: true });
const db = new DatabaseSync(dbPath, { readOnly: true });
const tStart = Date.now();
// floor-4 ground FY4=-5150 (STAGE_Y[4]); early heartbeat
// rows after a map teleport can carry a stale district
// offset, so climbWest waits for a plausible h first
const OFF4 = 1380, FY4 = -5150;
function pos() {
  const r = db.prepare(
    "select x,y from online_players where created_at>? order by last_seen desc limit 1",
  ).get(tStart - 5000);
  if (!r) return null;
  const rawH = Math.round(FY4 - (r.y + 44));
  const normH = Math.round(700 - (r.y + 44));
  return {
    x: Math.round(r.x), y: Math.round(r.y),
    cx: Math.round(r.x - OFF4),
    // heartbeat rows right after a map teleport have been
    // seen district-normalised (y = py - FY4 + 700); use
    // whichever reading lands in floor-4 local range
    h: rawH > -2000 ? rawH : normH,
    h1: normH,
  };
}

const b = await chromium.launch({ executablePath: process.env.CG_CHROME });
const page = await b.newPage({ viewport: { width, height } });
const log = [];
const shot = async (n) => {
  await page.screenshot({ path: `${out}/${tag}-${n}.png` });
  const p = pos();
  console.log(tag, n, JSON.stringify(p));
  log.push({ screen: `${tag}-${n}.png`, pos: p });
};
await page.goto(`http://localhost:${port}/`);
await page.getByRole("button", { name: "塔へ入る" }).click({ timeout: 20000 });
await page.waitForTimeout(1500);
await shot("開始直後");
// old code must not unlock
await page.getByRole("button", { name: "設定", exact: true }).click();
await page.getByLabel("チートコード").fill("1021");
await page.getByRole("button", { name: "開発者モードを解錠する" }).click();
await page.waitForTimeout(800);
const oldUnlocked = await page.getByRole("button",
  { name: "チート：全ての技を習得" }).count();
console.log(tag, "old-code-unlocked-buttons", oldUnlocked);
await shot("旧チートコード拒否");
await page.getByLabel("チートコード").fill("1021021");
await page.getByRole("button", { name: "開発者モードを解錠する" }).click();
await page.getByRole("button", { name: "チート：全ての技を習得" }).click();
await page.getByRole("button", { name: "チート：全ステージ解放・クリア済み" }).click();
await page.waitForTimeout(600);
await page.getByRole("button", { name: /軽量/ }).first().click().catch(() => {});
await page.waitForTimeout(180);
await page.getByRole("button", { name: "設定を閉じる" }).click();
await page.waitForTimeout(600);
await page.mouse.click(width / 2, height / 2);
await shot("チート適用後");
// map -> floor 4 workshop
await page.keyboard.press("m");
await page.waitForTimeout(900);
await page.getByRole("button", { name: /4階の地図を表示/ }).click().catch(async () => {
  await page.getByRole("button", { name: /4F|４階/ }).first().click();
});
await page.waitForTimeout(700);
await shot("地図・4階");
await page.getByRole("button", { name: "4階の工房へ移動する" })
  .click({ force: true });
await page.waitForTimeout(1200);
await page.mouse.click(width / 2, height / 2);
await shot("4階工房");

const held = new Set();
async function setKeys(keys) {
  for (const k of [...held]) if (!keys.includes(k)) {
    await page.keyboard.up(k); held.delete(k);
  }
  for (const k of keys) if (!held.has(k)) {
    await page.keyboard.down(k); held.add(k);
  }
}
async function jumpPulse(hold = 220) {
  await page.keyboard.down("ArrowUp");
  await page.waitForTimeout(hold);
  await page.keyboard.up("ArrowUp");
}
// closed-loop goTo in floor-4 local coords (cx, h)
async function goTo(tx, th, label, timeout = 60000, opts = {}) {
  const t0 = Date.now();
  let lastJump = 0, ok = false;
  while (Date.now() - t0 < timeout) {
    const p = pos();
    if (!p) { await page.waitForTimeout(200); continue; }
    const dx = tx - p.cx;
    if (Math.abs(dx) < (opts.tolX ?? 55) &&
        Math.abs(p.h - th) < (opts.tolH ?? 55)) { ok = true; break; }
    const keys = [];
    if (dx > 70) keys.push("ArrowRight");
    else if (dx < -70) keys.push("ArrowLeft");
    if (opts.dash && Math.abs(dx) > 450) keys.push("Shift");
    await setKeys(keys);
    const needUp = th > p.h + 40;
    if ((needUp || opts.hop) && Date.now() - lastJump > (opts.jumpGap ?? 750)) {
      lastJump = Date.now();
      await jumpPulse();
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

// west gallery -> 640 shelf -> mover cloud -> glide.
// Steering uses short taps with a heartbeat wait between
// them (1s-old feedback overshoots a held key by ~330px),
// and in-place triple jumps between the stacked shelves
// (gallery 285 x24-190, shelf 640 x30-180, mover x60-210).
async function nudge(tx, th, label) {
  for (let i = 0; i < 30; i++) {
    const p = pos(); if (!p) { await page.waitForTimeout(1100); continue; }
    if (Math.abs(p.cx - tx) <= 45 && Math.abs(p.h - th) <= 60) break;
    if (Math.abs(p.h - th) > 120) break;
    const key = p.cx < tx ? "ArrowRight" : "ArrowLeft";
    await page.keyboard.down(key);
    await page.waitForTimeout(120);
    await page.keyboard.up(key);
    await page.waitForTimeout(1100);
  }
  await shot(label);
  console.log(tag, "nudge", label, JSON.stringify(pos()));
}
async function tripleInPlace() {
  await setKeys([]);
  await page.waitForTimeout(400);
  await jumpPulse(200);
  await page.waitForTimeout(180);
  await jumpPulse(200);
  await page.waitForTimeout(180);
  await jumpPulse(200);
  await page.waitForTimeout(1500);
}
async function waitPlausible() {
  for (let i = 0; i < 20; i++) {
    const p = pos();
    if (p && p.h > -120 && p.h < 2100 && p.cx > -400 && p.cx < 2900)
      return p;
    await page.waitForTimeout(1100);
  }
  return pos();
}
async function jumpToward(dir) {
  const key = dir > 0 ? "ArrowRight" : "ArrowLeft";
  await page.keyboard.down(key);
  await page.waitForTimeout(150);
  await jumpPulse(200);
  await page.keyboard.up(key);
  await page.waitForTimeout(180);
  await jumpPulse(200);
  await page.waitForTimeout(180);
  await jumpPulse(200);
  await page.waitForTimeout(1500);
}
async function tapKey(key, ms = 130) {
  await page.keyboard.down(key);
  await page.waitForTimeout(ms);
  await page.keyboard.up(key);
  await page.waitForTimeout(900);
}
async function climbWest() {
  await waitPlausible();
  for (let step = 0; step < 12; step++) {
    const p = pos();
    console.log(tag, "climbWest step", step, JSON.stringify(p));
    if (!p) { await page.waitForTimeout(1100); continue; }
    if (p.h >= 820 && p.cx < 300) break;
    if (p.h < 200) {
      if (Math.abs(p.cx - 100) > 60)
        await tapKey(p.cx < 100 ? "ArrowRight" : "ArrowLeft", 250);
      else await tripleInPlace();
    } else if (p.h < 450) {
      await shot("4階回廊・西");
      if (p.cx < 60) await tapKey("ArrowRight");
      else if (p.cx > 170) await tapKey("ArrowLeft");
      else await tripleInPlace();
    } else if (p.h < 760) {
      await shot("4階登り棚・640");
      if (p.cx > 240) await tapKey("ArrowLeft");
      else if (p.cx < 40) await tapKey("ArrowRight");
      else await tripleInPlace();
    } else await page.waitForTimeout(1100);
  }
  await page.waitForTimeout(1400);
  await shot("4階発射棚");
}
await page.keyboard.press("m");
await page.waitForTimeout(900);
await page.getByRole("button", { name: "4階の工房へ移動する" })
  .click({ force: true }).catch(() => {});
await page.waitForTimeout(1200);
await shot("4階工房・再移動");
await climbWest();

let landed = false;
for (let t = 0; t < 10 && !landed; t++) {
  const p0 = pos();
  if (p0 && p0.cx > 540 && p0.h > 900) { landed = true; break; }
  if (!p0 || p0.h < 780 || p0.cx > 300) {
    // back to the workshop and climb again
    await page.keyboard.press("m");
    await page.waitForTimeout(900);
    await page.getByRole("button", { name: "4階の工房へ移動する" })
      .click({ force: true }).catch(() => {});
    await page.waitForTimeout(1200);
    await climbWest();
  }
  const pl = pos();
  console.log(tag, "glide attempt", t, JSON.stringify(pl));
  if (!pl || pl.h < 780) continue;
  // open-loop glide timed from the auto pilot line:
  // east run, double jump, dive (Up+Down, east released),
  // flare (Up+Right), west brake, land. Dive length
  // varies per attempt.
  await page.keyboard.down("ArrowRight");
  await page.waitForTimeout(300);
  await jumpPulse(200);
  await page.waitForTimeout(180);
  await jumpPulse(200);
  await page.waitForTimeout(300);
  await page.keyboard.up("ArrowRight");
  await page.keyboard.down("ArrowUp");
  await page.keyboard.down("ArrowDown");
  await page.waitForTimeout([900, 1100, 1300, 1000, 1200][t % 5]);
  await page.keyboard.up("ArrowDown");
  await page.keyboard.down("ArrowRight");
  await page.waitForTimeout(1200);
  await page.keyboard.up("ArrowRight");
  await page.keyboard.down("ArrowLeft");
  await page.waitForTimeout(300);
  await page.keyboard.up("ArrowLeft");
  await page.keyboard.up("ArrowUp");
  await page.waitForTimeout(1600);
  await shot("4階滑空・着地棚");
  let p = pos();
  console.log(tag, "after glide", t, JSON.stringify(p));
  // on the 860 lip shelf: triple jump east, wall-kick
  // the fin's west face, glide east onto the landing
  for (let r = 0; r < 6 && p && p.cx > 380 && p.cx < 540 &&
       p.h > 780 && p.h < 920; r++) {
    await page.keyboard.down("ArrowRight");
    await page.waitForTimeout(200);
    await jumpPulse(200);
    await page.waitForTimeout(180);
    await jumpPulse(200);
    await page.waitForTimeout(180);
    await jumpPulse(200);
    await page.waitForTimeout(300);
    await page.keyboard.down("ArrowUp");
    await page.waitForTimeout(1400);
    await page.keyboard.up("ArrowRight");
    await page.keyboard.down("ArrowLeft");
    await page.waitForTimeout(300);
    await page.keyboard.up("ArrowLeft");
    await page.keyboard.up("ArrowUp");
    await page.waitForTimeout(1200);
    p = pos();
    console.log(tag, "lip jump", r, JSON.stringify(p));
    await shot("4階滑空・着地棚");
  }
  if (p && p.cx > 520 && p.h > 900) landed = true;
  if (!landed && t >= 1) {
    // fallback: walk east on the hall ground to cx680,
    // rope up to the landing shelf underside, reel and
    // detach east onto the roof (held keys only)
    await page.keyboard.press("m");
    await page.waitForTimeout(900);
    await page.getByRole("button", { name: "4階の工房へ移動する" })
      .click({ force: true }).catch(() => {});
    await page.waitForTimeout(1200);
    for (let i = 0; i < 24; i++) {
      const q = pos(); if (!q) { await page.waitForTimeout(900); continue; }
      if (q.cx >= 560) break;
      await tapKey("ArrowRight", 150);
    }
    await shot("4階囲いの中・東");
    for (let r = 0; r < 10 && !landed; r++) {
      await page.keyboard.down("ArrowUp");
      await page.waitForTimeout(120);
      await page.keyboard.press("q");
      await page.waitForTimeout(1800);
      await page.keyboard.up("ArrowUp");
      await page.waitForTimeout(200);
      await page.keyboard.down("ArrowRight");
      await jumpPulse(200);
      await page.waitForTimeout(700);
      await page.keyboard.up("ArrowRight");
      await page.waitForTimeout(1100);
      p = pos();
      console.log(tag, "roof rope", r, JSON.stringify(p));
      await shot("4階滑空・着地棚");
      if (p && p.cx > 520 && p.h > 900) landed = true;
      if (p && p.h < 200 && p.cx < 560) {
        for (let i = 0; i < 12; i++) {
          const q = pos(); if (!q || q.cx >= 560) break;
          await tapKey("ArrowRight", 150);
        }
      }
    }
  }
}
console.log(tag, "glide landed", landed, JSON.stringify(pos()));
if (landed) {
  await nudge(700, 980, "4階着地棚・東");
  await tripleInPlace();
  await shot("4階囲いの屋根");
  console.log(tag, "roof", JSON.stringify(pos()));
  await nudge(835, 1062, "4階屋根・東");
  await tripleInPlace();
  await shot("4階屋根の上の棚");
  console.log(tag, "roof shelf", JSON.stringify(pos()));
}
console.log(tag, "FINAL", JSON.stringify(pos()), "landed", landed,
  "oldUnlocked", oldUnlocked);
console.log(JSON.stringify(log));
await b.close();
