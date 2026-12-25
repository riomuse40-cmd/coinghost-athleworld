// エモートのモーション差別化と名前一致 (2026-12-25):
// 全購入エモートが名前どおりの行動をし、腕の姿勢まで含めて
// 互いに見分けが付くことを直接条件で固定する。
// 是正前は腕の姿勢チャンネルが無く、回転系が全部「後ろ回転＋跳躍」
// に見え、手招き・肩すくめ・両手を広げるが体幹の揺れだけだった。
import { readFileSync, readdirSync } from "node:fs";
import { G, check, finish, makeGame, coreRegression, step } from "./main-slice-harness.ts";

const TAU = Math.PI * 2;
const frame = (id: string, t: number) =>
  G.emoteChoreography("akagitsune", "none", t, "", id).player;
const samples = (id: string) =>
  Array.from({ length: 41 }, (_, i) => frame(id, i / 40));
const maxOf = (id: string, f: (p: any) => number) =>
  Math.max(...samples(id).map(f));
const minOf = (id: string, f: (p: any) => number) =>
  Math.min(...samples(id).map(f));

// 名前は普通の言葉（ローマ字・指示語なし）
for (const d of G.EMOTE_SHOP) {
  check(`名前が普通「${d.name}」`,
    !/[a-zA-Z]/.test(d.name + d.desc) &&
    !/(これ|それ|あれ|この|あの)/.test(d.name) && !/その(?!場)/.test(d.name),
    d.desc);
}
// 腕の姿勢チャンネルが全エモートにある
for (const d of G.EMOTE_SHOP) {
  const p = frame(d.id, 0.5);
  check(`腕の姿勢「${d.name}」`,
    typeof p.armF === "number" && typeof p.armB === "number",
    `armF=${p.armF} armB=${p.armB}`);
}
// 手招き: 前へ少し出て、前腕がくいくい動く。跳ばない・回らない
check("手招きは前腕が招く",
  maxOf("beckon", (p) => p.armF) - minOf("beckon", (p) => p.armF) > 0.7 &&
  minOf("beckon", (p) => p.dy) > -26 &&
  maxOf("beckon", (p) => Math.abs(p.rot)) < 0.45 &&
  maxOf("beckon", (p) => p.dx) > 18,
  `arm振幅${(maxOf("beckon", (p) => p.armF) - minOf("beckon", (p) => p.armF)).toFixed(2)} dy最小${minOf("beckon", (p) => p.dy).toFixed(0)}`);
// 肩すくめ: その場で両腕を横へ開いてすくめる。跳ばない・移動しない
check("肩すくめは両腕を開いてその場",
  maxOf("shrug-dance", (p) => Math.abs(p.dx)) < 10 &&
  minOf("shrug-dance", (p) => p.dy) > -16 &&
  frame("shrug-dance", 0.5).armF < -0.35 && frame("shrug-dance", 0.5).armF > -1.1 &&
  frame("shrug-dance", 0.5).armB < -2.0,
  `dx最大${maxOf("shrug-dance", (p) => Math.abs(p.dx)).toFixed(0)} armF${frame("shrug-dance", 0.5).armF?.toFixed(2)} armB${frame("shrug-dance", 0.5).armB?.toFixed(2)}`);
// 高く跳ぶ: その場で一番高く、両腕を真上へ
check("高く跳ぶは最高到達と両腕真上",
  minOf("doya-hop", (p) => p.dy) < -120 &&
  maxOf("doya-hop", (p) => Math.abs(p.dx)) < 8 &&
  frame("doya-hop", 0.5).armF < -1.25 && frame("doya-hop", 0.5).armB < -1.25,
  `dy最小${minOf("doya-hop", (p) => p.dy).toFixed(0)}`);
// 回って跳ぶ: 横へ跳びながら一回転（後ろ回転が1回ぶん）
check("回って跳ぶは横跳び一回転",
  maxOf("hoshi-jump", (p) => Math.abs(p.dx)) > 40 &&
  maxOf("hoshi-jump", (p) => p.rot) > TAU * 0.85 &&
  maxOf("hoshi-jump", (p) => p.rot) < TAU * 1.25,
  `rot最大${maxOf("hoshi-jump", (p) => p.rot).toFixed(2)}`);
// その場で回る: 縦軸回転（sxが細くなって向きが反転する）。後ろ回転しない
check("その場で回るは縦軸回転",
  minOf("kurukuru", (p) => p.sx) < 0.35 &&
  maxOf("kurukuru", (p) => Math.abs(p.rot)) < 0.4 &&
  maxOf("kurukuru", (p) => Math.abs(p.dx)) < 10 &&
  minOf("kurukuru", (p) => p.dy) > -30,
  `sx最小${minOf("kurukuru", (p) => p.sx).toFixed(2)} rot最大${maxOf("kurukuru", (p) => Math.abs(p.rot)).toFixed(2)}`);
// 深いおじぎ: 深く倒れて保持、腕は下、跳ばない
check("深いおじぎは深く保持",
  frame("ojigi", 0.5).rot > 0.95 && frame("ojigi", 0.35).rot > 0.8 &&
  minOf("ojigi", (p) => p.dy) > -6 &&
  Math.abs(frame("ojigi", 0.5).armF - Math.PI / 2) < 0.6,
  `rot中間${frame("ojigi", 0.5).rot.toFixed(2)}`);
// 両手を広げて跳ぶ: 両腕を大きく開いて跳ねる、横幅が広い
check("両手を広げて跳ぶは開いた両腕",
  frame("hanabi-dance", 0.42).armF < -0.7 && frame("hanabi-dance", 0.42).armF > -1.5 &&
  frame("hanabi-dance", 0.42).armB < -1.7 &&
  minOf("hanabi-dance", (p) => p.dy) < -70 &&
  maxOf("hanabi-dance", (p) => p.sx) > 1.25,
  `armF${frame("hanabi-dance", 0.42).armF?.toFixed(2)} armB${frame("hanabi-dance", 0.42).armB?.toFixed(2)}`);
// 円を描いて回る: 横と縦の両方に大きく動き、向きが反転する
check("円を描いて回るは円軌道",
  maxOf("tsuki-waltz", (p) => p.dx) - minOf("tsuki-waltz", (p) => p.dx) > 110 &&
  minOf("tsuki-waltz", (p) => p.dy) < -45 &&
  samples("tsuki-waltz").some((p) => p.flip) &&
  samples("tsuki-waltz").some((p) => !p.flip),
  `dx幅${(maxOf("tsuki-waltz", (p) => p.dx) - minOf("tsuki-waltz", (p) => p.dx)).toFixed(0)}`);
// 速く回って跳ぶ: 縦軸で速く回りながら高く跳ぶ
check("速く回って跳ぶは縦軸高速＋跳躍",
  minOf("ryusei-spin", (p) => p.sx) < 0.35 &&
  minOf("ryusei-spin", (p) => p.dy) < -75 &&
  maxOf("ryusei-spin", (p) => Math.abs(p.rot)) < 0.5,
  `sx最小${minOf("ryusei-spin", (p) => p.sx).toFixed(2)} dy最小${minOf("ryusei-spin", (p) => p.dy).toFixed(0)}`);
// 回っておじぎ: 前半は縦軸回転、後半は深いおじぎ保持
check("回っておじぎは回転のちおじぎ",
  Math.min(...samples("seiza-bow").slice(0, 16).map((p) => p.sx)) < 0.4 &&
  frame("seiza-bow", 0.72).rot > 0.85,
  `後半rot${frame("seiza-bow", 0.72).rot.toFixed(2)}`);
// 大きく舞う: 大きく横へ舞い上がり、腕が交互にうねる
check("大きく舞うは大軌道と腕のうねり",
  maxOf("ginga-finale", (p) => Math.abs(p.dx)) > 60 &&
  minOf("ginga-finale", (p) => p.dy) < -70 &&
  maxOf("ginga-finale", (p) => p.armF) - minOf("ginga-finale", (p) => p.armF) > 1.6,
  `dx最大${maxOf("ginga-finale", (p) => Math.abs(p.dx)).toFixed(0)}`);
// 全ペアが姿勢列として十分離れている（腕込み）
const vec = (id: string) => [0.2, 0.35, 0.5, 0.65, 0.8].flatMap((t) => {
  const p = frame(id, t);
  return [p.dx / 40, p.dy / 40, Math.sin(p.rot), Math.cos(p.rot),
    p.sx, p.sy, Math.sin(p.armF ?? 9), Math.cos(p.armF ?? 9),
    Math.sin(p.armB ?? 9), Math.cos(p.armB ?? 9)];
});
let minDist = Infinity; let minPair = "";
for (let i = 0; i < G.EMOTE_SHOP.length; i++)
  for (let j = i + 1; j < G.EMOTE_SHOP.length; j++) {
    const a = vec(G.EMOTE_SHOP[i].id), b = vec(G.EMOTE_SHOP[j].id);
    const d = Math.hypot(...a.map((v, k) => v - (b[k] as number)));
    if (d < minDist) { minDist = d; minPair = `${G.EMOTE_SHOP[i].name}/${G.EMOTE_SHOP[j].name}`; }
  }
check("全ペアの姿勢列が離れている", minDist > 1.1, `最小${minDist.toFixed(2)} ${minPair}`);

// 店で購入→ロッカー装備→再生→もう1回。所持は減らない
const g = makeGame([]);
g.save.coins = 999_000_000;
const target = G.EMOTE_SHOP[0];
check("店で購入", g.buyEmote(target.id) && g.save.ownedEmotes.includes(target.id), target.name);
check("ロッカー枠へ装備", g.setEmoteSlot(2, target.id) && g.save.emoteSlots[2] === target.id, "");
let sent = "";
g.cb = { ...g.cb, onEmote: (t: string) => { sent = t; } };
g.emoteT = 99;
check("プレイ中再生", g.playEmoteById(target.id) && g.emoteActive, `sent=${JSON.stringify(sent)}`);
check("吹き出しにローマ字名なし", !/[a-zA-Zぁ-んァ-ヶ一-龠]/.test(sent.replace(/^\u0001/, "") === target.id ? "" : sent), JSON.stringify(sent));
g.emoteT = 99;
check("もう1回再生", g.playEmoteById(target.id) && g.emoteActive, "");
check("所持数が減らない", g.save.ownedEmotes.length === 1, JSON.stringify(g.save.ownedEmotes));
// 移動後にローマ字名が残らない: 移動入力後も表示用エモート文字列は空
for (let i = 0; i < 30; i++) step(g, { right: true });
check("移動後に名前表示が残らない", (g.ownEmote ?? "") === "", JSON.stringify(g.ownEmote));
// いつものあいさつは装備中エモートではなく挨拶を再生する
const app = readFileSync("client/src/App.tsx", "utf8");
check("あいさつボタンが挨拶を再生", app.includes("playGreeting"), "");
// 新規状態で未開放要素が出ない
const fresh = makeGame([]);
const hud = fresh.hudState ? fresh.hudState() : null;
check("新規で決闘・試し跳び未開放",
  !fresh.save.duelFoundEver && !fresh.practiceUnlocked(),
  `duelFoundEver=${fresh.save.duelFoundEver} practice=${fresh.practiceUnlocked()}`);
check("新規で転生未開放", !fresh.save.rebirthUnlockedEver && fresh.save.rebirths === 0, "");
const srcAll = readdirSync("client/src")
  .filter((f) => /\.(ts|tsx)$/.test(f))
  .map((f) => readFileSync(`client/src/${f}`, "utf8")).join("\n");
check("月夜の配達便が出ない", !srcAll.includes("月夜の配達便"), "");
void hud;
coreRegression();
finish();
