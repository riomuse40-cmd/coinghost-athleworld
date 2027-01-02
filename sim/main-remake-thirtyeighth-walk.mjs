// Slice 34 real-input walk: Playwright keyboard hold against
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
const dbPath = process.argv[5] ?? "/tmp/cg38.db";
const out = "/home/hatch/workspace/ts-spaces/2dopunwarudoasure/evidence/main-remake-thirtyeighth-slice-2027-01-02-screens";
mkdirSync(out, { recursive: true });
const db = new DatabaseSync(dbPath, { readOnly: true });
const tStart = Date.now();
function pos() {
  const r = db.prepare(
    "select x,y,pose,last_seen from online_players where created_at>? order by last_seen desc limit 1",
  ).get(tStart - 5000);
  return r ? { x: Math.round(r.x), h: Math.round(700 - (r.y + 44)), pose: r.pose, seen: r.last_seen } : null;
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
const startPos = pos();
await page.waitForTimeout(5000);
console.log(tag, "alive5s", JSON.stringify({ startPos, after5: pos() }));
await shot("開始5秒後");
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
async function closePanels() {
  // block panels live inside the pause sheet: one Escape
  // closes the sheet. Only press it when a panel is up
  // (転生する / 閉じる visible), never blindly.
  await page.evaluate(() => {
    document.querySelector('[aria-label="まとめ買いをやめる"]')?.click();
  }).catch(() => {});
  const panelUp = await page.evaluate(() => {
    const t = document.body.innerText;
    return t.includes("転生する") || t.includes("閉じる");
  }).catch(() => false);
  if (panelUp) {
    await page.keyboard.press("Escape");
    await page.waitForTimeout(450);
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
      const panelOpen = true; // head-butt panels freeze the fox
      if (panelOpen) {
        await setKeys([]);
        await closePanels();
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
  console.log(tag, "runFlat", label, ok ? "OK" : "FAIL", JSON.stringify(pos()));
  return ok;
}
const mode = process.argv[7] ?? "glide";
// glide OFF while travelling (auto-open floats the fox
// into wedges); turned back ON for the dash-glide attempts
await page.keyboard.press("v");
await page.waitForTimeout(500);
if (mode === "off") await shot("滑空OFF設定");
const GROUND = process.env.CG38_GROUND === "1";
if (!GROUND) {
// lap athletic boundary: ground west of seal -> inside course
await goTo(1980, 0, "周回アスレ境界・西", 30000, { hop: true, jumpGap: 900, tolX: 90, tolH: 160 });
await runFlat(2320, "周回アスレ境界・中", 1, 30000);
// back west out of the course, gallery -> rope -> seal roof
await runFlat(1980, "周回アスレ境界・西へ戻る", -1, 30000);
await closePanels();
async function tripleToward(dirKey, driftMs = 700) {
  await closePanels();
  const traj = [];
  let lastSeen = 0;
  const poll = setInterval(() => {
    const pp = pos();
    if (pp && pp.seen !== lastSeen) { lastSeen = pp.seen; traj.push([pp.x, pp.h, pp.pose]); }
  }, 90);
  for (let i = 0; i < 3; i++) {
    if (i === 2 && dirKey) await page.keyboard.down(dirKey);
    await page.keyboard.down("ArrowUp");
    await page.waitForTimeout(320);
    await page.keyboard.up("ArrowUp");
    await page.waitForTimeout(120);
  }
  await page.waitForTimeout(driftMs);
  if (dirKey) {
    await page.keyboard.up(dirKey);
    const brake = dirKey === "ArrowRight" ? "ArrowLeft" : "ArrowRight";
    await page.keyboard.down(brake);
    await page.waitForTimeout(320);
    await page.keyboard.up(brake);
  }
  await page.waitForTimeout(900);
  clearInterval(poll);
  console.log(tag, "tripleTraj", JSON.stringify(traj));
}
for (let round = 0; round < 24; round++) {
  const p = pos();
  if (p && p.x > 3150) break;
  console.log(tag, "climb round", round, JSON.stringify(p));
  if (!p || p.h < 600) {
    await closePanels();
    await runFlat(1600, "回廊・登り棚の下・地面", -1, 20000);
    await closePanels();
    // double jump east onto the gallery, then triple east
    await page.keyboard.down("ArrowRight");
    await jumpPulse();
    await page.waitForTimeout(430);
    await jumpPulse();
    await page.waitForTimeout(900);
    await page.keyboard.up("ArrowRight");
    await shot("回廊・登り棚の下");
    await closePanels();
    await runFlat(1480, "回廊・登り棚の下・寄せ", 1, 15000);
    await closePanels();
    await tripleToward("ArrowRight", 120);
    await shot("登り棚・720");
  } else if (p.h < 800) {
    await tripleToward("ArrowLeft", 700);
    await shot("登り棚・845");
  } else if (p.h < 920) {
    await tripleToward("ArrowRight", 700);
    await shot("登り棚・945");
  } else if (p.h < 1010) {
    await tripleToward("ArrowLeft", 700);
    await shot("登り棚・1035");
  } else {
    await page.keyboard.press("v"); // glide ON for roof crossing
    await page.waitForTimeout(400);
    await page.keyboard.down("ArrowRight");
    await jumpPulse();
    await page.waitForTimeout(430);
    await jumpPulse();
    await page.waitForTimeout(430);
    await page.keyboard.down("ArrowUp");
    await page.waitForTimeout(1400);
    await page.keyboard.up("ArrowUp");
    await page.keyboard.up("ArrowRight");
    await page.waitForTimeout(900);
    await shot("結界の屋根");
    await goTo(3200, 1062, "結界の屋根・東端", 35000,
      { triple: true, hop: true, jumpGap: 700, tolX: 120, tolH: 130 });
    await goTo(3400, 0, "屋根から東の部屋", 30000,
      { triple: true, hop: true, jumpGap: 700, dash: true });
    await page.keyboard.press("v"); // glide OFF again for travel
    await page.waitForTimeout(400);
  }
}
await goTo(3750, 0, "探索入口・一本道", 45000, { hop: true });
await page.keyboard.press("m");
await page.waitForTimeout(900);
await shot("地図・探索全体");
await page.keyboard.press("m");
await page.waitForTimeout(600);
// ground road east: technique gate wall (S+3600=6960, h300)
await goTo(6600, 0, "探索一本道・技の壁の西", 90000,
  { dash: true, hop: true, double: true, jumpGap: 650 });
await goTo(7300, 0, "探索一本道・技の壁の東", 60000,
  { triple: true, hop: true, jumpGap: 700 });
// branch 1 climb (shelves 8960/9370/9780, h240/480/720)
await goTo(8800, 0, "分岐1・入口", 60000, { dash: true, hop: true, jumpGap: 700 });
for (let bi = 0; bi < 12; bi++) {
  const p = pos();
  console.log(tag, "branch climb", bi, JSON.stringify(p), chests().join(","));
  if (chests().includes("explore-road1-1")) break;
  if (!p || p.h < 200) {
    await runFlat(8850, "分岐1・棚の下", -1, 15000);
    await tripleToward("ArrowRight", 500);
    await shot("分岐1・棚1");
  } else if (p.h < 440) {
    await tripleToward("ArrowRight", 500);
    await shot("分岐1・棚2");
  } else if (p.h < 680) {
    await tripleToward("ArrowRight", 500);
    await shot("分岐1・宝箱");
  } else {
    await page.waitForTimeout(1500);
    await shot("分岐1・宝箱");
  }
}
// drop to the ground road and walk back west to the entrance
await goTo(10600, 0, "分岐1から地面へ", 45000, { hop: true, jumpGap: 800 });
}

// dash-glide attempts on the open ground road east of branch 1
async function dashGlideAttempt(i) {
  await closePanels();
  await goTo(GROUND ? 1350 : 10560, 0, `ダッシュ滑空${i}・開始位置`, 60000,
    GROUND ? { tolX: 160, tolH: 220 } : { dash: true, hop: true, jumpGap: 800 });
  await closePanels();
  const traj = [];
  let lastSeen = 0;
  const t0 = Date.now();
  const poll = setInterval(() => {
    const p = pos();
    if (p && p.seen !== lastSeen) {
      lastSeen = p.seen;
      traj.push({ t: Math.round((Date.now() - t0) / 100) / 10,
        x: p.x, h: p.h, pose: p.pose });
    }
  }, 90);
  const ev = [];
  const D = (t, key) => ev.push({ t, key, down: true });
  const U = (t, key) => ev.push({ t, key, down: false });
  D(0, "ArrowRight");
  D(150, "ArrowUp"); U(470, "ArrowUp");
  D(590, "ArrowUp"); U(910, "ArrowUp");
  D(1030, "ArrowUp"); U(1350, "ArrowUp");
  D(1450, "Shift"); U(1600, "Shift");
  D(1600, "ArrowUp"); // fresh press during dash opens glide
  U(3800, "ArrowUp"); U(3800, "ArrowRight");
  for (const e of ev.sort((a, b) => a.t - b.t)) {
    const wait = t0 + e.t - Date.now();
    if (wait > 0) await page.waitForTimeout(wait);
    if (e.down) await page.keyboard.down(e.key);
    else await page.keyboard.up(e.key);
  }
  await page.waitForTimeout(1500);
  clearInterval(poll);
  const press = traj.reduce((best, p) =>
    Math.abs(p.t - 1.6) < Math.abs((best?.t ?? 99) - 1.6) ? p : best, null);
  const after = traj.filter((p) => p.t >= 1.55);
  const peak = after.reduce((m, p) => Math.max(m, p.h), -1e9);
  const glidePts = traj.filter((p) => p.pose === "glide");
  const result = { i, press, peak,
    diff: press ? peak - press.h : null,
    glideStart: glidePts[0] ?? null, traj };
  console.log(tag, "dashGlide", JSON.stringify(result));
  await shot(`ダッシュ滑空${i}・着地後`);
  return result;
}
if (mode !== "off") {
  await page.keyboard.press("v");
  await page.waitForTimeout(500);
  await shot("滑空ON設定");
}
const attempts = [];
attempts.push(await dashGlideAttempt(0));
attempts.push(await dashGlideAttempt(1));
// walk back west to the entrance on the ground road
if (!GROUND) {
  await goTo(7300, 0, "帰り道・技の壁の東", 90000,
    { dash: true, hop: true, jumpGap: 800, tolX: 160, tolH: 220 });
  await goTo(3900, 0, "歩いて帰還・東の部屋", 90000,
    { dash: true, triple: true, hop: true, jumpGap: 800, tolX: 160, tolH: 220 });
}
console.log(tag, "FINAL", JSON.stringify(pos()),
  "chests", chests().join(","), "oldUnlocked", oldUnlocked);
console.log(JSON.stringify({ tag, width, height, mode, oldUnlocked,
  attempts, log }));
await b.close();
