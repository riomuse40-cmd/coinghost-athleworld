// エモート時の腕の長さと回転時の体の厚み (2026-12-25):
// 是正前はエモート腕が36pxで通常腕（13*骨格arm、約11〜14px）の
// 2.6〜3.3倍に伸び、回転系エモートの横スケールが0.000〜0.011
// まで潰れて紙のように見えた（実測記録）。ここでは全スキンの
// 腕寸法、全エモートの横スケール下限、側面陰影、影の残りを
// 実数値で直接assertする。ソース文字列の代理条件は使わない。
import { G, check, finish, makeGame, coreRegression } from "./main-slice-harness.ts";

const SPIN = ["kurukuru", "ryusei-spin", "seiza-bow"];
const skins: any[] = G.SKINS;

// 全スキン: エモート腕 = 通常腕（長さ・太さとも同等）
let worstLen = 0;
let worstWid = 0;
for (const s of skins) {
  const scale = s.scale ?? 1;
  const normalLen = 13 * G.skeletonOf(s.id).arm * scale;
  const normalWid = 7 * scale;
  const e = G.emoteArmSize(s.id);
  worstLen = Math.max(worstLen, Math.abs(e.len / normalLen - 1));
  worstWid = Math.max(worstWid, Math.abs(e.width / normalWid - 1));
}
check(`全${skins.length}スキンのエモート腕が通常腕と同寸`,
  worstLen < 0.001 && worstWid < 0.001,
  `長さ最大ずれ${(worstLen * 100).toFixed(3)}% 太さ最大ずれ${(worstWid * 100).toFixed(3)}%`);

// 代表スキン（緑のねこ含む）の実描画: 肩から手までの距離と
// 線の太さを記録ctxで測る
function recordedArm(skinId: string) {
  const g: any = makeGame();
  const rec: any = { moves: [], arcs: [], widths: [], quads: [] };
  g.ctx = new Proxy({}, {
    get(_t, p) {
      if (p === "moveTo") return (x: number, y: number) => rec.moves.push([x, y]);
      if (p === "arc") return (x: number, y: number, r: number) => rec.arcs.push([x, y, r]);
      if (p === "quadraticCurveTo")
        return (_cx: number, _cy: number, x: number, y: number) =>
          rec.quads.push({ from: rec.moves[rec.moves.length - 1], to: [x, y] });
      return () => undefined;
    },
    set(_t, p, v) {
      if (p === "lineWidth") rec.widths.push(v);
      return true;
    },
  });
  const body = G.emoteChoreography(skinId, "none", 0.5, "", "hanabi-dance").player;
  g.drawEmoteArms(100, 100, 1, body, G.skinById(skinId));
  // 前腕: 最後のquadratic（肩→手）と最後のarc（手）
  const q = rec.quads[rec.quads.length - 1];
  const [sx, sy] = q.from;
  const [gx, gy] = q.to;
  const pawR = rec.arcs[rec.arcs.length - 1][2];
  return {
    len: Math.hypot(gx - sx, gy - sy),
    width: Math.max(...rec.widths.filter((w: number) => w < 9)),
    pawR,
  };
}
for (const id of ["midorineko", "akagitsune", "hoshipanda", "gigagame", "pengin"]) {
  const s = G.skinById(id);
  const scale = s.scale ?? 1;
  const normalLen = 13 * G.skeletonOf(id).arm * scale;
  const r = recordedArm(id);
  check(`実描画の腕寸法 ${id}`,
    Math.abs(r.len - normalLen) < 0.6 &&
    Math.abs(r.width - 7 * scale) < 0.01 &&
    Math.abs(r.pawR - 3.5 * scale) < 0.01,
    `描画長${r.len.toFixed(2)} 通常${normalLen.toFixed(2)} 太さ${r.width.toFixed(2)} 手半径${r.pawR.toFixed(2)}`);
}

// 回転系: 横スケールが下限で止まり、符号反転（回って見える）と
// 側面陰影の山が残る。全スキン×細かい刻みで測る
for (const id of SPIN) {
  let minAbs = 9;
  let maxShade = 0;
  let signs = new Set<number>();
  for (const s of skins) {
    for (let i = 0; i <= 400; i++) {
      const p = G.emoteChoreography(s.id, "none", i / 400, "", id).player;
      minAbs = Math.min(minAbs, Math.abs(p.sx));
      maxShade = Math.max(maxShade, p.shade);
      signs.add(Math.sign(p.sx));
    }
  }
  check(`回転系「${id}」の厚み下限と陰影`,
    minAbs >= G.EMOTE_SPIN_MIN_SX - 1e-9 && minAbs < 0.5 &&
    maxShade > 0.9 && signs.has(1) && signs.has(-1),
    `min|sx|=${minAbs.toFixed(3)} 下限=${G.EMOTE_SPIN_MIN_SX} 陰影最大=${maxShade.toFixed(2)} 符号反転=${signs.size}種`);
}

// 非回転系＋あいさつ: 横に潰れず、陰影も付かない
const nonSpin = ["", ...G.EMOTE_SHOP.map((d: any) => d.id)
  .filter((id: string) => !SPIN.includes(id))];
for (const id of nonSpin) {
  let minAbs = 9;
  let maxShade = 0;
  for (let i = 0; i <= 200; i++) {
    const p = G.emoteChoreography("midorineko", "none", i / 200, "", id).player;
    minAbs = Math.min(minAbs, Math.abs(p.sx));
    maxShade = Math.max(maxShade, p.shade);
  }
  check(`非回転「${id || "あいさつ"}」は潰れない`,
    minAbs >= 0.85 && maxShade === 0,
    `min|sx|=${minAbs.toFixed(3)} 陰影最大=${maxShade.toFixed(2)}`);
}

// 影: 横向き（sx=下限）でも55%以上残り、正面では100%
check("回転中も影が残る",
  G.emoteShadowScale(G.EMOTE_SPIN_MIN_SX) >= 0.7 &&
  G.emoteShadowScale(0) === 0.55 &&
  G.emoteShadowScale(1) === 1,
  `横向き影${(G.emoteShadowScale(G.EMOTE_SPIN_MIN_SX) * 100).toFixed(0)}% 正面${G.emoteShadowScale(1) * 100}%`);

// 側面陰影の実描画: 横向きフレームで楕円が描かれ、
// 非回転フレームでは描かれない
function spinEllipses(id: string, t: number) {
  const g: any = makeGame();
  let ellipses = 0;
  g.ctx = new Proxy({}, {
    get(_t, p) {
      if (p === "ellipse") return () => { ellipses++; };
      return () => undefined;
    },
    set() { return true; },
  });
  const body = G.emoteChoreography("midorineko", "none", t, "", id).player;
  g.drawSpinVolume(100, 100, body);
  return ellipses;
}
// kurukuru t=1/12付近が横向き（3回転の1/4周期）
check("横向きで側面陰影が描かれる",
  spinEllipses("kurukuru", 1 / 12) >= 1 &&
  spinEllipses("ojigi", 0.5) === 0,
  `回転時楕円${spinEllipses("kurukuru", 1 / 12)} 非回転${spinEllipses("ojigi", 0.5)}`);

coreRegression();
finish();
