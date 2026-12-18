// 遊び広場: the coin-play corner of the gathering hall —
// three skill games beside the kart race. Every one is
// played with the hands, never by tapping alone: fishing
// is timing the strike and working the reel against the
// fish's pull, archery is aiming at moving targets, and
// the putting green is reading angle and power. Coins
// buy the gear (kept through rebirth, like the garage),
// pay the entry fee, and come back as prize money scaled
// by how well the fox actually played. The main loop is
// still the tower's self-efficiency; this is side play,
// so prizes cap at a small multiple of the fee.

export type PlayKind = "fishing" | "archery" | "golf";

export interface PlayGearDef {
  id: string;
  kind: PlayKind;
  name: string;
  desc: string;
  price: number; // flat tag; the tag is what leaves the purse
  power: number; // 0..4, how much the gear helps
}

export const PLAY_KINDS: {
  kind: PlayKind;
  name: string;
  tagline: string;
  how: string;
}[] = [
  {
    kind: "fishing",
    name: "星屑釣り",
    tagline: "3匹釣り上げる",
    how: "浮きが沈んだ瞬間に合わせて、長押しと離しで糸の張りを保ちながら巻き取る。張りすぎると糸が切れる",
  },
  {
    kind: "archery",
    name: "星的当て",
    tagline: "矢10本で的を射る",
    how: "動く的を狙って撃つ。真ん中ほど高得点、金の的は大当たり。矢印キーでも照準を動かせる",
  },
  {
    kind: "golf",
    name: "星屑パット",
    tagline: "5打以内にカップイン",
    how: "角度を決めて、長押しで強さを溜めて離して打つ。壁で跳ね返る。少ない打数ほど高得点",
  },
];

export const PLAY_GEAR: PlayGearDef[] = [
  // fishing rods: wider strike window, steadier reel
  { id: "rod-wood", kind: "fishing", name: "木の釣り竿", desc: "広間の貸し竿", price: 0, power: 0 },
  { id: "rod-bamboo", kind: "fishing", name: "竹の釣り竿", desc: "合わせが少し楽になる", price: 2000, power: 1 },
  { id: "rod-star", kind: "fishing", name: "星屑の釣り竿", desc: "糸が切れにくく、大きい魚が寄る", price: 30000, power: 2 },
  { id: "rod-moon", kind: "fishing", name: "月影の釣り竿", desc: "巻き取りが速く、合わせも広い", price: 400000, power: 3 },
  { id: "rod-crown", kind: "fishing", name: "星冠の釣り竿", desc: "大物がよくかかる最高の竿", price: 5000000, power: 4 },
  // bows: bigger hit judgement, score bonus
  { id: "bow-wood", kind: "archery", name: "木の弓", desc: "広間の貸し弓", price: 0, power: 0 },
  { id: "bow-bamboo", kind: "archery", name: "竹の弓", desc: "当たり判定が少し広い", price: 2000, power: 1 },
  { id: "bow-star", kind: "archery", name: "星屑の弓", desc: "得点が少し増える", price: 30000, power: 2 },
  { id: "bow-moon", kind: "archery", name: "月影の弓", desc: "当たり判定が広く得点も増える", price: 400000, power: 3 },
  { id: "bow-crown", kind: "archery", name: "星冠の弓", desc: "真ん中を射抜く最高の弓", price: 5000000, power: 4 },
  // balls: wider cup capture, calmer roll
  { id: "ball-plain", kind: "golf", name: "白いボール", desc: "広間の貸しボール", price: 0, power: 0 },
  { id: "ball-striped", kind: "golf", name: "縞のボール", desc: "カップに少し入りやすい", price: 2000, power: 1 },
  { id: "ball-star", kind: "golf", name: "星屑ボール", desc: "転がりが安定する", price: 30000, power: 2 },
  { id: "ball-moon", kind: "golf", name: "月影ボール", desc: "カップにかなり入りやすい", price: 400000, power: 3 },
  { id: "ball-crown", kind: "golf", name: "星冠ボール", desc: "吸い込まれるように入る", price: 5000000, power: 4 },
];

export const playGearById = (id: string): PlayGearDef =>
  PLAY_GEAR.find((g) => g.id === id) ?? (PLAY_GEAR[0] as PlayGearDef);

export const defaultPlayGear = (kind: PlayKind): string =>
  (PLAY_GEAR.find((g) => g.kind === kind && g.price === 0) as PlayGearDef).id;

// Entry fees the fox can stake. The chosen fee is shown
// on the start button and exactly that amount is spent.
export const PLAY_FEES = [100, 10000, 1000000, 100000000];

// Prize money: scoreRatio 0..1 (how well the round went)
// maps to 0..2.5x the fee, rounded to whole coins. A
// middling round roughly breaks even; only genuinely
// good play profits, so the tower stays the earner.
export const PLAY_MAX_MULT = 2.5;
export function playReward(fee: number, scoreRatio: number): number {
  const r = Math.max(0, Math.min(1, scoreRatio));
  return Math.round(fee * PLAY_MAX_MULT * r);
}
