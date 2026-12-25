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
  // 手は通常時の前足と同じ形 (2026-12-25): 暗い腕の先に
  // 幅7・長さ4のクリーム色の前足。変換込みで実描画を測る。
  const g: any = makeGame();
  const skin = G.skinById(skinId);
  const shapes: { style: string; pts: [number, number][] }[] = [];
  let m = [1, 0, 0, 1, 0, 0];
  const stack: number[][] = [];
  let path: [number, number][] = [];
  const props: Record<string, any> = {};
  const apply = (x: number, y: number): [number, number] => [
    m[0]! * x + m[2]! * y + m[4]!, m[1]! * x + m[3]! * y + m[5]!,
  ];
  const mul = (n: number[]) => {
    m = [m[0]! * n[0]! + m[2]! * n[1]!, m[1]! * n[0]! + m[3]! * n[1]!,
      m[0]! * n[2]! + m[2]! * n[3]!, m[1]! * n[2]! + m[3]! * n[3]!,
      m[0]! * n[4]! + m[2]! * n[5]! + m[4]!,
      m[1]! * n[4]! + m[3]! * n[5]! + m[5]!];
  };
  g.ctx = new Proxy({}, {
    get(_t, p: string) {
      switch (p) {
        case "save": return () => stack.push([...m]);
        case "restore": return () => { m = stack.pop() ?? m; };
        case "translate": return (x: number, y: number) => mul([1, 0, 0, 1, x, y]);
        case "rotate": return (a: number) =>
          mul([Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0]);
        case "scale": return (x: number, y: number) => mul([x, 0, 0, y, 0, 0]);
        case "beginPath": return () => { path = []; };
        case "moveTo": case "lineTo":
          return (x: number, y: number) => path.push(apply(x, y));
        case "arcTo":
          return (x1: number, y1: number, x2: number, y2: number) => {
            path.push(apply(x1, y1), apply(x2, y2));
          };
        case "ellipse":
          return (x: number, y: number, rx: number, ry: number) => {
            path.push(apply(x - rx, y - ry), apply(x + rx, y + ry));
          };
        case "fill": return () => shapes.push({
          style: String(props.fillStyle), pts: [...path],
        });
        case "createLinearGradient": case "createRadialGradient":
          return () => ({ addColorStop() {} });
        default:
          if (p in props) return props[p];
          return () => undefined;
      }
    },
    set(_t, p: string, v: any) { props[p] = v; return true; },
  });
  const body = G.emoteChoreography(skinId, "none", 0.5, "", "hanabi-dance").player;
  g.drawEmoteArms(100, 100, 1, body, skin, "none");
  const extent = (pts: [number, number][], ang: number) => {
    const along = pts.map((q) => q[0] * Math.cos(ang) + q[1] * Math.sin(ang));
    const perp = pts.map((q) => -q[0] * Math.sin(ang) + q[1] * Math.cos(ang));
    return {
      along: Math.max(...along) - Math.min(...along),
      perp: Math.max(...perp) - Math.min(...perp),
    };
  };
  const arms = shapes.filter((sh) => sh.style === skin.dark);
  const paws = shapes.filter((sh) => sh.style === skin.cream);
  const ae = extent((arms[arms.length - 1] as any).pts, body.armF);
  const pe = extent((paws[paws.length - 1] as any).pts, body.armF);
  return { len: ae.along, width: ae.perp, pawW: pe.perp, pawL: pe.along };
}
for (const id of ["midorineko", "akagitsune", "hoshipanda", "gigagame", "pengin"]) {
  const s = G.skinById(id);
  const scale = s.scale ?? 1;
  const normalLen = 13 * G.skeletonOf(id).arm * scale;
  const r = recordedArm(id);
  check(`実描画の腕寸法 ${id}`,
    Math.abs(r.len - normalLen) < 0.6 &&
    Math.abs(r.width - 7 * scale) < 0.01 &&
    Math.abs(r.pawW - 7 * scale) < 0.01 &&
    Math.abs(r.pawL - 4 * scale) < 0.01,
    `描画長${r.len.toFixed(2)} 通常${normalLen.toFixed(2)} 太さ${r.width.toFixed(2)} 前足${r.pawW.toFixed(2)}x${r.pawL.toFixed(2)}`);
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
    minAbs >= G.EMOTE_SPIN_MIN_SX - 1e-9 && minAbs >= 0.6 &&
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

// 影: 横向き（sx=下限）でも70%以上残り、正面では100%
check("回転中も影が残る",
  G.emoteShadowScale(G.EMOTE_SPIN_MIN_SX) >= 0.7 &&
  G.emoteShadowScale(0) === 0.7 &&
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
