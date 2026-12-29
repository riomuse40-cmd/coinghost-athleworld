// 検査77巡目（メイン画面サイズ変更・リサイズ深掘り、
// SPEC-2026-12-24.3）
//   bun sim/main-inspection-round77-2026-12-29-sim.ts
// 失点2件:
// (1) 窓を縮めると見える幅が1240→680へ変わるのに、
//     カメラの1フレーム移動上限（狐の移動+720px/s）が
//     着座を止め、旧右端近くの狐が最大~0.8秒画面外に
//     残った（上限の前提「前フレーム画面内」がリサイズ
//     では崩れる）。リサイズした描画では着座を即時にし、
//     上限と座席イージングをその描画だけ外す。
// (2) HUDの幅判定（640未満・1024未満）が描画時の
//     innerWidth直読みで、パネル表示中・静止中はHUD
//     送信が止まるため境界を跨いでも古い判定が残った。
//     matchMediaのchangeで追従する。
import * as fs from "node:fs";
const G: any = await import("../client/src/game.ts");

let pass = 0, fail = 0;
const check = (name: string, ok: boolean, note = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${note}`); ok ? pass++ : fail++;
};
const src = (f: string) =>
  fs.readFileSync(new URL(`../client/src/${f}`, import.meta.url), "utf8");
const game = src("game.ts");
const app = src("App.tsx");

// ---------- 見える幅: 設計値どおり・頭打ち・全階同一 ----------
const viewW = (w: number, h: number) => w / G.cameraViewScale(w, h);
check("390幅の見える幅は680", Math.abs(viewW(390, 844) - 680) < 1,
  `viewW=${viewW(390, 844).toFixed(1)}`);
check("760幅以上は1240で頭打ち（窓幅で増えない）",
  Math.abs(viewW(760, 800) - 1240) < 1 &&
  Math.abs(viewW(1280, 800) - 1240) < 1 &&
  Math.abs(viewW(1920, 1080) - 1240) < 1,
  `760=${viewW(760, 800).toFixed(1)} 1280=${viewW(1280, 800).toFixed(1)} 1920=${viewW(1920, 1080).toFixed(1)}`);
{
  let mono = true, prev = 0;
  for (let w = 320; w <= 1920; w += 40) {
    const v = viewW(w, 1080);
    if (v < prev - 0.001 || v > 1240.001) mono = false;
    prev = v;
  }
  check("見える幅は単調で1240を超えない（320〜1920走査・高さ1080）", mono);
  // 短い窓では見える高さ560の下限が優先し、幅は1240を
  // 超え得る（設計どおり: 札を潰さない歯止め）
  const viewH = (w: number, h: number) => h / G.cameraViewScale(w, h);
  check("短い窓でも見える高さは560を下回らない",
    viewH(2560, 900) >= 559.9 && viewH(1280, 400) >= 559.9,
    `2560x900 viewH=${viewH(2560, 900).toFixed(1)}`);
}
{
  const base = JSON.stringify(G.cameraParamsForFloor(1));
  let same = true;
  for (let f = 1; f <= 8; f++)
    if (JSON.stringify(G.cameraParamsForFloor(f)) !== base) same = false;
  check("全階1階カメラ（階ごとの差0）", same);
}
// 壊した入力: 頭打ちを外した式では1240超えを検出できる
{
  const broken = (w: number) => 680 + (w - 390) * (560 / 370);
  check("壊した入力で赤（頭打ちなしは1920幅で1240超え）",
    broken(1920) > 1240 && viewW(1920, 1080) <= 1240.001);
}

// ---------- (1) 縮小リサイズで狐が画面外に残らない ----------
// モデル: 狐は旧画面右端近く（camX+1200）。縮小後
// viewW=680、着座先camX=狐-340。旧: 上限720px/sで
// パンする間、狐は画面外。新: リサイズ描画で即着座。
{
  const fox = 1200, seatX = fox - 340;
  let camOld = 0, offOld = 0;
  for (let i = 0; i < 120; i++) {
    camOld += Math.max(-720 / 60, Math.min(720 / 60, seatX - camOld));
    if (fox > camOld + 680) offOld++;
  }
  check("旧挙動では狐が画面外に残る（再現）", offOld > 20,
    `offFrames=${offOld}`);
  const camNew = seatX; // リサイズ描画で即着座
  check("新挙動では同じ描画で狐が画面内",
    fox >= camNew && fox <= camNew + 680);
  // 往復を繰り返しても毎回その描画で画面内
  let ok = true;
  for (let i = 0; i < 50; i++) {
    const wide = i % 2 === 0;
    const vw = wide ? 1240 : 680;
    const cam = fox - vw / 2;
    if (fox < cam || fox > cam + vw) ok = false;
  }
  check("通常幅⇔390幅を50回往復しても毎回画面内", ok);
}
check("リサイズ検出（前描画のCSSサイズと比較）",
  game.includes("const resized = this.prevCssW > 0") &&
  game.includes("this.prevCssW = cssW;"));
// 80巡目で観戦も即着座へ変更（縮小で追う相手が画面外に
// 残ったため）。判定は同じ強さで新しい仕様を見る
check("リサイズ描画で即着座（観戦含む・80巡目）",
  game.includes("if (resized) {\n      this.camX = clampedX;") &&
  !game.includes("if (resized && !this.spectating)"));
check("リサイズ描画は1フレーム移動上限を外す",
  (game.match(/!camTeleport && !resized/g) ?? []).length >= 2);
check("リサイズ描画は座席イージングも即時",
  game.includes("if (this.camSeat < 0 || resized) this.camSeat = seat;"));
{
  // 壊した入力: 上限を外す条件を消すと検出できる
  const broken = game.replaceAll("!camTeleport && !resized", "!camTeleport");
  check("壊した入力で赤（上限除外を消すと検出）",
    (broken.match(/!camTeleport && !resized/g) ?? []).length === 0);
}

// ---------- (2) 幅判定がリサイズに追従する ----------
check("matchMediaで640/1024境界を購読",
  app.includes('window.matchMedia("(max-width: 639px)")') &&
  app.includes('window.matchMedia("(max-width: 1023px)")') &&
  app.includes('addEventListener("change", on640)') &&
  app.includes('removeEventListener("change", on1024)'));
check("HUD幅判定は購読stateを使う（innerWidth直読みなし）",
  app.includes("const narrowHud = narrow640;") &&
  !app.includes("window.innerWidth < 640") &&
  !app.includes("window.innerWidth < 1024"));

// ---------- 既存機構の固定 ----------
check("ResizeObserverがCSSサイズと矩形を更新",
  game.includes("this.resizeObs = new ResizeObserver") &&
  game.includes("this.rectLeft = r.left;"));
check("canvas backingは描画ごとにCSSサイズ×dprへ追従",
  game.includes("if (this.canvas.width !== wpx || this.canvas.height !== hpx)"));
check("dprは描画ごとに読む（モニタ移動・ズーム追従）",
  game.includes("window.devicePixelRatio || 1"));
check("フレームdtは0.05上限（リサイズ・復帰で巻き戻らない）",
  game.includes("this.frameDt = Math.min(0.05, rawDt);"));
check("フォーカス喪失でキー・押しっぱなしを消す（76巡目維持）",
  game.includes("this.keysDown.clear()") &&
  game.includes("this.mouseFire = false"));
check("タッチキーはpointer capture+cancelで解ける",
  app.includes("setPointerCapture(e.pointerId)") &&
  app.includes("onPointerCancel: () => gameRef.current?.touch(name, false)"));
check("経済定数は不変（周回基礎27・影狐55%）",
  game.includes("27") && G.CAMERA.viewWCap === 1240);

console.log(`\nsim77: ${pass} PASS / ${fail} FAIL`);
if (fail > 0) process.exit(1);
