// エモートの手・しゃがみ・ペット馴れ合い (2026-12-25):
// ユーザー判定「どのエモートでも手が気持ち悪い」「しゃがんで
// いるときのモーションも変えて」「しゃがんでいるときに揺れ
// 動くな／ペットと馴れ合いはペットごとにモーションを変える」。
// 記録ctxで実描画の図形（変換込み）を測り、全スキン・全
// エモートで手（前足）の寸法と腕先への接続、しゃがみ中の
// 体の静止、ペット別モーション差を実数値で直接assertする。
// ソース文字列の代理条件は使わない。
import { G, check, finish, makeGame, coreRegression } from "./main-slice-harness.ts";

// ---- 変換を追う記録ctx ----
type Pt = [number, number];
interface Shape { kind: string; style: string; pts: Pt[]; width: number }
function recorder() {
  const shapes: Shape[] = [];
  // 2x3 行列 [a,b,c,d,e,f]
  let m = [1, 0, 0, 1, 0, 0];
  const stack: number[][] = [];
  let path: Pt[] = [];
  const props: Record<string, any> = {};
  const apply = (x: number, y: number): Pt => [
    m[0]! * x + m[2]! * y + m[4]!,
    m[1]! * x + m[3]! * y + m[5]!,
  ];
  const mul = (n: number[]) => {
    m = [
      m[0]! * n[0]! + m[2]! * n[1]!,
      m[1]! * n[0]! + m[3]! * n[1]!,
      m[0]! * n[2]! + m[2]! * n[3]!,
      m[1]! * n[2]! + m[3]! * n[3]!,
      m[0]! * n[4]! + m[2]! * n[5]! + m[4]!,
      m[1]! * n[4]! + m[3]! * n[5]! + m[5]!,
    ];
  };
  const grad = { addColorStop() {} };
  const ctx: any = new Proxy({}, {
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
        case "quadraticCurveTo":
          return (cx: number, cy: number, x: number, y: number) => {
            path.push(apply(cx, cy), apply(x, y));
          };
        case "bezierCurveTo":
          return (a: number, b: number, c: number, d: number,
            x: number, y: number) => {
            path.push(apply(a, b), apply(c, d), apply(x, y));
          };
        case "arcTo":
          return (x1: number, y1: number, x2: number, y2: number) => {
            path.push(apply(x1, y1), apply(x2, y2));
          };
        case "arc":
          return (x: number, y: number, r: number) => {
            for (let i = 0; i < 16; i++) {
              const a = (i / 16) * Math.PI * 2;
              path.push(apply(x + Math.cos(a) * r, y + Math.sin(a) * r));
            }
          };
        case "ellipse":
          return (x: number, y: number, rx: number, ry: number,
            rot = 0) => {
            for (let i = 0; i < 16; i++) {
              const a = (i / 16) * Math.PI * 2;
              const ex = Math.cos(a) * rx, ey = Math.sin(a) * ry;
              path.push(apply(
                x + ex * Math.cos(rot) - ey * Math.sin(rot),
                y + ex * Math.sin(rot) + ey * Math.cos(rot)));
            }
          };
        case "rect":
          return (x: number, y: number, w: number, h: number) => {
            path.push(apply(x, y), apply(x + w, y),
              apply(x + w, y + h), apply(x, y + h));
          };
        case "fill": return () => shapes.push({
          kind: "fill", style: String(props.fillStyle),
          pts: [...path], width: 0,
        });
        case "stroke": return () => shapes.push({
          kind: "stroke", style: String(props.strokeStyle),
          pts: [...path], width: Number(props.lineWidth ?? 1),
        });
        case "createLinearGradient": case "createRadialGradient":
        case "createPattern": return () => grad;
        case "measureText":
          return (s: string) => ({ width: String(s).length * 10 });
        case "canvas": return { width: 390, height: 844 };
        default:
          if (p in props) return props[p];
          return () => undefined;
      }
    },
    set(_t, p: string, v: any) { props[p] = v; return true; },
  });
  return { ctx, shapes };
}

const centroid = (pts: Pt[]): Pt => [
  pts.reduce((s, p) => s + p[0], 0) / pts.length,
  pts.reduce((s, p) => s + p[1], 0) / pts.length,
];
// 軸方向・直交方向への射影の広がり
function extents(pts: Pt[], ang: number) {
  const ux = Math.cos(ang), uy = Math.sin(ang);
  const along = pts.map((p) => p[0] * ux + p[1] * uy);
  const perp = pts.map((p) => -p[0] * uy + p[1] * ux);
  return {
    along: Math.max(...along) - Math.min(...along),
    perp: Math.max(...perp) - Math.min(...perp),
    alongMin: Math.min(...along), alongMax: Math.max(...along),
  };
}


// クリーム色で面積・対角が前足（幅7・長さ4）と合う図形
function pawShapes(shapes: Shape[], s: any): Shape[] {
  const scale = s.scale ?? 1;
  return shapes.filter((sh) => {
    if (sh.kind !== "fill" || sh.style !== s.cream) return false;
    let area = 0, diag = 0;
    for (let i = 0; i < sh.pts.length; i++) {
      const a = sh.pts[i] as Pt;
      const b = sh.pts[(i + 1) % sh.pts.length] as Pt;
      area += a[0] * b[1] - b[0] * a[1];
      for (const q of sh.pts)
        diag = Math.max(diag, Math.hypot(a[0] - q[0], a[1] - q[1]));
    }
    area = Math.abs(area) / 2;
    return area > 19 * scale * scale && area < 30 * scale * scale &&
      Math.abs(diag - Math.hypot(7, 4) * scale) < 0.6 * scale;
  });
}

const skins: any[] = G.SKINS;
const emoteIds = ["", ...G.EMOTE_SHOP.map((d: any) => d.id)];

// ---- 1) 全スキン・全エモート: 手は通常時の前足と同形・同寸で
// 腕の先につながる（通常時: 幅7の腕の先に幅7・長さ4の
// クリーム色の前足、中心は腕先から1.5手前）----
let worstPawAlong = 0, worstPawPerp = 0, worstJoin = 0;
let worstArmAlong = 0, worstArmPerp = 0, badStyle = 0, badCount = 0;
let sampled = 0;
for (const s of skins) {
  const scale = s.scale ?? 1;
  const armLen = 13 * G.skeletonOf(s.id).arm * scale;
  for (const id of emoteIds) {
    // 腕が出ている時刻を1つ選ぶ
    let body: any = null;
    for (let i = 0; i <= 40 && !body; i++) {
      const p = G.emoteChoreography(s.id, "none", i / 40, "", id).player;
      if (p.armF !== null && p.armB !== null) body = p;
    }
    if (!body) { badCount++; continue; }
    const g: any = makeGame();
    const rec = recorder();
    g.ctx = rec.ctx;
    g.drawEmoteArms(200, 200, 1, body, s, "none");
    sampled++;
    const paws = rec.shapes.filter((sh) =>
      sh.kind === "fill" && sh.style === s.cream);
    const arms = rec.shapes.filter((sh) =>
      sh.kind === "fill" && sh.style === s.dark);
    if (paws.length !== 2 || arms.length !== 2) {
      badCount++;
      continue;
    }
    const shoulders: [number, number][] = [[200 - 7 * scale, 200 + 1.5 * scale],
      [200 + 9.5 * scale, 200 + 1.5 * scale]];
    const angs = [body.armB, body.armF];
    for (let k = 0; k < 2; k++) {
      const ang = angs[k] as number;
      const [shx, shy] = shoulders[k] as [number, number];
      const paw = paws[k] as Shape;
      const arm = arms[k] as Shape;
      const pe = extents(paw.pts, ang);
      const ae = extents(arm.pts, ang);
      worstPawAlong = Math.max(worstPawAlong,
        Math.abs(pe.along - 4 * scale));
      worstPawPerp = Math.max(worstPawPerp,
        Math.abs(pe.perp - 7 * scale));
      worstArmAlong = Math.max(worstArmAlong,
        Math.abs(ae.along - armLen));
      worstArmPerp = Math.max(worstArmPerp,
        Math.abs(ae.perp - 7 * scale));
      // 接続: 前足中心の軸方向位置 = 肩 + 腕長 - 1.5*scale、
      // 腕の付け根 = 肩の位置（浮き・伸びなし）
      const shoulderAlong = shx * Math.cos(ang) + shy * Math.sin(ang);
      const alongC = (pe.alongMin + pe.alongMax) / 2 - shoulderAlong;
      worstJoin = Math.max(worstJoin,
        Math.abs(alongC - (armLen - 1.5 * scale)),
        Math.abs(ae.alongMin - shoulderAlong));
    }
  }
}
check(`全${skins.length}スキン・全${emoteIds.length}エモートの手が通常時の前足と同形同寸`,
  badCount === 0 && worstPawAlong < 0.05 && worstPawPerp < 0.05 &&
  worstArmAlong < 0.05 && worstArmPerp < 0.05,
  `標本${sampled} 前足長ずれ最大${worstPawAlong.toFixed(2)} 幅ずれ最大${worstPawPerp.toFixed(2)} 腕長ずれ最大${worstArmAlong.toFixed(2)} 腕幅ずれ最大${worstArmPerp.toFixed(2)} 図形数異常${badCount}`);
check("手が腕の先につながる（浮き・伸びなし）",
  worstJoin < 0.05, `接続ずれ最大${worstJoin.toFixed(3)}px`);

// 通常時の前足そのものも同じ寸法であること（基準の実測）
{
  let worst = 0;
  for (const s of skins) {
    const scale = s.scale ?? 1;
    const g: any = makeGame();
    g.save.quality = "pretty";
    const rec = recorder();
    g.ctx = rec.ctx;
    g.time = 3.1; // 待機の手振り周期の外
    g.drawCharacter(0, 0, 1, 0, s, "idle", false, "none", "none");
    if (pawShapes(rec.shapes, s).length === 0) worst = 99;
  }
  check("通常時の前足が幅7・長さ4の基準形", worst < 1,
    `基準形が見つからないスキンずれ=${worst}`);
}

// エモート中は通常時の腕が重なって出ない（腕は2本だけ）
{
  let worst = 0;
  for (const s of skins) {
    const scale = s.scale ?? 1;
    const g: any = makeGame();
    g.save.quality = "pretty";
    const rec = recorder();
    g.ctx = rec.ctx;
    g.time = 0.4;
    g.drawCharacter(0, 0, 1, 0, s, "idle", false, "none", "none", true);
    worst = Math.max(worst, pawShapes(rec.shapes, s).length);
  }
  check("エモート中は通常時の前足が重ならない", worst === 0,
    `残った通常前足の最大数=${worst}`);
}

// ---- 2) しゃがみ中は体の位置が揺れない・斜めでない ----
// (2026-12-25更新: 前傾は斜めに見えたため傾きゼロ。馴れ合い
// ではキャラ側の腕が姿勢モーションするが、横位置・傾き・
// 横幅は揺らさない。syの段階変化はdyで相殺される。)
{
  let worstVar = 0, minSy = 9, maxSx = 0, rotMax = 0, badPose = 0;
  let armRange = 0;
  for (const s of skins) {
    for (const petId of ["none", "hiyoko", "kame"]) {
      const first = G.bondChoreography(s.id, petId, 0).player;
      const arms: number[] = [];
      for (let t = 0; t <= 12; t += 0.05) {
        const p = G.bondChoreography(s.id, petId, t).player;
        worstVar = Math.max(worstVar,
          Math.abs(p.dx - first.dx),
          Math.abs(p.rot - first.rot), Math.abs(p.sx - first.sx));
        minSy = Math.min(minSy, p.sy);
        maxSx = Math.max(maxSx, p.sx);
        rotMax = Math.max(rotMax, Math.abs(p.rot));
        if (p.armF !== null) arms.push(p.armF);
        if (p.pose !== "crouch") badPose++;
      }
      armRange = Math.max(armRange, Math.max(...arms) - Math.min(...arms));
    }
  }
  check("しゃがみ中の体の横位置・傾き・横幅が時間で揺れない",
    worstVar < 1e-9, `最大変動=${worstVar.toFixed(4)}`);
  check("しゃがみが斜めでなくまっすぐ低く、馴れ合いで腕が動く",
    minSy >= 0.84 && maxSx <= 1.08 && rotMax < 0.01 &&
    badPose === 0 && armRange > 0.5,
    `最小sy=${minSy.toFixed(2)} 最大sx=${maxSx.toFixed(2)} 傾き最大=${rotMax.toFixed(3)}rad 腕振れ幅=${armRange.toFixed(2)}rad`);
}

// しゃがみ姿勢の実描画も時刻で動かない（前足・後足の位置）
{
  let worst = 0;
  for (const s of skins) {
    const at = (time: number) => {
      const g: any = makeGame();
      g.save.quality = "pretty";
      const rec = recorder();
      g.ctx = rec.ctx;
      g.time = time;
      g.drawCharacter(0, 0, 1, 0, s, "crouch", false, "none", "none");
      return rec.shapes
        .filter((sh) => sh.kind === "fill" && sh.style === s.cream)
        .map((sh) => centroid(sh.pts))
        .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    };
    const a = at(0.3), b = at(2.7);
    if (a.length !== b.length) { worst = 99; continue; }
    for (let i = 0; i < a.length; i++) {
      worst = Math.max(worst,
        Math.abs((a[i] as Pt)[0] - (b[i] as Pt)[0]),
        Math.abs((a[i] as Pt)[1] - (b[i] as Pt)[1]));
    }
  }
  check("しゃがみ姿勢の実描画が時刻で動かない", worst < 0.01,
    `クリーム図形の最大移動=${worst.toFixed(3)}px`);
}

// ---- 3) ペット馴れ合いはペットの種類ごとに違う ----
{
  const pets: any[] = G.PETS.filter((p: any) => p.id !== "none");
  const series = new Map<string, number[][]>();
  for (const p of pets) {
    const rows: number[][] = [];
    for (let t = 6; t <= 9.9; t += 0.1) {
      const q = G.bondChoreography("akagitsune", p.id, t).pet;
      rows.push([q.dx, q.dy, q.rot * 20, q.sx * 20, q.sy * 20,
        q.facing * 5]);
    }
    series.set(p.id, rows);
  }
  let minDist = 1e9, minPair = "";
  let stillPets = 0;
  for (const p of pets) {
    const rows = series.get(p.id) as number[][];
    const varSum = rows[0]!.map((_, k) =>
      Math.max(...rows.map((r) => r[k] as number)) -
      Math.min(...rows.map((r) => r[k] as number)))
      .reduce((a, b) => a + b, 0);
    if (varSum < 1) stillPets++;
  }
  for (let i = 0; i < pets.length; i++) {
    for (let j = i + 1; j < pets.length; j++) {
      const a = series.get(pets[i].id) as number[][];
      const b = series.get(pets[j].id) as number[][];
      let sum = 0;
      for (let k = 0; k < a.length; k++) {
        for (let c = 0; c < 6; c++) {
          const d = (a[k] as number[])[c]! - (b[k] as number[])[c]!;
          sum += d * d;
        }
      }
      const rms = Math.sqrt(sum / a.length);
      if (rms < minDist) {
        minDist = rms;
        minPair = `${pets[i].id}/${pets[j].id}`;
      }
    }
  }
  check(`ペット${pets.length}種の馴れ合いモーションが全て異なる`,
    minDist > 2 && stillPets === 0,
    `最も近い組 ${minPair} RMS=${minDist.toFixed(2)} 動かないペット=${stillPets}`);
}

coreRegression();
finish();
