// Slice 37 real-input walk: floor-4 glide segment, glide
// itself (no rope) from launch shelf to landing shelf and
// roof shelf, held keys only against the local public
// server build (temporary DB). Position feedback from the
// presence heartbeat; the glide flight is a timed key
// schedule whose start is gated on the mover-cloud height
// band so attempts are repeatable. Cheat entry only for
// techniques + stage unlock. Old code 1021 must not unlock.
import { chromium } from "/opt/muse/assets/spaces/ts-runtime/dist/node_modules/playwright-core/index.mjs";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync, writeFileSync } from "node:fs";

const tag = process.argv[2] ?? "desktop";
const width = +(process.argv[3] ?? 1280);
const height = +(process.argv[4] ?? 800);
const dbPath = process.argv[5] ?? "/tmp/cg37.db";
const port = process.argv[6] ?? 18137;
const mode = process.argv[7] ?? "glide"; // glide | off | nogauge
const out = "/home/hatch/workspace/ts-spaces/2dopunwarudoasure/evidence/main-remake-thirtyseventh-slice-2027-01-02-screens";
mkdirSync(out, { recursive: true });
const db = new DatabaseSync(dbPath, { readOnly: true });
const tStart = Date.now();
const OFF4 = 1380, FY4 = -5150;
function pos() {
  const r = db.prepare(
    "select x,y,pose,last_seen from online_players where created_at>? order by last_seen desc limit 1",
  ).get(tStart - 5000);
  if (!r) return null;
  const rawH = Math.round(FY4 - (r.y + 44));
  const normH = Math.round(700 - (r.y + 44));
  return {
    x: Math.round(r.x), y: Math.round(r.y),
    cx: Math.round(r.x - OFF4),
    h: rawH > -2000 ? rawH : normH,
    pose: r.pose, seen: r.last_seen,
  };
}

const b = await chromium.launch({ executablePath: process.env.CG_CHROME });
const page = await b.newPage({ viewport: { width, height } });
const screens = [];
const shot = async (n) => {
  await page.screenshot({ path: `${out}/${tag}-${n}.png` });
  const p = pos();
  console.log(tag, n, JSON.stringify(p));
  screens.push({ screen: `${tag}-${n}.png`, pos: p });
};
await page.goto(`http://localhost:${port}/`);
await page.getByRole("button", { name: "塔へ入る" }).click({ timeout: 20000 });
await page.waitForTimeout(1500);
await shot("開始直後");
const startPos = pos();
await page.waitForTimeout(5000);
const after5 = pos();
console.log(tag, "alive5s", JSON.stringify({ startPos, after5 }));
await shot("開始5秒後");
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
if (mode !== "noglide")
  await page.getByRole("button", { name: "チート：全ての技を習得" }).click();
else {
  // techniques except glide: use all-techniques then toggle
  // glide OFF in settings (glideAuto switch) for off mode;
  // noglide mode handled by caller via separate save state
  await page.getByRole("button", { name: "チート：全ての技を習得" }).click();
}
await page.getByRole("button", { name: "チート：全ステージ解放・クリア済み" }).click();
await page.waitForTimeout(600);
await page.getByRole("button", { name: /軽量/ }).first().click().catch(() => {});
await page.waitForTimeout(180);
await page.getByRole("button", { name: "設定を閉じる" }).click();
await page.waitForTimeout(600);
if (mode === "off") {
  // V key toggles glide auto-open OFF (glideAuto)
  await page.keyboard.press("v");
  await page.waitForTimeout(500);
  await shot("滑空OFF設定");
}
await shot("チート適用後");

async function jumpPulse(hold = 200) {
  await page.keyboard.down("ArrowUp");
  await page.waitForTimeout(hold);
  await page.keyboard.up("ArrowUp");
}
async function tapKey(key, ms = 130) {
  await page.keyboard.down(key);
  await page.waitForTimeout(ms);
  await page.keyboard.up(key);
  await page.waitForTimeout(900);
}
async function tripleInPlace() {
  await page.waitForTimeout(400);
  const hold = +(process.env.CG37_HOLD ?? 320);
  const gap = +(process.env.CG37_GAP ?? 60);
  await jumpPulse(hold);
  await page.waitForTimeout(gap);
  await jumpPulse(hold);
  await page.waitForTimeout(gap);
  await jumpPulse(hold);
  await page.waitForTimeout(1600);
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
async function toWorkshop() {
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press("m");
    await page.waitForTimeout(900);
    const btn4 = page.getByRole("button", { name: /4階の地図を表示/ });
    if (await btn4.count()) await btn4.first().click().catch(() => {});
    await page.waitForTimeout(500);
    await page.getByRole("button", { name: "4階の工房へ移動する" })
      .click({ force: true }).catch(() => {});
    await page.waitForTimeout(1400);
        const p = pos();
    if (p && p.y < -4000) return;
    console.log(tag, "toWorkshop retry", i, JSON.stringify(p));
    await page.waitForTimeout(600);
  }
}
async function focusGame() {
  await page.evaluate(() => document.activeElement?.blur());
  await page.waitForTimeout(250);
}
async function climbWest() {
  await focusGame();
  await waitPlausible();
  for (let step = 0; step < 30; step++) {
    const p = pos();
    console.log(tag, "climbWest", step, JSON.stringify(p));
    if (!p) { await page.waitForTimeout(1100); continue; }
    if (p.h >= 820 && p.cx < 300) break;
    if (p.h < 200) {
      if (Math.abs(p.cx - 85) > 12)
        await tapKey(p.cx < 85 ? "ArrowRight" : "ArrowLeft", 120);
      else await tripleInPlace();
    } else if (p.h < 450) {
      if (Math.abs(p.cx - 85) > 12)
        await tapKey(p.cx < 85 ? "ArrowRight" : "ArrowLeft", 90);
      else await tripleInPlace();
    } else if (p.h < 760) {
      if (Math.abs(p.cx - 85) > 25)
        await tapKey(p.cx < 85 ? "ArrowRight" : "ArrowLeft", 90);
      else await tripleInPlace();
    } else await page.waitForTimeout(1100);
  }
  await page.waitForTimeout(800);
}

// timed key schedule executor; records heartbeat trajectory
async function runSchedule(events, label) {
  const traj = [];
  let lastSeen = 0;
  const t0 = Date.now();
  const poll = setInterval(() => {
    const p = pos();
    if (p && p.seen !== lastSeen) {
      lastSeen = p.seen;
      traj.push({ t: Math.round((Date.now() - t0) / 100) / 10, cx: p.cx, h: p.h, pose: p.pose });
    }
  }, 90);
  const sorted = [...events].sort((a, b2) => a.t - b2.t);
  for (const e of sorted) {
    const wait = t0 + e.t - Date.now();
    if (wait > 0) await page.waitForTimeout(wait);
    if (e.down) await page.keyboard.down(e.key);
    else await page.keyboard.up(e.key);
  }
  await page.waitForTimeout(2600);
  clearInterval(poll);
  const end = pos();
  console.log(tag, label, "end", JSON.stringify(end), "traj", JSON.stringify(traj));
  return { end, traj };
}

// schedule built from the closed-loop pilot line, with
// parameters the caller can sweep between attempts
function glideEvents(p) {
  // smoothed closed-loop line (sim probe9): run east off
  // the mover, air jumps, dive to the step, jump east to
  // the fin face, dive along it, flare + Shift dash onto
  // the landing shelf. flare/dashAt/brakeAt sweepable.
  const ev = [];
  const D = (t, key) => ev.push({ t, key, down: true });
  const U = (t, key) => ev.push({ t, key, down: false });
  const s = p.shift ?? 0;
  D(0, "ArrowRight");
  D(467 + s, "ArrowUp"); U(567 + s, "ArrowUp");
  D(620 + s, "ArrowUp"); U(700 + s, "ArrowUp");
  D(717 + s, "ArrowUp"); D(733 + s, process.env.CG37_DOWN_KEY ?? "s"); U(733 + s, "ArrowRight");
  D(1100 + s, "ArrowRight");
  U(1250 + s, "ArrowUp"); U(1250 + s, process.env.CG37_DOWN_KEY ?? "s");
  D(1367 + s, "ArrowUp"); U(1467 + s, "ArrowUp");
  D(1520 + s, "ArrowUp"); U(1600 + s, "ArrowUp");
  D(1650 + s, "ArrowUp"); U(1700 + s, "ArrowUp");
  D(1717 + s, "ArrowUp"); D(1733 + s, process.env.CG37_DOWN_KEY ?? "s");
  U(p.flare + s, process.env.CG37_DOWN_KEY ?? "s");
  if (p.dashAt) { D(p.dashAt + s, "Shift"); U(p.dashAt + 150 + s, "Shift"); }
  if (p.dash2At) { D(p.dash2At + s, "Shift"); U(p.dash2At + 150 + s, "Shift"); }
  U((p.brakeAt ?? 2267) + s, "ArrowRight");
  if (p.leftAt) { D(p.leftAt + s, "ArrowLeft"); U(p.leftAt + 700 + s, "ArrowLeft"); }
  U(3400 + s, "ArrowUp");
  return ev;
}

await toWorkshop();
await shot("4階工房");
await toWorkshop();
await climbWest();
await shot("4階発射棚");

const attempts = JSON.parse(process.env.CG37_ATTEMPTS ?? "[]");
const results = [];
let landed = null;
for (let i = 0; i < attempts.length; i++) {
  const par = attempts[i];
  // wait for mover top band
  let start = null;
  for (let w = 0; w < 90; w++) {
    const p = pos();
    if (p && p.h >= (par.startH ?? 1030) && p.cx < 260 && p.cx > -50) { start = p; break; }
    if (p && (p.h < 450 || p.cx > 400)) break;
    await page.waitForTimeout(350);
  }
  if (!start) {
    console.log(tag, "attempt", i, "no-start-band", JSON.stringify(pos()));
    await toWorkshop(); await climbWest();
    continue;
  }
  console.log(tag, "attempt", i, "start", JSON.stringify(start), "par", JSON.stringify(par));
  const { end, traj } = await runSchedule(glideEvents(par), `attempt${i}`);
  const ok = end && end.cx >= 500 && end.cx <= 760 && end.h >= 940 && end.h <= 1030;
  await shot(`滑空試行${i}${ok ? "・着地" : ""}`);
  let roof = null;
  if (ok) {
    landed = end;
    // landing shelf -> roof shelf (h1240): hold east
    // through a triple jump so the fox drifts over the
    // roof shelf instead of landing back on the landing
    for (let r = 0; r < 10; r++) {
      const p = pos();
      console.log(tag, "roof step", r, JSON.stringify(p));
      if (p && p.h >= 1200 && p.cx > 690 && p.cx < 980) { roof = p; break; }
      if (p && p.cx < 680) await tapKey("ArrowRight", 150);
      else if (p && p.cx > 900) await tapKey("ArrowLeft", 150);
      else await tripleInPlace();
    }
    if (!roof) {
      const p = pos();
      if (p && p.h >= 1200 && p.cx > 690 && p.cx < 980) roof = p;
    }
    await shot(`滑空試行${i}・屋根の上の棚`);
    console.log(tag, "roofShelf", i, JSON.stringify(roof ?? pos()));
  }
  results.push({ i, par, start, end, traj, ok: !!ok, roof });
  if (ok && process.env.CG37_STOP_ON_LAND === "1") break;
  if (i + 1 < attempts.length) { await toWorkshop(); await climbWest(); }
}
console.log(tag, "landed", JSON.stringify(landed));
writeFileSync(`${out}/${tag}-walk37.json`, JSON.stringify({
  tag, width, height, mode, oldUnlocked, screens, results, landed,
}, null, 1));
await b.close();
