// 体の厚み・馴れ合いキャラ側モーション・しゃがみ斜め・床貫通
// (2026-12-25 ユーザー判定「まだペラペラ　腕の長さはいい」
// 「馴れ合いはキャラ二モーションをつけてほしい（揺れずに）」
// 「後しゃがみが斜めに見える」「後エモートで床を貫通して
// いるように見える」)。
// 是正前の実測: 回転系 min|sx|=0.42、通常時の側面陰影なし、
// 馴れ合いのキャラ腕は無動作（armF=null固定）、しゃがみ
// rot=0.22rad斜め、エモート足元最下点は床面を最大で大きく
// 下回った（下のcheck詳細に実数値が出る）。
// ここでは実数値を直接assertする。ソース文字列は使わない。
import { G, check, finish, makeGame, coreRegression } from "./main-slice-harness.ts";

const skins: any[] = G.SKINS;
const SPIN = ["kurukuru", "ryusei-spin", "seiza-bow"];
const FLOOR = 24; // 中心から床面までの許容最下点（通常時の足裏23.8）

// drawCharacter の実寸から: 姿勢ごとの足裏ローカルy
// （脚の長さ・開き・沈み込み込み）と体の半幅。
function footLocal(pose: string): number {
  switch (pose) {
    case "crouch": return 25.8;
    case "land": return 26.3;
    case "jump": return 21.7;
    case "double": case "triple": return 16.5;
    case "glide": return 17.5;
    default: return 23.8;
  }
}
function footBottom(skin: any, p: any): number {
  const scale = skin.scale ?? 1;
  const foot = 22 + (footLocal(p.pose) - 22) * scale;
  const halfW = 16.8 * G.skeletonOf(skin.id).bodyW * scale;
  const top = 22 + 12 * scale; // 耳先までの上方向の張り出し
  const b = Math.cos(p.rot) >= 0 ? foot : top;
  const extent = Math.sqrt(
    Math.pow(halfW * Math.abs(p.sx) * Math.sin(p.rot), 2) +
    Math.pow(b * p.sy * Math.cos(p.rot), 2));
  return p.dy + extent;
}

// 1) 回転系の厚み: 横スケール下限・陰影・影
for (const id of SPIN) {
  let minAbs = 9, maxShade = 0;
  const signs = new Set<number>();
  for (const s of skins) {
    for (let i = 0; i <= 400; i++) {
      const p = G.emoteChoreography(s.id, "none", i / 400, "", id).player;
      minAbs = Math.min(minAbs, Math.abs(p.sx));
      maxShade = Math.max(maxShade, p.shade);
      signs.add(Math.sign(p.sx));
    }
  }
  check(`回転系「${id}」の体の厚み下限60%以上と陰影`,
    minAbs >= 0.6 && maxShade > 0.9 && signs.has(1) && signs.has(-1),
    `min|sx|=${minAbs.toFixed(3)} 陰影最大=${maxShade.toFixed(2)} 符号=${signs.size}種`);
}
check("回転中も地面の影が82%以上残る",
  G.emoteShadowScale(0.6) >= 0.82 && G.emoteShadowScale(1) === 1,
  `横向き影${(G.emoteShadowScale(0.6) * 100).toFixed(0)}% 正面${G.emoteShadowScale(1) * 100}%`);

// 通常時の立体感: 実描画で側面陰影（暗い半透明の楕円）が
// 体に重なって描かれること
{
  let worst = 99;
  for (const id of ["akagitsune", "midorineko", "hoshipanda", "pengin"]) {
    const g: any = makeGame();
    g.save.quality = "pretty";
    let darkSide = 0;
    const props: Record<string, any> = {};
    g.ctx = new Proxy({}, {
      get(_t, p: string) {
        if (p === "createLinearGradient" || p === "createRadialGradient")
          return () => ({ addColorStop() {} });
        if (p === "measureText") return (s: string) => ({ width: s.length * 10 });
        if (p === "fill") return () => {
          const m = /rgba\(16,20,38,([\d.]+)\)/.exec(String(props.fillStyle));
          if (m && parseFloat(m[1] as string) >= 0.16) darkSide++;
        };
        if (p in props) return props[p];
        return () => undefined;
      },
      set(_t, p: string, v: any) { props[p] = v; return true; },
    });
    g.time = 3.1;
    g.drawCharacter(0, 0, 1, 0, G.skinById(id), "idle", false, "none", "none");
    worst = Math.min(worst, darkSide);
  }
  check("通常時も体の側面陰影が描かれる", worst >= 1,
    `代表4スキンの側面陰影図形 最小=${worst}`);
}

// 2) 馴れ合い: キャラ側の腕・姿勢が時間で変わり、体の位置は揺れない
{
  let armRange = 0, dxRange = 0, footRange = 0, rotMax = 0, nullArms = 0;
  for (const s of skins) {
    for (const petId of ["hiyoko", "koneko", "kame"]) {
      const arms: number[] = [], dxs: number[] = [], feet: number[] = [];
      for (let t = 1.5; t <= 12; t += 0.1) {
        const p = G.bondChoreography(s.id, petId, t).player;
        if (p.armF === null || p.armB === null) nullArms++;
        else arms.push(p.armF, p.armB);
        dxs.push(p.dx);
        feet.push(footBottom(s, p));
        rotMax = Math.max(rotMax, Math.abs(p.rot));
      }
      armRange = Math.max(armRange, Math.max(...arms) - Math.min(...arms));
      dxRange = Math.max(dxRange, Math.max(...dxs) - Math.min(...dxs));
      footRange = Math.max(footRange, Math.max(...feet) - Math.min(...feet));
    }
  }
  check("馴れ合いでキャラ側の腕が姿勢モーションする",
    armRange > 0.5 && nullArms === 0,
    `腕角度の振れ幅=${armRange.toFixed(2)}rad 腕なしフレーム=${nullArms}`);
  check("馴れ合い中、体の位置が揺れない（横位置・足元・傾き）",
    dxRange < 1e-9 && footRange < 0.6 && rotMax < 0.01,
    `横位置変動=${dxRange.toFixed(4)} 足元変動=${footRange.toFixed(3)}px 傾き最大=${rotMax.toFixed(3)}rad`);
}

// 3) しゃがみ: 斜めでなくまっすぐ低い
{
  const p = G.crouchPosture();
  check("しゃがみが斜めでない（傾きゼロ）でまっすぐ低い",
    Math.abs(p.rot) < 0.01 && p.sy <= 0.92 && p.sy >= 0.8,
    `rot=${p.rot.toFixed(3)}rad sy=${p.sy.toFixed(2)} sx=${p.sx.toFixed(2)}`);
}

// 4) 全エモート＋あいさつ＋しゃがみ: 足元が床面より下へ沈まない
{
  const ids = ["", ...G.EMOTE_SHOP.map((d: any) => d.id)];
  let worst = -99, worstAt = "";
  for (const s of skins) {
    for (const id of ids) {
      for (let i = 0; i <= 200; i++) {
        const p = G.emoteChoreography(s.id, "hiyoko", i / 200, "", id).player;
        const b = footBottom(s, p);
        if (b > worst) { worst = b; worstAt = `${s.id}/${id || "あいさつ"} u=${(i / 200).toFixed(2)}`; }
      }
    }
    for (let t = 0; t <= 12; t += 0.1) {
      const p = G.bondChoreography(s.id, "hiyoko", t).player;
      const b = footBottom(s, p);
      if (b > worst) { worst = b; worstAt = `${s.id}/しゃがみ t=${t.toFixed(1)}`; }
    }
  }
  check("全エモートで足元が床面より下へ沈まない",
    worst <= FLOOR,
    `足元最下点の最大=${worst.toFixed(2)}px 床面=${FLOOR}px 最深=${worstAt}`);
}

// 腕の長さ・手の同寸は保つ（ユーザー判定「腕の長さはいい」）
{
  let worst = 0;
  for (const s of skins) {
    const scale = s.scale ?? 1;
    const e = G.emoteArmSize(s.id);
    const paw = G.emotePawSize(s.id);
    worst = Math.max(worst,
      Math.abs(e.len - 13 * G.skeletonOf(s.id).arm * scale),
      Math.abs(e.width - 7 * scale),
      Math.abs(paw.width - 7 * scale),
      Math.abs(paw.length - 4 * scale));
  }
  check("腕の長さと手の同寸を保つ", worst < 0.001,
    `最大ずれ=${worst.toFixed(4)}px`);
}

coreRegression();
finish();
