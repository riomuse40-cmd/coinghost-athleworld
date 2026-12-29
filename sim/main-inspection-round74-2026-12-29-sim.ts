// 検査74巡目（カート連打・同時入力）
//   bun sim/main-inspection-round74-2026-12-29-sim.ts
const R: any = await import("../client/src/race.ts");
const G: any = await import("../client/src/game.ts");
const fs = await import("node:fs");
let pass = 0, fail = 0;
const check = (name: string, ok: boolean, detail = "") => {
  if (ok) { pass++; console.log(`PASS ${name} ${detail}`); }
  else { fail++; console.log(`FAIL ${name} ${detail}`); }
};
const idle = { left: false, right: false, drift: false, brake: false, trick: false };
const lookOf = (skinId: string, name?: string): any => {
  const sk = G.skinById(skinId);
  const st = G.raceStatsOf(sk);
  return {
    id: sk.id, name: name ?? sk.name, ear: sk.ear, body: sk.body,
    dark: sk.dark, cream: sk.cream, accent: sk.accent,
    outline: sk.outline, cheek: sk.cheek, kart: "#ef5350",
    kartDark: "#b71c1c", kartStyle: "standard",
    topSpeed: st.topSpeed, accel: st.accel, handling: st.handling,
    weight: st.weight, size: st.size, dirt: st.dirt, glide: st.glide,
    tireStripe: "#fff", tireHub: "#fff", tireWidth: 1, tireTread: 1,
    kiteColor: "#f00", kiteColor2: "#fff", kiteShape: "wing",
  };
};
const looks = () => [lookOf("akagitsune", "じぶん"),
  ...G.SKINS.filter((s: any) => s.id !== "akagitsune").slice(0, 7)
    .map((s: any) => lookOf(s.id))];
const step = (s: any, input: any, sec: number) => {
  for (let i = 0; i < Math.round(sec * 60); i++) R.stepRace(s, input, 1 / 60);
};

// 同じ操作の複数源: 一方を離しても押しっぱなしが残る
{
  const src = new R.KartInputSources();
  src.press("key:arrowleft", "left");
  src.press("key:a", "left");
  src.release("key:a");
  check("←+A同時押し Aを離しても左が残る", src.snapshot().left === true);
  src.release("key:arrowleft");
  check("両方離すと左が切れる", src.snapshot().left === false);
  src.press("key:arrowup", "trick");
  src.press("key: ", "trick");
  src.release("key: ");
  check("↑+Space同時押し Spaceを離してもトリックが残る",
    src.snapshot().trick === true);
  src.press("touch:drift:1", "drift");
  src.press("key:shift", "drift");
  src.release("touch:drift:1");
  check("タッチドリフト+Shift 指を離してもドリフトが残る",
    src.snapshot().drift === true);
  src.press("touch:drift:2", "drift");
  src.release("key:shift");
  check("同じボタンの2本指 一方を離しても残る",
    src.snapshot().drift === true);
  src.clear();
  check("clearで全源が消える",
    Object.values(src.snapshot()).every((v) => v === false));
  // 壊した入力: 知らない源の離し・clear後の離し・同じ源の押し直し
  src.release("key:unknown");
  src.press("key:a", "left");
  src.press("key:a", "right");
  check("壊した入力でも落ちず最後の操作だけ残る",
    src.snapshot().right === true && src.snapshot().left === false);
}

// カウントダウン: ↑+Spaceで回転しSpaceだけ離しても
// スタートダッシュが消えない（修正前は回転が切れた）
{
  const s = R.createRace(looks(), 11, { trackId: "stardust" });
  const src = new R.KartInputSources();
  step(s, idle, 1.2); // countT 3.45 -> 2.25（「2」の窓）
  src.press("key:arrowup", "trick");
  src.press("key: ", "trick");
  step(s, src.snapshot(), 0.5);
  src.release("key: ");
  step(s, src.snapshot(), 2.0);
  check("回転中に一方を離してもスタートダッシュ成立",
    s.phase === "racing" && s.player.startDashTier === 2,
    `phase=${s.phase} tier=${s.player.startDashTier}`);
}

// ドリフトShift連打ではブーストが溜まらない
{
  const s = R.createRace(looks(), 12, { trackId: "stardust" });
  step(s, idle, 3.6);
  s.player.speed = R.MAX_SPEED * 0.9;
  for (let i = 0; i < 40; i++) {
    step(s, { ...idle, right: true, drift: true }, 0.05);
    step(s, { ...idle, right: true }, 0.05);
  }
  check("Shift連打40回でブーストなし・充電リセット",
    s.player.boostT === 0 && s.player.charge === 0 && !s.player.drifting,
    `boostT=${s.player.boostT} charge=${s.player.charge}`);
  // 押しっぱなしなら約0.95秒で青ブーストが1回だけ出る
  step(s, { ...idle, right: true, drift: true }, 1.2);
  const charge = s.player.charge;
  step(s, { ...idle, right: true }, 1 / 60);
  check("ドリフト押しっぱなし解放でブースト1回",
    charge > 0.3 && s.player.boostT > 0 && s.player.charge === 0,
    `charge=${charge.toFixed(2)} boostT=${s.player.boostT.toFixed(2)}`);
}

// 左右同時押しは相殺、ブレーキ+ドリフト同時押しで暴走しない
{
  const s = R.createRace(looks(), 13, { trackId: "stardust" });
  step(s, idle, 3.6);
  s.player.speed = R.MAX_SPEED * 0.9;
  const x0 = s.player.x;
  step(s, { ...idle, left: true, right: true }, 1.0);
  check("左右同時押しで横移動が暴走しない",
    Math.abs(s.player.x - x0) < 0.6 && Number.isFinite(s.player.x),
    `dx=${(s.player.x - x0).toFixed(3)}`);
  const v0 = s.player.speed;
  step(s, { ...idle, right: true, drift: true, brake: true }, 1.5);
  check("ブレーキ+ドリフト+右同時押しで減速し固まらない",
    s.player.speed < v0 && Number.isFinite(s.player.dist),
    `v=${Math.round(v0)}->${Math.round(s.player.speed)}`);
}

// やり直し連打: 何回でも新しいレース1つだけ、記録は進まない
{
  let s = R.createRace(looks(), 14, { trackId: "stardust" });
  step(s, idle, 5);
  for (let i = 0; i < 20; i++) s = R.restartRace(s);
  check("やり直し連打20回でもカウントダウン先頭の1レース",
    s.phase === "countdown" && s.time === 0 && s.player.dist === 0,
    `phase=${s.phase} countT=${s.countT}`);
}

// ポーズ開閉連打: 時間が進まず、解除後に二重に進まない
{
  const s = R.createRace(looks(), 15, { trackId: "stardust" });
  step(s, idle, 4.5);
  const t0 = s.time;
  for (let i = 0; i < 30; i++) {
    R.setRacePaused(s, true);
    R.stepRace(s, { ...idle, drift: true, right: true }, 1 / 60);
    R.setRacePaused(s, false);
  }
  check("ポーズ開閉連打30回で走行時間が進まない", s.time === t0,
    `time=${s.time.toFixed(3)}`);
}

// 配線: Escリピート無効・開始で入力消去・指ごとの源
{
  const ui = fs.readFileSync(
    new URL("../client/src/race-ui.tsx", import.meta.url), "utf8");
  check("Esc自動リピートでポーズ開閉しない配線",
    ui.includes("if (e.repeat) return;"));
  check("キー自動リピートを源に加えない配線",
    ui.includes("!e.repeat && !pausedRef.current"));
  check("開始時に押しっぱなし入力を消す配線",
    ui.includes("clearInput();\n    startingRef.current = false;"));
  check("タッチは指ごとの源で保持する配線",
    ui.includes("touch:${key}:${e.pointerId}"));
  check("ドリフトボタンも同じ源統合を使う配線",
    ui.includes('{...bind("drift")}'));
  check("フォーカス喪失で全源を消す配線",
    ui.includes("const onBlur = () => clearInput();"));
}

console.log(`\n${pass} pass / ${fail} fail`);
if (fail > 0) process.exit(1);
