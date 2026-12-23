// 低画質モーション削減＋手触り演出 measurement over the
// shipped helpers in client/src/game.ts:
// - 軽量・パフォーマンス: additional character motion 0,
//   reward spectacle pieces 0, popup text stays large
// - きれい/きれいMAX: resolution never drops (4K native,
//   pretty supersamples), motion full
// - dynamic SE pitch rises with combo, capped
// - floating-text popup pool reuses objects, bounded
// - digit/unit crossing detection for the purse
import * as game from "../client/src/game";

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? ` ${detail}` : ""}`);
  if (!ok) failures++;
}
const g = game as Record<string, unknown>;

// --- low quality: no additional motion, text stays large
const poseMotionScale = g.poseMotionScale as
  ((q: string, shed?: boolean) => number) | undefined;
check("poseMotionScale が存在する", typeof poseMotionScale === "function");
if (poseMotionScale) {
  check("パフォーマンスの追加モーション0", poseMotionScale("performance") === 0);
  check("軽量の追加モーション0", poseMotionScale("light") === 0);
  check("自動が落ちたら追加モーション0", poseMotionScale("auto", true) === 0);
  check("普通はモーションあり", poseMotionScale("normal") > 0);
  check("きれいMAXはモーション全開", poseMotionScale("pretty") === 1);
}
for (const q of ["performance", "light"] as const) {
  const s = game.rewardSpectacle(q, { fourK: true });
  check(`${q} 報酬演出の追加ピース0（4Kでも）`,
    s.coins === 0 && s.rings === 0 && s.stars === 0);
}
const popupTextScale = g.popupTextScale as
  ((q: string) => number) | undefined;
check("popupTextScale が存在する", typeof popupTextScale === "function");
if (popupTextScale) {
  check("パフォーマンスの文字は最大",
    popupTextScale("performance") >= popupTextScale("pretty"));
  check("軽量の文字はきれいMAX以上",
    popupTextScale("light") >= popupTextScale("pretty"));
}

// --- pretty / 4K resolution never drops
const prettyDpr = game.renderDprFor("pretty", 1920, 1080, 1, 1, 1, false);
check("きれいMAXは等倍以上", prettyDpr >= 1, `dpr=${prettyDpr}`);
const fourKDpr = game.renderDprFor("performance", 3840, 2160, 1, 0.5, 0.5, true);
check("4Kは軽量側でもネイティブ解像度", fourKDpr === 1, `dpr=${fourKDpr}`);
const fourKPretty = game.renderDprFor("pretty", 3840, 2160, 1, 1, 1, false);
check("4KきれいMAXはネイティブ以上", fourKPretty >= 1, `dpr=${fourKPretty}`);

// --- dynamic SE: pitch rises with combo, capped
const comboPitchMul = g.comboPitchMul as
  ((combo: number) => number) | undefined;
check("comboPitchMul が存在する", typeof comboPitchMul === "function");
if (comboPitchMul) {
  check("コンボ0は等倍", comboPitchMul(0) === 1);
  check("コンボで音程が上がる",
    comboPitchMul(4) > comboPitchMul(2) &&
    comboPitchMul(2) > comboPitchMul(0));
  check("音程上昇に上限がある",
    comboPitchMul(100) === comboPitchMul(12) && comboPitchMul(12) <= 2.01);
}

// --- popup pool: reuse, bounded allocation
const PopupPool = g.PopupPool as (new () => {
  acquire(): object; release(p: object): void; allocated: number;
}) | undefined;
check("PopupPool が存在する", typeof PopupPool === "function");
if (PopupPool) {
  const pool = new PopupPool();
  const held: object[] = [];
  for (let i = 0; i < 6; i++) held.push(pool.acquire());
  for (const p of held) pool.release(p);
  const again = pool.acquire();
  check("プールは解放済みを再利用する", held.includes(again));
  for (let i = 0; i < 200; i++) {
    const p = pool.acquire();
    pool.release(p);
  }
  check("プールの確保数は有界", pool.allocated <= 8,
    `allocated=${pool.allocated}`);
}

// --- digit / unit crossing
const digitCrossingLabel = g.digitCrossingLabel as
  ((prevLog: number, nextLog: number) => string | null) | undefined;
check("digitCrossingLabel が存在する",
  typeof digitCrossingLabel === "function");
if (digitCrossingLabel) {
  check("万を跨ぐ", digitCrossingLabel(3.9, 4.1) === "万");
  check("億を跨ぐ", digitCrossingLabel(7.5, 8.2) === "億");
  check("兆を跨ぐ", digitCrossingLabel(11.9, 12.0) === "兆");
  check("跨がなければなし", digitCrossingLabel(5.1, 5.9) === null);
  check("減ったときはなし", digitCrossingLabel(8.2, 7.5) === null);
}

console.log(failures === 0 ? "ALL PASS" : `${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
