// カート最高画質の走行画面とドリフト火花の条件
// (packet kart-4k-sparks-screen-2026-12-24, SPEC-2026-12-24.2):
// 設定で最高（4K）を選び再読込後も保持、最高（4K）で
// レースへ入り走行画面が表示される、ドリフト火花が
// 青→橙→紫で大きく多くなる、パフォーマンスでも火花だけ
// 出る、軽量側が軽いまま。実画面で見つけた不具合:
// 390x844で最高（4K）の描画先が1958x4237となり、
// 一辺4096までの描画先しか作れない端末では走行画面が
// 作れず、ソフトウェア描画の端末では画面が固まって
// 戻れなかった。強い端末では3840x2160相当固定のまま、
// 描画先の上限とソフトウェア描画だけを守る。
// ドリフト数値・ガレージ価格性能・経済・セーブキーは不変。
//
//   bun sim/kart-4k-sparks-screen-2026-12-24-sim.ts
import { readFileSync } from "node:fs";
import { G, check, finish, makeGame } from "./main-slice-harness.ts";

function hudOf(g: any) {
  let hud: any = null;
  g.cb = { ...g.cb, onHud: (h: any) => { hud = h; } };
  g.lastHudAt = 0; g.lastHudKey = "";
  g.emitHud();
  return hud;
}

const R: any = await import("../client/src/race.ts");
const raceSrc = readFileSync("client/src/race.ts", "utf8");
const race3dSrc = readFileSync("client/src/race3d.ts", "utf8");
const raceUiSrc = readFileSync("client/src/race-ui.tsx", "utf8");
const appSrc = readFileSync("client/src/App.tsx", "utf8");
const plan = R.kartRenderPlan;

// ---------- 最高（4K）の描画計画 ----------
{
  const desk = plan("max4k", "normal", 1920, 1080, 1, false);
  check("通常幅の最高は3840x2160相当で固定",
    Math.abs(desk.width * desk.height - 3840 * 2160) <
      3840 * 2160 * 0.03 &&
    desk.adaptive === false && desk.quality === "pretty",
    `${desk.width}x${desk.height}`);
  const native = plan("max4k", "normal", 3840, 2160, 1, false);
  check("4Kの窓では等倍以上で落とさない",
    native.width >= 3840 && native.height >= 2160,
    `${native.width}x${native.height}`);
  // 一辺4096までの端末: 縦長390幅でも描画先を作れる形
  const phone = plan("max4k", "normal", 390, 844, 1, false,
    { maxDim: 4096 });
  check("390幅の最高は描画先の一辺上限を越えない",
    phone.width <= 4096 && phone.height <= 4096 &&
    phone.adaptive === false,
    `${phone.width}x${phone.height}`);
  check("390幅の最高も画素数は4K相当に近い",
    phone.width * phone.height > 3840 * 2160 * 0.85,
    `${phone.width}x${phone.height}=${phone.width * phone.height}`);
  // 2026-12-26後続是正: 最高（4K）は明示ソフトウェア
  // 描画でも名前不明でも計画解像度を落とさない（固まる
  // 端末向けの救済は軽量側設定の役割）。高画質だけは
  // ソフトウェア描画の守りを残す。
  const soft = plan("max4k", "normal", 390, 844, 1, false,
    { maxDim: 4096, software: true });
  check("最高はソフトウェア描画でも計画解像度を落とさない",
    soft.width * soft.height > 3840 * 2160 * 0.85 &&
    soft.quality === "pretty" && soft.adaptive === false,
    `${soft.width}x${soft.height} ${soft.quality}`);
  const softDesk = plan("max4k", "normal", 3840, 2160, 1, false,
    { maxDim: 8192, software: true });
  check("最高はソフトウェア描画の大きな窓でも落とさない",
    softDesk.width >= 3840 && softDesk.height >= 2160,
    `${softDesk.width}x${softDesk.height}`);
  const highSoft = plan("high", "normal", 1920, 1080, 1, false,
    { maxDim: 8192, software: true });
  check("高画質のソフトウェア描画の守りは残る",
    highSoft.width * highSoft.height <= 960 * 540,
    `${highSoft.width}x${highSoft.height}`);
  const high = plan("high", "normal", 1920, 1080, 1, false);
  check("高画質は2560x1440相当で固定のまま",
    Math.abs(high.width * high.height - 2560 * 1440) <
      2560 * 1440 * 0.03 && high.adaptive === false,
    `${high.width}x${high.height}`);
  // 2026-12-26判定で最高（4K）の開始抑制・段階下げは
  // 廃止（一定時間でモザイク状に粗くなるため）。最高は
  // 開始直後から計画どおりで落とさず、高画質だけ守りを残す
  check("最高は開始直後から計画どおりで落とさない",
    raceUiSrc.includes("kartScaleStep(") &&
    raceUiSrc.includes("kartInitialScale(") &&
    R.kartInitialScale("max4k", desk, 1920, 1080) === desk.scale,
    "");
  check("高画質の守り（開始抑制・上昇・段階下げ）は残る",
    raceSrc.includes("emergencyFactor") &&
    raceSrc.includes("1920 * 1080"), "");
  check("走行画面が描画先の上限とソフトウェア描画を計画へ渡す",
    raceUiSrc.includes("maxDim") && raceUiSrc.includes("software") &&
    race3dSrc.includes("MAX_RENDERBUFFER_SIZE") &&
    race3dSrc.includes("rendererNameIsSoftware") &&
    /swiftshader\|llvmpipe/i.test(raceSrc), "");
}

// ---------- 軽量側は軽いまま ----------
{
  const light = plan("light", "pretty", 1920, 1080, 1, true);
  check("軽量は全体がきれいMAXでも軽い",
    light.quality === "light" &&
    light.width * light.height <= 900_000,
    `${light.width}x${light.height} ${light.quality}`);
  const perf = plan("follow", "performance", 390, 844, 2, true);
  check("パフォーマンスは画素予算が小さいまま",
    perf.quality === "performance" && perf.pixelBudget <= 560_000,
    `${perf.width}x${perf.height} budget=${perf.pixelBudget}`);
}

// ---------- 設定の保持 ----------
{
  const g = makeGame([]);
  g.setKartQuality("max4k");
  check("最高（4K）が保存対象とHUDへ出る",
    g.save.kartQuality === "max4k" &&
    hudOf(g).kartQuality === "max4k", String(g.save.kartQuality));
  const round = G.normalizeSave(
    JSON.parse(JSON.stringify(g.save)));
  check("再読込後も最高（4K）が保持される",
    round.kartQuality === "max4k", String(round.kartQuality));
  const old = G.defaultSave();
  delete old.kartQuality;
  check("旧セーブ（キーなし）も読める",
    G.normalizeSave(JSON.parse(JSON.stringify(old)))
      .kartQuality === "follow", "");
  check("設定画面に最高（4K）の選択がある",
    appSrc.includes("カートの画質を${q.name}にする") &&
    raceSrc.includes('name: "最高（4K）"'), "");
  // 設定見出しの下を本文が透けて重ならない
  const head = /cg-settings-head[^"]*/.exec(appSrc)?.[0] ?? "";
  check("設定見出しは不透明で本文と重ならない",
    head.includes("bg-white") && !head.includes("bg-white/"),
    head);
}

// ---------- ドリフト火花 青→橙→紫 ----------
{
  const s1 = R.driftSparkStyle(1);
  const s2 = R.driftSparkStyle(2);
  const s3 = R.driftSparkStyle(3);
  check("火花は青→橙→紫で色が変わる",
    s1.color === "#42a5f5" && s2.color === "#ffa726" &&
    s3.color === "#ba68c8",
    `${s1.color} ${s2.color} ${s3.color}`);
  check("火花は段階が上がるほど大きく多い",
    s1.size < s2.size && s2.size < s3.size &&
    s1.count < s2.count && s2.count < s3.count &&
    s1.life < s2.life && s2.life < s3.life,
    `${s1.size}/${s1.count} ${s2.size}/${s2.count} ${s3.size}/${s3.count}`);
  check("溜まり具合の段階境目は従来どおり",
    R.chargeTier(0.44) === 0 && R.chargeTier(0.45) === 1 &&
    R.chargeTier(1.05) === 2 && R.chargeTier(1.9) === 3, "");
  check("3D走行画面が段階定義の火花を出す",
    race3dSrc.includes("driftSparkStyle(tier)") &&
    race3dSrc.includes("essential"), "");
  check("パフォーマンスでも火花だけは出す（3D）",
    /detail === 0 && !essential/.test(race3dSrc) &&
    /particleCap[\s\S]{0,200}detail === 0 \? 90/.test(race3dSrc), "");
  check("パフォーマンスでも火花だけは出す（2D予備）",
    raceSrc.includes("if (tier > 0)") &&
    raceSrc.includes("kind: \"spark\""), "");
  const uiText = (appSrc + raceSrc + raceUiSrc)
    .replace(/\/\/[^\n]*/g, "");
  check("隠し技の説明文を出さない", !/SJ|JA/.test(uiText), "");
}

finish();
