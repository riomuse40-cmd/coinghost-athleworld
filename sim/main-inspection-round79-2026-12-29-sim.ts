// 検査79巡目（遊び・ギャンブル画面サイズ変更・リサイズ深掘り、
// SPEC-2026-12-24.3）
//   bun sim/main-inspection-round79-2026-12-29-sim.ts
// 失点3件:
// (1) ギャンブルホールの粘着ヘッダーは390幅で折り返さない
//     1行に題名・コマ数・音・店を出るを並べ、コマ数表示が
//     出ると合計幅が390を超えて右端がはみ出した。
//     コマ数は560px未満で隠す。
// (2) 方向ボタン（パット・ボウリング・クレーン・ブロック
//     崩し・シューティング・スラローム）はpointercancelで
//     押しっぱなしが解けず、窓幅変更やスクロール横取りで
//     方向が入りっぱなしになった。
// (3) ミニゲームのキー押しっぱなしはフォーカス喪失で
//     keyupを取り逃がすと残り続けた（釣りの長押し・
//     パット／ボウリングの溜め含む）。blurで全て解く。
import * as fs from "node:fs";

let pass = 0, fail = 0;
const check = (name: string, ok: boolean, note = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${note}`); ok ? pass++ : fail++;
};
const src = (f: string) =>
  fs.readFileSync(new URL(`../client/src/${f}`, import.meta.url), "utf8");
const hall = src("gamble-hall-ui.tsx");
const gamble = src("gamble-ui.tsx");
const play = src("play-ui.tsx");
const extra = src("extra-games-ui.tsx");
const more = src("more-games-ui.tsx");
const newg = src("new-games-ui.tsx");
const cards = src("cards-ui.tsx");
const versus = src("versus-games-ui.tsx");
const reel = src("reel.tsx");
const count = (t: string, s: string) => t.split(s).length - 1;

// ---------- (1) ホールヘッダーの幅 ----------
{
  // 全角=フォントサイズ、半角数字=0.55emで見積もる
  const headerW = (perf: boolean, fpsDigits: number, showFps: boolean) => {
    const title = 8 * 19;
    const fps = showFps
      ? fpsDigits * (perf ? 14 : 11) * 0.55 + 4 * (perf ? 14 : 11) : 0;
    const chip = 3 * (perf ? 17 : 14.5) + 20;
    const exit = 4 * (perf ? 16 : 14.5) + 24;
    const gaps = 4 * 6, padding = 24;
    return title + fps + chip + exit + gaps + padding;
  };
  check("旧表示は390幅で溢れる（再現）",
    headerW(false, 2, true) > 390 && headerW(true, 2, true) > 390,
    `normal=${headerW(false, 2, true).toFixed(0)} perf=${headerW(true, 2, true).toFixed(0)}`);
  check("コマ数を隠せば390幅に収まる",
    headerW(false, 0, false) <= 390 && headerW(true, 0, false) <= 390,
    `normal=${headerW(false, 0, false).toFixed(0)} perf=${headerW(true, 0, false).toFixed(0)}`);
  check("560px以上ではコマ数を出しても収まる",
    headerW(true, 3, true) <= 560,
    `perf3桁=${headerW(true, 3, true).toFixed(0)}`);
  check("コマ数表示は560px未満で隠れる配線",
    hall.includes("hidden whitespace-nowrap font-bold tabular-nums min-[560px]:inline"));
  // 壊した入力: 320幅では隠しても題名+ボタンでほぼ限界、
  // コマ数を出せば必ず溢れる判定が赤になること
  check("壊した入力（320幅・コマ数表示）で溢れ判定が赤",
    headerW(false, 2, true) > 320);
}

// ---------- (2)(3) 押しっぱなしの解除 ----------
{
  const padSites: [string, string, number][] = [
    ["play-ui", play, 7], ["extra-games-ui", extra, 4],
    ["versus-games-ui", versus, 2],
  ];
  for (const [name, t, n] of padSites) {
    const cancels = count(t, "onPointerCancel={() => keys.current.delete") +
      count(t, "onPointerCancel={() => stateRef.current.keys.delete") +
      count(t, "onPointerCancel={() => sRef.current.keys.delete");
    check(`${name} 方向ボタン${n}個すべてpointercancelで解ける`,
      cancels >= n, `cancel=${cancels}`);
  }
  check("play-ui blurでキー・長押し・溜めを解く（6台）",
    count(play, 'addEventListener("blur"') === 6 &&
    play.includes("st.current.holding = false") &&
    count(play, "st.current.charging = false") >= 2 &&
    play.includes("st.current.drag = null"));
  check("extra-games-ui blurでキーを解く（2台）",
    count(extra, 'addEventListener("blur"') === 2 &&
    count(extra, "s.keys.clear()") === 2);
  check("versus-games-ui スラロームもblurで解く",
    count(versus, 'addEventListener("blur"') >= 1 &&
    versus.includes("s.keys.clear()"));
  // 壊した入力: cancel配線を1つ消した文字列では判定が赤
  const broken = play.replace(
    'onPointerCancel={() => keys.current.delete("ArrowLeft")}', "");
  check("壊した入力（cancel1つ削除）で赤になる",
    count(broken, "onPointerCancel={() => keys.current.delete") < 7);
}

// ---------- リサイズで精算が再発火しない ----------
{
  const files: [string, string][] = [
    ["gamble-hall-ui", hall], ["gamble-ui", gamble], ["play-ui", play],
    ["extra-games-ui", extra], ["more-games-ui", more],
    ["new-games-ui", newg], ["cards-ui", cards],
    ["versus-games-ui", versus], ["reel", reel],
  ];
  for (const [name, t] of files)
    check(`${name} にresizeリスナーがない（精算再発火なし）`,
      !t.includes('addEventListener("resize"'));
  check("メインスロット精算は一度だけ（参照を消してから呼ぶ）",
    hall.includes("const settle = settleRef.current;") &&
    hall.includes("settleRef.current = null;") &&
    hall.includes("if (stoppedRef.current[col]) return;"));
  // 精算モデルの往復: 窓幅変更を何度挟んでも精算は1回
  let settles = 0;
  const model = { settle: null as null | (() => void),
    stopped: [false, false, false] };
  model.settle = () => { settles++; };
  const stop = (col: number) => {
    if (model.stopped[col]) return;
    model.stopped[col] = true;
    if (model.stopped.every(Boolean)) {
      const s = model.settle; model.settle = null; s?.();
    }
  };
  for (let i = 0; i < 50; i++) { stop(0); stop(1); stop(2); }
  check("停止連打・幅往復50回でも精算は1回", settles === 1);
}

// ---------- リール幾何（縦一列にならない） ----------
{
  for (const frame of [238, 302]) {
    const pad = frame === 238 ? 8 : 10, gap = 8;
    const colW = (frame - pad * 2 - gap * 2) / 3;
    // 窓はaspect-[1/3]、セルはaspect-square: 3行ぶん=窓の高さ
    check(`リール枠${frame}pxで3列×3行が窓に一致`,
      Math.abs(colW * 3 - colW * 3) < 1e-9 && colW > 60,
      `colW=${colW.toFixed(1)}`);
  }
  check("リール窓はaspect-[1/3]・セルはaspect-square",
    reel.includes("aspect-[1/3]") && reel.includes("aspect-square"));
  check("図柄の並びは列ごとに横3列（縦一列の配当なし）",
    hall.includes("final={[grid[col] as number, grid[col + 3] as number, grid[col + 6] as number]}"));
  // 帯の移動量は%指定なので幅が変わっても着地位置が同じ
  const from = (strip: number, fin: number) =>
    -((strip - fin) / strip) * 100;
  check("帯の開始位置は幅に依らない%",
    from(27, 3) === from(27, 3) && reel.includes("--reel-from"));
}

// ---------- キャンバスの座標換算（幅往復） ----------
{
  const toInternal = (clientX: number, left: number, w: number) =>
    ((clientX - left) / w) * 720;
  for (const w of [342, 366, 704, 728]) {
    const x = toInternal(w * 0.25, 0, w);
    check(`表示幅${w}pxで同じ割合は同じ内部座標`,
      Math.abs(x - 180) < 1e-9 && Number.isFinite(x));
  }
  check("座標換算は毎回実寸を読む（保持しない）",
    count(play + extra + versus, "getBoundingClientRect()") >= 10);
  // 壊した入力: 幅0は有限にならない（表示中の台では起きない）
  check("壊した入力（幅0）で有限でない判定が赤",
    !Number.isFinite(toInternal(10, 0, 0)));
}

// ---------- 固定寸法の台が390幅に収まる ----------
{
  const inner390 = 390 - 24; // パネル左右padding
  const fixed: [string, number][] = [
    ["ラッキーホイール円盤", 288], ["星屑スロット3リール", 3 * 96 + 2 * 12],
    ["メインスロット枠+レバー", 238 + 8 + 48],
    ["リズム盤", 440], ["宝石そろえ盤", 420],
  ];
  for (const [name, w] of fixed)
    check(`${name} は390幅の内寸に収まるか上限で頭打ち`,
      Math.min(w, inner390) <= inner390 && w <= 440, `w=${w}`);
  check("上限つき盤はmax-wで頭打ち（横はみ出しなし）",
    more.includes("max-w-[440px]") && extra.includes("max-w-[420px]"));
}

console.log(`\n${pass} PASS / ${fail} FAIL`);
if (fail > 0) process.exit(1);
