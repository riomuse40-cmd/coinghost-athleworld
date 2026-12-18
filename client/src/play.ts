// 遊び広場: the coin-play corner of the gathering hall —
// twenty-one skill games beside the kart race, all inside the
// one stall so the hall itself never gets denser. Every
// one is played with the hands, never by tapping alone:
// fishing is timing the strike and working the reel,
// archery is aiming at moving targets, putting is angle
// and power, bowling is aim plus a power throw into the
// pins, the crane is positioning and judging the drop,
// stacking is timing each falling block, and the maze is
// steering the ball to the goal against the clock. Coins
// buy the gear (kept through rebirth, like the garage),
// pay the entry fee, and come back as prize money scaled
// by how well the fox actually played. The main loop is
// still the tower's self-efficiency; this is side play,
// so prizes cap at a small multiple of the fee.

export type PlayKind =
  | "fishing" | "archery" | "golf"
  | "bowling" | "crane" | "stack" | "maze"
  | "speed" | "memory" | "daifugo" | "blackjack" | "reversi"
  | "poker" | "oldmaid" | "highlow" | "gomoku"
  | "slot" | "whack" | "rhythm" | "merge" | "mines";

export const PLAY_KIND_IDS: PlayKind[] = [
  "fishing", "archery", "golf", "bowling", "crane", "stack", "maze",
  "speed", "memory", "daifugo", "blackjack", "reversi",
  "poker", "oldmaid", "highlow", "gomoku",
  "slot", "whack", "rhythm", "merge", "mines",
];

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
    how: "池・川・海のどこかで釣る。浮きが沈んだ瞬間に合わせて、長押しと離しで糸の張りを保ちながら巻き取る。海は大物がいるが合わせがシビア",
  },
  {
    kind: "archery",
    name: "星的当て",
    tagline: "矢10本で的を射る",
    how: "動く的を狙って撃つ。金の的3倍・風船2倍・星は矢+1、黒い爆弾は-60点。矢印キーでも照準を動かせる",
  },
  {
    kind: "golf",
    name: "星屑パット",
    tagline: "全18コース・5打以内",
    how: "全18コースから毎回変わる。角度を決めて、長押しで強さを溜めて離して打つ。壁で跳ね返る。少ない打数ほど高得点",
  },
  {
    kind: "bowling",
    name: "星屑ボウリング",
    tagline: "3投でピンを倒す",
    how: "レーンをタップして狙いを決め、長押しで強さを溜めて離して投げる。真ん中のピンほど連鎖して倒れる",
  },
  {
    kind: "crane",
    name: "星屑クレーン",
    tagline: "3回つかんで景品を取る",
    how: "アームを左右に動かして、景品の真上で落とす。中心を掴むほど落としにくく、重い景品ほど高得点",
  },
  {
    kind: "stack",
    name: "星屑つみあげ",
    tagline: "10段つみあげる",
    how: "左右に動くブロックをタイミングよく落とす。はみ出した分は崩れて細くなる。ぴったり重なるとボーナス",
  },
  {
    kind: "speed",
    name: "スピード",
    tagline: "CPUと早出し対決",
    how: "場の2枚のどちらかと数字が1つ違いの手札をタップして出す。先に手札と山札をなくした方が勝ち",
  },
  {
    kind: "memory",
    name: "神経衰弱",
    tagline: "CPUとペア取り",
    how: "カードを2枚めくって同じ数字なら取れる。CPUと交互にめくり、多く取った方が勝ち",
  },
  {
    kind: "daifugo",
    name: "大富豪",
    tagline: "CPU2人と対戦",
    how: "場より強いカードを同じ枚数出す。8切りと革命あり。先に手札をなくせば大富豪",
  },
  {
    kind: "blackjack",
    name: "星屑ブラックジャック",
    tagline: "5回戦・21を目指す",
    how: "カードを引くか止めるか決めて21に近づける。ダブルダウンもできる。持ち点が得点になる",
  },
  {
    kind: "reversi",
    name: "星屑リバーシ",
    tagline: "6×6でCPUと対戦",
    how: "相手の石を挟んでひっくり返す。置ける場所は光る。最後に石が多い方が勝ち",
  },
  {
    kind: "maze",
    name: "星屑迷路",
    tagline: "制限時間にゴールへ",
    how: "ボールを転がして星を集めながらゴールへ。矢印キー・画面のボタン・ドラッグで動かせる。速いほど高得点",
  },
  {
    kind: "poker",
    name: "ポーカー",
    tagline: "3回戦・CPUと役勝負",
    how: "残すカードを選んで1回交換し、CPUより強い役を作る。ワンペアからロイヤルまで、役が強いほど高得点",
  },
  {
    kind: "oldmaid",
    name: "ババ抜き",
    tagline: "ジョーカーを押し付けろ",
    how: "CPUの手札から1枚引いて、同じ数字のペアを捨てる。最後にジョーカーを持っていたら負け",
  },
  {
    kind: "highlow",
    name: "ハイ＆ロー",
    tagline: "10回連続で当てろ",
    how: "次のカードが今より大きいか小さいか当てる。連続で当てるほど得点が跳ね上がる",
  },
  {
    kind: "gomoku",
    name: "五目並べ",
    tagline: "9×9でCPUと対戦",
    how: "先に自分の石を5つ並べたら勝ち。CPUの4連は止めないと負ける",
  },
  {
    kind: "slot",
    name: "星屑スロット",
    tagline: "5回まわして止める",
    how: "回るリールをタイミングよく止める。同じ絵柄が3つそろうと高得点、星がそろうと大当たり",
  },
  {
    kind: "whack",
    name: "星たたき",
    tagline: "出てきた星をたたく",
    how: "穴から出てくる星を素早くたたく。金の星は高得点、黒い爆弾をたたくと減点",
  },
  {
    kind: "rhythm",
    name: "星屑リズム",
    tagline: "落ちる星をリズムで",
    how: "4つのレーンを落ちてくる星が判定ラインに重なった瞬間に、そのレーンをタップ（D・F・J・Kキーでも可）",
  },
  {
    kind: "merge",
    name: "星屑合体",
    tagline: "同じ数字を合体させる",
    how: "矢印キーかボタンで全部のタイルを滑らせ、同じ数字同士を合体させる。大きな数字を作るほど高得点",
  },
  {
    kind: "mines",
    name: "星屑マインスイーパー",
    tagline: "地雷を避けて開ける",
    how: "数字は周りの地雷の数。地雷を踏まずに安全なマスを全部開けたらクリア。旗モードで目印も付けられる",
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
  // bowling balls: heavier, wider pin chain
  { id: "bowl-plain", kind: "bowling", name: "木のボール", desc: "広間の貸しボール", price: 0, power: 0 },
  { id: "bowl-striped", kind: "bowling", name: "縞の重球", desc: "ピンが少し連鎖しやすい", price: 2000, power: 1 },
  { id: "bowl-star", kind: "bowling", name: "星屑の重球", desc: "連鎖が広がる", price: 30000, power: 2 },
  { id: "bowl-moon", kind: "bowling", name: "月影の重球", desc: "重くて真っすぐ転がる", price: 400000, power: 3 },
  { id: "bowl-crown", kind: "bowling", name: "星冠の重球", desc: "当たれば根こそぎ倒れる", price: 5000000, power: 4 },
  // crane claws: wider grab, surer grip
  { id: "claw-plain", kind: "crane", name: "鉄のアーム", desc: "広間のアーム", price: 0, power: 0 },
  { id: "claw-rubber", kind: "crane", name: "ゴム付きアーム", desc: "少し落としにくい", price: 2000, power: 1 },
  { id: "claw-star", kind: "crane", name: "星屑アーム", desc: "掴める幅が広い", price: 30000, power: 2 },
  { id: "claw-moon", kind: "crane", name: "月影アーム", desc: "重い景品も持ち上げる", price: 400000, power: 3 },
  { id: "claw-crown", kind: "crane", name: "星冠アーム", desc: "ほぼ落とさない最高のアーム", price: 5000000, power: 4 },
  // stacking blocks: wider start, slower slide
  { id: "block-wood", kind: "stack", name: "木のブロック", desc: "広間のブロック", price: 0, power: 0 },
  { id: "block-bamboo", kind: "stack", name: "竹のブロック", desc: "動きが少しゆっくり", price: 2000, power: 1 },
  { id: "block-star", kind: "stack", name: "星屑ブロック", desc: "最初から少し幅広い", price: 30000, power: 2 },
  { id: "block-moon", kind: "stack", name: "月影ブロック", desc: "ゆっくり幅広い", price: 400000, power: 3 },
  { id: "block-crown", kind: "stack", name: "星冠ブロック", desc: "ぴったりが決まりやすい", price: 5000000, power: 4 },
  // maze balls: faster roll, more time
  { id: "maze-plain", kind: "maze", name: "木の玉", desc: "広間の貸し玉", price: 0, power: 0 },
  { id: "maze-striped", kind: "maze", name: "縞の玉", desc: "少し速く転がる", price: 2000, power: 1 },
  { id: "maze-star", kind: "maze", name: "星屑の玉", desc: "制限時間が少し長い", price: 30000, power: 2 },
  { id: "maze-moon", kind: "maze", name: "月影の玉", desc: "速くて時間も長い", price: 400000, power: 3 },
  { id: "maze-crown", kind: "maze", name: "星冠の玉", desc: "星を引き寄せる最高の玉", price: 5000000, power: 4 },
  // card decks: the better the deck, the kinder the game
  { id: "deck-speed-plain", kind: "speed", name: "普通のトランプ", desc: "広間の貸しカード", price: 0, power: 0 },
  { id: "deck-speed-striped", kind: "speed", name: "縞のトランプ", desc: "CPUが少しゆっくり", price: 2000, power: 1 },
  { id: "deck-speed-star", kind: "speed", name: "星屑トランプ", desc: "出せるカードが光る", price: 30000, power: 2 },
  { id: "deck-speed-moon", kind: "speed", name: "月影トランプ", desc: "CPUがかなりゆっくり", price: 400000, power: 3 },
  { id: "deck-speed-crown", kind: "speed", name: "星冠トランプ", desc: "手が勝手に速くなる", price: 5000000, power: 4 },
  { id: "deck-memory-plain", kind: "memory", name: "普通のトランプ", desc: "広間の貸しカード", price: 0, power: 0 },
  { id: "deck-memory-striped", kind: "memory", name: "縞のトランプ", desc: "CPUが少し忘れっぽい", price: 2000, power: 1 },
  { id: "deck-memory-star", kind: "memory", name: "星屑トランプ", desc: "CPUがよく忘れる", price: 30000, power: 2 },
  { id: "deck-memory-moon", kind: "memory", name: "月影トランプ", desc: "めくったカードが長く見える", price: 400000, power: 3 },
  { id: "deck-memory-crown", kind: "memory", name: "星冠トランプ", desc: "ペアがうっすら光る", price: 5000000, power: 4 },
  { id: "deck-daifugo-plain", kind: "daifugo", name: "普通のトランプ", desc: "広間の貸しカード", price: 0, power: 0 },
  { id: "deck-daifugo-striped", kind: "daifugo", name: "縞のトランプ", desc: "少し強い手札が来やすい", price: 2000, power: 1 },
  { id: "deck-daifugo-star", kind: "daifugo", name: "星屑トランプ", desc: "強い手札が来やすい", price: 30000, power: 2 },
  { id: "deck-daifugo-moon", kind: "daifugo", name: "月影トランプ", desc: "かなり強い手札が来やすい", price: 400000, power: 3 },
  { id: "deck-daifugo-crown", kind: "daifugo", name: "星冠トランプ", desc: "大富豪の手札が来る", price: 5000000, power: 4 },
  { id: "deck-blackjack-plain", kind: "blackjack", name: "普通のトランプ", desc: "広間の貸しカード", price: 0, power: 0 },
  { id: "deck-blackjack-striped", kind: "blackjack", name: "縞のトランプ", desc: "バースト確率が見える", price: 2000, power: 1 },
  { id: "deck-blackjack-star", kind: "blackjack", name: "星屑トランプ", desc: "おすすめ行動が見える", price: 30000, power: 2 },
  { id: "deck-blackjack-moon", kind: "blackjack", name: "月影トランプ", desc: "勝ち点が少し増える", price: 400000, power: 3 },
  { id: "deck-blackjack-crown", kind: "blackjack", name: "星冠トランプ", desc: "21がよく来る", price: 5000000, power: 4 },
  { id: "board-reversi-plain", kind: "reversi", name: "木の盤", desc: "広間の貸し盤", price: 0, power: 0 },
  { id: "board-reversi-striped", kind: "reversi", name: "縞の盤", desc: "一番多く返せる場所が光る", price: 2000, power: 1 },
  { id: "board-reversi-star", kind: "reversi", name: "星屑の盤", desc: "CPUが少し弱い", price: 30000, power: 2 },
  { id: "board-reversi-moon", kind: "reversi", name: "月影の盤", desc: "CPUがかなり弱い", price: 400000, power: 3 },
  { id: "board-reversi-crown", kind: "reversi", name: "星冠の盤", desc: "盤が勝ち筋を教えてくれる", price: 5000000, power: 4 },
  // the top shelf, one per game: a real coin sink for
  // foxes whose purse has outgrown the crown tier
  { id: "rod-god", kind: "fishing", name: "星神の釣り竿", desc: "大物しかかからない伝説の竿", price: 60000000, power: 5 },
  { id: "bow-god", kind: "archery", name: "星神の弓", desc: "矢が的へ吸い寄せられる", price: 60000000, power: 5 },
  { id: "ball-god", kind: "golf", name: "星神ボール", desc: "カップが呼んでいる", price: 60000000, power: 5 },
  { id: "bowl-god", kind: "bowling", name: "星神の重球", desc: "ピンが恐れて倒れる", price: 60000000, power: 5 },
  { id: "claw-god", kind: "crane", name: "星神アーム", desc: "掴んだら絶対に離さない", price: 60000000, power: 5 },
  { id: "block-god", kind: "stack", name: "星神ブロック", desc: "塔が自分で整う", price: 60000000, power: 5 },
  { id: "maze-god", kind: "maze", name: "星神の玉", desc: "迷路が道を開ける", price: 60000000, power: 5 },
  { id: "deck-speed-god", kind: "speed", name: "星神トランプ", desc: "CPUが置いていかれる", price: 60000000, power: 5 },
  { id: "deck-memory-god", kind: "memory", name: "星神トランプ", desc: "全部のペアが見える気がする", price: 60000000, power: 5 },
  { id: "deck-daifugo-god", kind: "daifugo", name: "星神トランプ", desc: "最初から大富豪", price: 60000000, power: 5 },
  { id: "deck-blackjack-god", kind: "blackjack", name: "星神トランプ", desc: "ディーラーが震える", price: 60000000, power: 5 },
  { id: "board-reversi-god", kind: "reversi", name: "星神の盤", desc: "全ての石が味方に見える", price: 60000000, power: 5 },
];

// gear for the newer games, same six shelves as the rest:
// free loaner, then 2千 / 3万 / 40万 / 500万 / 6000万
const GEAR_TIERS = [
  { suffix: "plain", prefix: "", price: 0 },
  { suffix: "striped", prefix: "縞の", price: 2000 },
  { suffix: "star", prefix: "星屑", price: 30000 },
  { suffix: "moon", prefix: "月影", price: 400000 },
  { suffix: "crown", prefix: "星冠", price: 5000000 },
  { suffix: "god", prefix: "星神", price: 60000000 },
] as const;
const NEW_GEAR_BASE: { kind: PlayKind; item: string; loaner: string; helps: string }[] = [
  { kind: "poker", item: "トランプ", loaner: "広間の貸しカード", helps: "残すべきカードが光り、勝ち点も増える" },
  { kind: "oldmaid", item: "トランプ", loaner: "広間の貸しカード", helps: "ジョーカーの気配が見えやすくなる" },
  { kind: "highlow", item: "トランプ", loaner: "広間の貸しカード", helps: "当たる確率が見え、連続得点も増える" },
  { kind: "gomoku", item: "碁盤", loaner: "広間の貸し盤", helps: "良い手が光り、CPUも少し弱くなる" },
  { kind: "slot", item: "スロット台", loaner: "広間の台", helps: "リールがゆっくり回り、止めやすくなる" },
  { kind: "whack", item: "星ハンマー", loaner: "広間のハンマー", helps: "時間が長くなり、金の星も増える" },
  { kind: "rhythm", item: "星太鼓", loaner: "広間の太鼓", helps: "判定が甘くなり、得点も増える" },
  { kind: "merge", item: "合体ボード", loaner: "広間のボード", helps: "大きいタイルが出やすく、得点も増える" },
  { kind: "mines", item: "探知機", loaner: "広間の探知機", helps: "地雷が減り、安全なマスも教えてくれる" },
];
for (const base of NEW_GEAR_BASE) {
  GEAR_TIERS.forEach((tier, power) => {
    PLAY_GEAR.push({
      id: `${base.kind}-${tier.suffix}`,
      kind: base.kind,
      name: power === 0 ? `普通の${base.item}` : `${tier.prefix}${base.item}`,
      desc: power === 0 ? base.loaner : base.helps,
      price: tier.price,
      power,
    });
  });
}

// The deep shelves: coin sinks for purses that have
// outgrown 無量大数 itself. Prices climb 10^24 -> 10^48 ->
// 無量大数 (10^68) -> 無量大数^2 -> ^3 -> 無量大数^4
// (10^272), one set per game, and the tag is exactly what
// leaves the purse. Power keeps helping a little more at
// every shelf; nothing here is infinite.
const HUGE_TIERS = [
  { suffix: "galaxy", label: "銀河級", price: 1e24 },
  { suffix: "cosmos", label: "宇宙級", price: 1e48 },
  { suffix: "muryo", label: "無量大数級", price: 1e68 },
  { suffix: "muryo2", label: "無量大数^2級", price: 1e136 },
  { suffix: "muryo3", label: "無量大数^3級", price: 1e204 },
  { suffix: "muryo4", label: "無量大数^4級", price: 1e272 },
] as const;
for (const def of PLAY_KINDS) {
  HUGE_TIERS.forEach((tier, i) => {
    PLAY_GEAR.push({
      id: `${def.kind}-${tier.suffix}`,
      kind: def.kind,
      name: `${tier.label}・${def.name}の道具`,
      desc: `${def.name}がもっと有利になる最高級の道具`,
      price: tier.price,
      power: 6 + i,
    });
  });
}

// Competitive plaza: every round is a match against a
// rival — another fox's best score from the online
// ranking when one exists, otherwise a CPU rival holding
// this target score. Beat the rival and the prize grows
// and the plaza rating rises; lose and it falls. The
// rating is the plaza's own ladder, separate from the
// duel arena's.
export const PLAY_RIVAL_TARGET: Record<PlayKind, number> = {
  fishing: 900, archery: 1400, golf: 600, bowling: 700,
  crane: 700, stack: 800, maze: 800, speed: 800,
  memory: 650, daifugo: 600, blackjack: 900, reversi: 650,
  poker: 800, oldmaid: 800, highlow: 650, gomoku: 800,
  slot: 800, whack: 800, rhythm: 1200, merge: 1000, mines: 800,
};

export const playLeague = (rating: number): string =>
  rating >= 2200 ? "レジェンド"
  : rating >= 2000 ? "マスター"
  : rating >= 1850 ? "ダイヤ"
  : rating >= 1700 ? "プラチナ"
  : rating >= 1600 ? "ゴールド"
  : rating >= 1500 ? "シルバー"
  : "ブロンズ";

// Elo-style swing from one match: beating a stronger
// rival (higher target relative to yours) pays more.
export function playRatingDelta(
  rating: number, rivalRating: number, outcome: "win" | "lose" | "draw",
): number {
  const expected = 1 / (1 + Math.pow(10, (rivalRating - rating) / 400));
  const actual = outcome === "win" ? 1 : outcome === "draw" ? 0.5 : 0;
  return Math.round(32 * (actual - expected));
}

export const playGearById = (id: string): PlayGearDef =>
  PLAY_GEAR.find((g) => g.id === id) ?? (PLAY_GEAR[0] as PlayGearDef);

export const defaultPlayGear = (kind: PlayKind): string =>
  (PLAY_GEAR.find((g) => g.kind === kind && g.price === 0) as PlayGearDef).id;

// Entry fees the fox can stake. The chosen fee is shown
// on the start button and exactly that amount is spent.
export const PLAY_FEES = [
  100, 10000, 1000000, 100000000, 10000000000,
  1e14, 1e20, 1e34, 1e48, 1e68, 1e136, 1e204, 1e272,
];

// Prize money: scoreRatio 0..1 (how well the round went)
// maps to 0..2.5x the fee, rounded to whole coins. A
// middling round roughly breaks even; only genuinely
// good play profits, so the tower stays the earner.
export const PLAY_MAX_MULT = 2.5;
export function playReward(fee: number, scoreRatio: number): number {
  const r = Math.max(0, Math.min(1, scoreRatio));
  return Math.round(fee * PLAY_MAX_MULT * r);
}
