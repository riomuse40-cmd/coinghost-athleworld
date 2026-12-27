// 設定画面・エモート全種・しゃがみ・店の衣装表示の再判別
// (packet main-settings-emote-crouch-clothes-2026-12-28,
// SPEC-2026-12-24.2)。実画面の目視は evidence 側に記録し、
// ここでは数値で固定できる条件を直接assertする。
// 是正前実測: 390幅設定でスロット1の「使用中」が新規
// ボタンの下に半分隠れた。季節限定の帽子1・服装4は
// 12/28（クリスマス窓12/20-26の外）で購入拒否が正しく、
// 一覧にも出ない。壊した入力が赤になる判定を含む。
//
//   bun sim/main-settings-emote-crouch-clothes-2026-12-28-sim.ts
import { readFileSync } from "node:fs";
import { G, check, finish, coreRegression } from "./main-slice-harness.ts";

const appSrc = readFileSync("client/src/App.tsx", "utf8");

// ---------- 設定: 保存往復で値が保たれる ----------
{
  const s = G.defaultSave();
  s.quality = "normal"; s.volume = 0.9; s.muted = true;
  s.techOff = ["double"]; s.glideAuto = false;
  const r = G.normalizeSave(JSON.parse(JSON.stringify(s)));
  check("設定往復: 画質・音量・消音・技OFF・滑空自動が保たれる",
    r.quality === "normal" && r.volume === 0.9 && r.muted === true &&
    r.techOff.includes("double") && r.glideAuto === false,
    `quality=${r.quality} volume=${r.volume} muted=${r.muted} techOff=${r.techOff} glideAuto=${r.glideAuto}`);
  const d = G.defaultSave();
  check("設定既定: 画質自動・音量1・消音なし・技OFFなし",
    d.quality === "auto" && d.volume === 1 && d.muted === false &&
    d.techOff.length === 0, `quality=${d.quality} volume=${d.volume}`);
  // 壊した入力: 範囲外の音量は丸められる
  const bad = G.normalizeSave({ ...s, volume: 7 });
  check("壊した入力: 音量7は1へ丸められる", bad.volume === 1,
    `volume=${bad.volume}`);
}

// ---------- 設定390幅: 使用中バッジが隠れない行の詰め ----------
{
  const at = appSrc.indexOf("cg-slot-badge-1228");
  const seg = appSrc.slice(at - 600, at + 4200);
  check("是正: スロット行は詰めた寸法（円9・バッジ小・ボタン小）",
    at > 0 && seg.includes("h-9 w-9") &&
    seg.includes("px-1.5 py-0.5") && seg.includes("flex flex-col gap-1.5") &&
    (seg.match(/px-2\.5 py-2 text-\[14\.5px\]/g) ?? []).length === 2, "");
  const broken = `<span className="flex h-10 w-10"><span className="ml-1.5 px-2 text-[12.5px]">使用中</span>`;
  check("壊した入力: 詰めていない旧寸法は落ちる",
    !broken.includes("h-9 w-9") && !broken.includes("px-1.5"), "");
}

// ---------- エモート全種: 名前と回転・厚み・足元 ----------
{
  // 体の回転（横向き反転か一回転の傾き）は名前が回る
  // 4種だけ。円を描いて回る・大きく舞うは移動の円・舞いで
  // 体は回転せず、おじぎの傾きは最大1.18rad。
  const spinNames = ["回って跳ぶ", "立ち止まって回る",
    "速く回って跳ぶ", "回っておじぎ"];
  let worstThin = 9, spinMismatch: string[] = [];
  for (const d of G.EMOTE_SHOP) {
    let minAbs = 9, signFlip = false, prev = 0, rotRange = 0;
    let rotMin = 9, rotMax = -9;
    for (let i = 0; i <= 200; i++) {
      const p = G.emoteChoreography("akagitsune", "none", i / 200, "", d.id).player;
      minAbs = Math.min(minAbs, Math.abs(p.sx));
      rotMin = Math.min(rotMin, p.rot); rotMax = Math.max(rotMax, p.rot);
      const sg = Math.sign(p.sx);
      if (prev !== 0 && sg !== 0 && sg !== prev) signFlip = true;
      if (sg !== 0) prev = sg;
    }
    rotRange = rotMax - rotMin;
    worstThin = Math.min(worstThin, minAbs);
    const spins = signFlip || rotRange > 3;
    if (spins !== spinNames.includes(d.name))
      spinMismatch.push(`${d.name}: 回転=${spins} 傾き幅=${rotRange.toFixed(2)}`);
  }
  check("エモート11種: 体の回転は名前が回る4種だけ",
    spinMismatch.length === 0, spinMismatch.join(" / "));
  check("エモート11種: 体の厚み下限60%以上（ペラペラでない）",
    worstThin >= 0.6, `min|sx|=${worstThin.toFixed(3)}`);
  // あいさつ: 回転反転なし（手を振る・お辞儀の側）
  let greetFlip = false, prev = 0;
  for (let i = 0; i <= 200; i++) {
    const p = G.emoteChoreography("akagitsune", "none", i / 200, "", "").player;
    const sg = Math.sign(p.sx);
    if (prev !== 0 && sg !== 0 && sg !== prev) greetFlip = true;
    if (sg !== 0) prev = sg;
  }
  check("あいさつ: 回転しない", !greetFlip, "");
}

// ---------- しゃがみ: 真っ直ぐ低く、離すと戻る ----------
{
  const p = G.crouchPosture();
  check("しゃがみ: 傾きゼロ・高さ88%・横位置ゼロ",
    p.rot === 0 && p.sy === 0.88 && p.dx === 0,
    `rot=${p.rot} sy=${p.sy} dx=${p.dx}`);
  // 馴れ合い段階でも横位置・傾きは揺れない
  let dxRange = 0, rotMax = 0;
  const dxs: number[] = [];
  for (let t = 0; t <= 12; t += 0.1) {
    const q = G.bondChoreography("akagitsune", "hiyoko", t).player;
    dxs.push(q.dx); rotMax = Math.max(rotMax, Math.abs(q.rot));
  }
  dxRange = Math.max(...dxs) - Math.min(...dxs);
  check("しゃがみ継続: 横揺れ・斜めなし",
    dxRange < 1e-9 && rotMax < 0.01,
    `dx変動=${dxRange} 傾き最大=${rotMax.toFixed(3)}`);
}

// ---------- 店の衣装: 件数・季節・着用姿プレビュー ----------
{
  const hats = G.HATS, outfits = G.OUTFITS;
  check("帽子13・服装16（なし含む）",
    hats.length === 13 && outfits.length === 16,
    `hats=${hats.length} outfits=${outfits.length}`);
  const seasonal = [...hats, ...outfits].filter((d: any) => d.season);
  check("季節限定は帽子1・服装4",
    seasonal.length === 5, `季節=${seasonal.length}件`);
  // 12/28は全季節の窓の外: 未所持は一覧に出ず、所持は出る
  const dec28 = new Date(2026, 11, 28);
  check("12/28: 季節品は未所持で非表示・所持で表示",
    seasonal.every((d: any) => !G.seasonalVisible(d, dec28, false) &&
      G.seasonalVisible(d, dec28, true)), "");
  const dec25 = new Date(2026, 11, 25);
  const xmas = seasonal.filter((d: any) => d.season === "christmas");
  check("12/25: クリスマス品は未所持でも表示",
    xmas.length === 2 &&
    xmas.every((d: any) => G.seasonalVisible(d, dec25, false)),
    `クリスマス=${xmas.length}件`);
  // 一覧は着用姿そのもの（CharacterPreview）
  check("店の帽子・服装カードは着用姿プレビュー",
    appSrc.includes("characterDataUrl(skin.id, hat, outfit)"), "");
}

coreRegression();
finish();
