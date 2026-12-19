// 遊び広場: the coin-play corner of the gathering hall —
// fifty-three coin games beside the kart race, all inside the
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
  | "slot" | "whack" | "rhythm" | "merge" | "mines"
  | "breakout" | "snake" | "blocks" | "match3" | "darts"
  | "pong" | "shooting" | "math" | "dice"
  | "autoslot" | "pachinko" | "roulette" | "horserace"
  | "wheel" | "pusher" | "scratch" | "bingo"
  | "defense" | "boss" | "danmaku" | "sniper" | "slash"
  | "connect4" | "airhockey" | "baseball" | "soccerpk"
  | "boxing" | "billiards" | "ski" | "hitblow"
  | "crash" | "tightrope";

export const PLAY_KIND_IDS: PlayKind[] = [
  "fishing", "archery", "golf", "bowling", "crane", "stack", "maze",
  "speed", "memory", "daifugo", "blackjack", "reversi",
  "poker", "oldmaid", "highlow", "gomoku",
  "slot", "whack", "rhythm", "merge", "mines",
  "breakout", "snake", "blocks", "match3", "darts",
  "pong", "shooting", "math", "dice",
  "autoslot", "pachinko", "roulette", "horserace",
  "wheel", "pusher", "scratch", "bingo",
  "defense", "boss", "danmaku", "sniper", "slash",
  "connect4", "airhockey", "baseball", "soccerpk",
  "boxing", "billiards", "ski", "hitblow",
  "crash", "tightrope",
];

// Category shelves so fifty-three games stay browsable without
// a wall of tabs: the plaza filters by these, the hall
// itself never gets denser.
// Quality gate (user 2026-12-19: 単作で売れるレベルのもの
// だけ公開): only these plaza games are published. The
// rest stay in code, unpublished, until each is remade to
// standalone standard — a long list of thin games read as
// クソゲー no matter how many there were.
export const PLAY_PUBLISHED: ReadonlySet<PlayKind> = new Set([
  "defense", "boss", "danmaku",
  "airhockey", "billiards",
  "fishing", "golf", "bowling", "archery",
  "speed", "daifugo", "memory",
  "reversi", "gomoku",
  "breakout", "snake", "blocks", "match3", "merge", "mines",
  "rhythm",
  // remade 2026-12-19 (guide lines, combo/ramp feedback,
  // remaining-count and win-line displays) and re-published
  "baseball", "soccerpk", "crane", "stack",
  "darts", "maze", "pong", "whack",
  // second remake wave: connect4 win-line + threat
  // warning; boxing/ski/hitblow/sniper/slash/highlow
  // already carry combo, particles and CPU reads
  "connect4", "boxing", "ski", "hitblow",
  "sniper", "slash", "highlow",
  // third wave: oldmaid/shooting/math/tightrope remade
  // with progress bars, combo and wind reads
  "oldmaid", "shooting", "math", "tightrope",
]);

export const PLAY_CATEGORIES = [
  { id: "all", name: "全部" },
  { id: "pve", name: "PVE" },
  { id: "versus", name: "対戦" },
  { id: "action", name: "アクション" },
  { id: "card", name: "カード" },
  { id: "board", name: "盤上・パズル" },
  { id: "skill", name: "腕試し" },
] as const;
export type PlayCategoryId = (typeof PLAY_CATEGORIES)[number]["id"];
export const PLAY_CATEGORY: Record<PlayKind, Exclude<PlayCategoryId, "all"> | "gamble"> = {
  fishing: "skill", archery: "skill", golf: "skill",
  bowling: "skill", crane: "skill", stack: "skill", maze: "action",
  speed: "card", memory: "card", daifugo: "card",
  blackjack: "gamble", reversi: "board", poker: "gamble",
  oldmaid: "card", highlow: "gamble", gomoku: "board",
  slot: "gamble", whack: "action", rhythm: "action",
  merge: "board", mines: "board",
  breakout: "action", snake: "action", blocks: "board",
  match3: "board", darts: "skill", pong: "action",
  shooting: "action", math: "skill", dice: "gamble",
  autoslot: "gamble", pachinko: "gamble",
  roulette: "gamble", horserace: "gamble",
  wheel: "gamble", pusher: "gamble",
  scratch: "gamble", bingo: "gamble",
  defense: "pve", boss: "pve", danmaku: "pve",
  sniper: "pve", slash: "pve",
  connect4: "versus", airhockey: "versus",
  baseball: "versus", soccerpk: "versus",
  boxing: "versus", billiards: "versus",
  ski: "versus", hitblow: "versus",
  crash: "gamble", tightrope: "skill",
};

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
    kind: "autoslot",
    name: "オートスロット",
    tagline: "自動で回して大当たり",
    how: "参加費が持ち点1000点になる。賭け点を決めて回す（オートで自動回転もできる）。5ラインで絵柄がそろうと配当、777は50倍。精算したときの持ち点が得点",
  },
  {
    kind: "pachinko",
    name: "星屑パチンコ",
    tagline: "オート発射・大当たり",
    how: "持ち玉を自動で発射して釘の間を落とす。入賞口で得点（真ん中30点・横10点）、真ん中に入ると大当たり抽選で大当たり中は得点が跳ねる。玉は入賞しても戻らないから、持ち玉がなくなるか精算で終了。精算目安は得点÷1400倍",
  },
  {
    kind: "roulette",
    name: "星屑ルーレット",
    tagline: "赤黒・数字に賭ける",
    how: "持ち点1000点で、赤/黒・偶数/奇数・1〜18/19〜36・数字に賭けて回す。数字は1〜36だけで0はない。オートで繰り返しもできる。赤黒などは2.3倍、数字が当たれば42倍。精算時の持ち点が得点",
  },
  {
    kind: "horserace",
    name: "星屑競馬",
    tagline: "狐レースに賭ける",
    how: "持ち点1000点で、6頭の狐のどれが勝つか賭ける。人気のない狐ほど配当が大きい。オートで次レースも回せる。精算時の持ち点が得点",
  },
  {
    kind: "wheel",
    name: "星屑ラッキーホイール",
    tagline: "回して12倍を狙え",
    how: "持ち点1000点で賭けて大きな円盤を回す。オートで繰り返しもできる。最大12倍マスに止まれば大当たり。精算時の持ち点が得点",
  },
  {
    kind: "pusher",
    name: "星屑コイン落とし",
    tagline: "コインを押して落とせ",
    how: "コインを落として山を押し、手前から落とすと得点。金のコインは150点。オート投入もできる。持ちコインがなくなるか精算で終了",
  },
  {
    kind: "scratch",
    name: "星屑スクラッチ",
    tagline: "削ってそろえて大当たり",
    how: "持ち点でくじを買って9マスを削る。同じ絵柄が3つそろうと配当、7がそろうと15倍。オートで買い続けもできる",
  },
  {
    kind: "bingo",
    name: "星屑ビンゴ",
    tagline: "数字をそろえて配当",
    how: "持ち点でカードを買い、数字が自動で抽選される。縦横斜めがそろうたび配当、全部そろうと大当たり。オートで次のカードも買える",
  },
  {
    kind: "defense",
    name: "星屑防衛戦",
    tagline: "武器で城を守れ",
    how: "持っている武器で、城に迫るモンスターを撃ち倒す。武器は切り替えられる。60秒守り切れ",
  },
  {
    kind: "boss",
    name: "星屑ボス討伐",
    tagline: "巨大ボスを撃ち倒せ",
    how: "持っている武器で巨大ボスを撃ち、弾幕をよけながら体力を削る。倒せば大得点",
  },
  {
    kind: "danmaku",
    name: "星屑弾幕サバイバル",
    tagline: "弾をよけて撃ち落とせ",
    how: "自機を動かして弾をよけ、武器で敵を撃ち落とす。60秒生き残れ",
  },
  {
    kind: "sniper",
    name: "星屑狙撃ミッション",
    tagline: "的を正確に撃ち抜け",
    how: "出てくる的をタップして撃つ。真ん中ほど高得点。弾がなくなったらリロード",
  },
  {
    kind: "slash",
    name: "星屑剣戟アリーナ",
    tagline: "剣でモンスターを斬れ",
    how: "左右から迫るモンスターが剣の届く範囲に入ったら、その方向を斬る。連続で斬るほど高得点",
  },
  {
    kind: "connect4",
    name: "星屑四目並べ",
    tagline: "CPUと先読み対決",
    how: "列をタップして石を落とし、先に縦横斜めどれか4つ並べたら勝ち。CPUは数手先まで読んでくる。勝ちが早いほど高得点",
  },
  {
    kind: "airhockey",
    name: "星屑エアホッケー",
    tagline: "CPUと先に5点",
    how: "下半分のマレットをドラッグ（矢印キーでも可）してパックを打ち返す。上のゴールに入れれば得点、先に5点で勝ち。速く打つほど鋭く飛ぶ",
  },
  {
    kind: "baseball",
    name: "星屑バッティング",
    tagline: "10球・投手と読み合い",
    how: "投手は直球・変化球・緩い球を投げ分ける。左・中・右の狙いを決めてスイング。何ms早い・遅いか教えてくれる。芯を食えばホームラン",
  },
  {
    kind: "soccerpk",
    name: "星屑PK対決",
    tagline: "8本・キーパーは学習する",
    how: "ゴールの狙う場所をタップして、パワーメーターを止めて蹴る。隅ほど高得点だが外しやすい。キーパーが警戒している方向も表示される",
  },
  {
    kind: "boxing",
    name: "星屑ボクシング",
    tagline: "よけてカウンター",
    how: "相手の拳が光ったら反対側へよける（←→キーでも可）。よけた直後が反撃のチャンス。60秒以内にKOするか、与えたダメージで勝負",
  },
  {
    kind: "billiards",
    name: "星屑ビリヤード",
    tagline: "10ショットで落とせ",
    how: "台をドラッグして狙いと強さを決め、離して撞く。色玉をポケットに落とすと得点、白玉を落とすと減点。全部落とせばボーナス",
  },
  {
    kind: "ski",
    name: "星屑スラローム",
    tagline: "30門をくぐり抜け",
    how: "ドラッグか←→キーで滑り、赤と青の門の間をくぐる。だんだん速くなる。門を外すと減点、全部くぐれば完走ボーナス",
  },
  {
    kind: "hitblow",
    name: "星屑数当て対決",
    tagline: "CPUより先に当てろ",
    how: "重ならない4桁の数字を当てる。位置も数字も合えばヒット、数字だけ合えばブロー。CPUも同時にあなたの数字を当てに来るので、先に当てた方が勝ち",
  },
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
    how: "アームを左右に動かして、景品の真上で落とす。落下ガイドと真上の印が出る。中心を掴むほど落としにくく、重い景品ほど高得点",
  },
  {
    kind: "stack",
    name: "星屑つみあげ",
    tagline: "10段つみあげる",
    how: "左右に動くブロックをタイミングよく落とす。はみ出した分は崩れて細くなる。ぴったりを続けるとコンボボーナスで幅も戻る",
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
    how: "ボールを転がして星を集めながらゴールへ。配置は毎回変わる。矢印キー・画面のボタン・ドラッグで動かせる。速いほど高得点",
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
    how: "穴から出てくる星を素早くたたく。最大3つ同時に出て、逃がすとコンボ終了。金の星は高得点、黒い爆弾は減点",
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
  {
    kind: "breakout",
    name: "星屑ブロック崩し",
    tagline: "60秒で全部崩せ",
    how: "バーを左右に動かしてボールを跳ね返し、上のブロックを崩す。バーの端で返すと角度が変わる。全部崩すと次の面",
  },
  {
    kind: "snake",
    name: "星屑スネーク",
    tagline: "星を食べて長くなれ",
    how: "矢印キーかボタンでヘビを操り、星を食べて伸びる。壁と自分の体に当たったら終わり。長く生きるほど高得点",
  },
  {
    kind: "blocks",
    name: "星屑ブロック落とし",
    tagline: "横一列そろえて消す",
    how: "落ちてくるブロックを左右・回転・落下で積み、横一列をそろえて消す。まとめて消すほど高得点",
  },
  {
    kind: "match3",
    name: "星屑宝石そろえ",
    tagline: "60秒で宝石をそろえる",
    how: "隣の宝石と入れ替えて、同じ色を3つ以上そろえて消す。連鎖するほど得点が跳ね上がる",
  },
  {
    kind: "darts",
    name: "星屑ダーツ",
    tagline: "ダーツ10本・真ん中狙い",
    how: "照準がぐるぐる動く。真ん中に重なった瞬間にタップして投げる。投げるほど照準が速くなり、100点以上を続けるとボーナス",
  },
  {
    kind: "pong",
    name: "星屑卓球",
    tagline: "CPUと打ち合い",
    how: "ラケットを上下に動かしてボールを打ち返す。CPUの裏をかいて先に7点取れ。ラケットの端で返すと鋭く曲がる",
  },
  {
    kind: "shooting",
    name: "星屑シューティング",
    tagline: "45秒で敵を撃ち落とせ",
    how: "自機を左右に動かして、降ってくる敵を撃つ。撃ち漏らすとライフが減る。金の敵は高得点",
  },
  {
    kind: "math",
    name: "星屑計算バトル",
    tagline: "10問・速く正確に",
    how: "計算問題の答えを4択から選ぶ。速く正解するほど高得点、連続正解でボーナス。だんだん難しくなる",
  },
  {
    kind: "crash",
    name: "星屑クラッシュ",
    tagline: "墜落前に降りろ",
    how: "参加費が持ち点1000点になる。賭け点を決めて星のロケットを打ち上げると倍率が跳ね上がる。墜落する前に降りれば倍率ぶん増え、墜落すれば賭け点は消える。自動で降りる倍率も決められる。還元率は約108%。精算したときの持ち点が得点",
  },
  {
    kind: "tightrope",
    name: "狐の綱渡り",
    tagline: "風に耐えて遠くへ",
    how: "塔と塔のあいだの綱を渡る。←→（または左右ボタン長押し）で体の傾きを押し戻し、突風に耐えながら星を集める。1mで10点、星1個で100点。傾きすぎると落ちて終わり",
  },
  {
    kind: "dice",
    name: "星屑ダイスポーカー",
    tagline: "5回戦・役を作れ",
    how: "サイコロ5個を振り、残す目を選んで2回まで振り直す。同じ目をそろえるほど強い役で高得点",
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
  { kind: "breakout", item: "バー", loaner: "広間のバー", helps: "バーが長くなり、ボールも少しゆっくり" },
  { kind: "snake", item: "星ヘビ", loaner: "広間のヘビ", helps: "星が増え、得点も少し増える" },
  { kind: "blocks", item: "落下ボード", loaner: "広間のボード", helps: "落下がゆっくりになり、消した得点も増える" },
  { kind: "match3", item: "宝石盤", loaner: "広間の宝石盤", helps: "時間が長くなり、連鎖の得点も増える" },
  { kind: "darts", item: "ダーツ", loaner: "広間のダーツ", helps: "照準の動きがゆっくりになり、真ん中の得点も増える" },
  { kind: "pong", item: "ラケット", loaner: "広間のラケット", helps: "ラケットが長くなり、CPUも少し弱くなる" },
  { kind: "shooting", item: "星戦闘機", loaner: "広間の戦闘機", helps: "弾が増え、ライフも少し増える" },
  { kind: "math", item: "計算ドリル", loaner: "広間のドリル", helps: "考える時間が長くなり、得点も増える" },
  { kind: "dice", item: "サイコロ", loaner: "広間のサイコロ", helps: "振り直しが増え、役の得点も増える" },
  { kind: "autoslot", item: "スロット台", loaner: "広間の台", helps: "配当が増え、大当たりも出やすくなる" },
  { kind: "pachinko", item: "パチンコ台", loaner: "広間の台", helps: "持ち玉が増え、大当たりも出やすくなる" },
  { kind: "roulette", item: "ルーレット盤", loaner: "広間の盤", helps: "配当が少し増える" },
  { kind: "horserace", item: "競馬新聞", loaner: "広間の新聞", helps: "配当が少し増える" },
  { kind: "wheel", item: "ラッキー円盤", loaner: "広間の円盤", helps: "配当が増え、大当たりマスも増える" },
  { kind: "pusher", item: "コイン台", loaner: "広間の台", helps: "持ちコインが増え、押し出しも強くなる" },
  { kind: "scratch", item: "スクラッチくじ", loaner: "広間のくじ", helps: "配当が増え、当たりくじも増える" },
  { kind: "bingo", item: "ビンゴカード", loaner: "広間のカード", helps: "抽選が速くなり、配当も増える" },
  { kind: "defense", item: "防衛装備", loaner: "広間の装備", helps: "武器の威力と城の体力が上がる" },
  { kind: "boss", item: "討伐装備", loaner: "広間の装備", helps: "武器の威力と自分の体力が上がる" },
  { kind: "danmaku", item: "弾幕装備", loaner: "広間の装備", helps: "武器の威力とライフが上がる" },
  { kind: "sniper", item: "狙撃スコープ", loaner: "広間のスコープ", helps: "弾が増え、得点も増える" },
  { kind: "slash", item: "星屑の剣", loaner: "広間の剣", helps: "剣の威力と制限時間が上がる" },
  { kind: "connect4", item: "四目盤", loaner: "広間の盤", helps: "良い列が光り、CPUが迷いやすくなる" },
  { kind: "airhockey", item: "マレット", loaner: "広間のマレット", helps: "マレットが大きくなり、CPUが少し遅くなる" },
  { kind: "baseball", item: "バット", loaner: "広間のバット", helps: "芯が広くなり、球種も見分けやすくなる" },
  { kind: "soccerpk", item: "スパイク", loaner: "広間のスパイク", helps: "キーパーの届く範囲が狭くなり、隅の得点も増える" },
  { kind: "boxing", item: "グローブ", loaner: "広間のグローブ", helps: "予告が長くなり、パンチも重くなる" },
  { kind: "billiards", item: "キュー", loaner: "広間のキュー", helps: "狙いの線が長くなり、ポケットも広くなる" },
  { kind: "ski", item: "スキー板", loaner: "広間の板", helps: "曲がりやすくなり、門も少し広くなる" },
  { kind: "hitblow", item: "推理ノート", loaner: "広間のノート", helps: "CPUが迷いやすくなり、ヒントも出る" },
  { kind: "crash", item: "星ロケット", loaner: "広間のロケット", helps: "墜落点が少し先へずれる" },
  { kind: "tightrope", item: "バランス棒", loaner: "広間の棒", helps: "体の揺れが少し収まりやすくなる" },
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
  breakout: 900, snake: 700, blocks: 800, match3: 900,
  darts: 700, pong: 800, shooting: 900, math: 800, dice: 700,
  autoslot: 1000, pachinko: 1700, roulette: 1000, horserace: 1000,
  wheel: 1000, pusher: 900, scratch: 1000, bingo: 1000,
  defense: 900, boss: 900, danmaku: 900, sniper: 800, slash: 900,
  connect4: 850, airhockey: 850, baseball: 800, soccerpk: 850,
  boxing: 850, billiards: 800, ski: 900, hitblow: 700,
  crash: 1000, tightrope: 900,
};

// Rival strength the fox chooses before the round: a
// stronger CPU rival holds a higher target and a higher
// rating, and beating it pays a bigger prize multiplier —
// so skilled foxes can stake their skill, not just coins.
// (An online rival, when one exists, keeps its own record
// and the 普通 multiplier.)
export const PLAY_RIVAL_LEVELS = [
  { id: "easy", name: "弱い", targetMul: 0.6, rating: 1300, winMul: 1.2 },
  { id: "normal", name: "普通", targetMul: 1, rating: 1500, winMul: 1.35 },
  { id: "hard", name: "強い", targetMul: 1.35, rating: 1750, winMul: 1.7 },
  { id: "master", name: "最強", targetMul: 1.7, rating: 2050, winMul: 2.2 },
] as const;
export type PlayRivalLevelId = (typeof PLAY_RIVAL_LEVELS)[number]["id"];

// 超高額コレクション: one-of-one plaza treasures priced
// for purses past 無量大数 — the top shelf costs a full
// 無量大数^4 (10^272) and beyond, so even that purse has
// somewhere to go. Each treasure owned adds +3% to every
// plaza prize, forever, through rebirth.
export interface PlayCollectionDef {
  id: string;
  name: string;
  desc: string;
  price: number;
}
export const PLAY_COLLECTION: PlayCollectionDef[] = [
  { id: "col-muryo", name: "無量大数の星杯", desc: "広場の報酬 +3%（ずっと）", price: 1e68 },
  { id: "col-muryo2", name: "無量大数^2の星冠", desc: "広場の報酬 +3%（ずっと）", price: 1e136 },
  { id: "col-muryo3", name: "無量大数^3の星玉座", desc: "広場の報酬 +3%（ずっと）", price: 1e204 },
  { id: "col-muryo4", name: "無量大数^4の星の塔", desc: "広場の報酬 +3%（ずっと）", price: 1e272 },
  { id: "col-muryo4x8", name: "星屑宇宙そのもの", desc: "広場の報酬 +3%（ずっと）", price: 8e272 },
];
export const playCollectionBonus = (ownedCount: number): number =>
  1 + 0.03 * Math.max(0, Math.min(PLAY_COLLECTION.length, ownedCount));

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
// the same stakes as log10, plus shelves past the double
// ceiling: fees and prizes move in log space end to end,
// so a purse past 1e308 can still stake a real share of
// itself and the prize still lands at full size
export const PLAY_FEES_LOG = [
  2, 4, 6, 8, 10, 14, 20, 34, 48, 68, 136, 204, 272,
  340, 408, 544, 680, 816, 1088,
];

// Prize money: scoreRatio 0..1 (how well the round went)
// maps to 0..6.5x the fee on a skill curve. The old
// front-loaded curve (6 * r^0.65) paid 1.34x at r=0.1 and
// 2.83x for losing at connect-four, so idling and losing
// printed coins and every other game felt worthless next
// to the slot. Now break-even sits near r=0.35: a poor or
// idle round returns less than the fee, a good round
// (r=0.75) pays 5.36x and a great one 9x — the number
// jumps because the play was good, not by default.
export const PLAY_MAX_MULT = 9;
export function playRewardMult(scoreRatio: number): number {
  const r = Math.max(0, Math.min(1, scoreRatio));
  return PLAY_MAX_MULT * Math.pow(r, 1.8);
}
export function playReward(fee: number, scoreRatio: number): number {
  return Math.round(fee * playRewardMult(scoreRatio));
}
// 今日のおすすめ: one plaza game a day (JST date) pays
// 1.5x rewards, rotating through every kind so the whole
// plaza gets played, not just the same favourite.
export const PLAY_FEATURED_BONUS = 1.5;
export function playFeaturedKind(now = new Date()): PlayKind {
  const jst = new Date(now.getTime() + 9 * 3600_000);
  const day = Math.floor(Date.UTC(
    jst.getUTCFullYear(), jst.getUTCMonth(), jst.getUTCDate()) / 86400_000);
  const kinds = PLAY_KIND_IDS.filter(
    (k) => PLAY_PUBLISHED.has(k) && PLAY_CATEGORY[k] !== "gamble");
  return kinds[((day % kinds.length) + kinds.length) % kinds.length] as PlayKind;
}

// What a piece of gear actually does, in numbers, so the
// shop can show the effect before buying and the change
// after. Every number here is the formula the game itself
// uses (power = the gear's tier, 0 = loaner .. 11 = top
// shelf). On top of the per-game effect, every tier adds
// +4% to the plaza prize ratio, so even the highest
// shelf always does something visible.
export const playGearRewardBonus = (power: number): number =>
  1 + Math.max(0, power) * 0.04;

export function gearEffectText(kind: PlayKind, power: number): string {
  const p = Math.max(0, power);
  switch (kind) {
    case "fishing":
      return `合わせの猶予${(0.55 + p * 0.16).toFixed(2)}秒・巻き取り+${Math.round(p * 20)}%・大物が寄る+${p * 30}%`;
    case "archery":
      return `当たり判定+${p * 6}px・得点+${p * 9}%`;
    case "golf":
      return `カップ判定の半径${13 + p * 5}px・転がりが安定`;
    case "bowling":
      return `ピンの連鎖範囲+${p * 10}px・連鎖確率+${p * 10}%`;
    case "crane":
      return `掴める幅${40 + p * 11}px・落とす確率-${p * 16}%`;
    case "stack":
      return `最初の幅${230 + p * 26}px・ぴったり判定+${p * 5}px・動きが遅い`;
    case "maze":
      return `制限時間${40 + p * 6}秒・玉の速さ+${p * 11}%・星の判定+${p * 6}px`;
    case "speed":
      return `CPUが出す間隔${(1.45 / (1 + p * 0.4)).toFixed(2)}秒${p >= 2 ? "・出せるカードが光る" : ""}`;
    case "memory":
      return `CPUの記憶率${Math.round(Math.max(0.05, 0.72 / (1 + p * 0.6)) * 100)}%${p >= 3 ? "・カードが長く見える" : ""}${p >= 4 ? "・ペアが光る" : ""}`;
    case "daifugo":
      return `強い手札になるまで最大${p * 4}回引き直し`;
    case "blackjack":
      return `勝ち点+${p * 7}%${p >= 1 ? "・バースト確率表示" : ""}${p >= 2 ? "・おすすめ行動表示" : ""}`;
    case "reversi":
      return p >= 2
        ? `CPUが適当に打つ確率${Math.round(Math.min(0.95, 0.2 + p * 0.1) * 100)}%・一番返せる場所が光る`
        : "一番返せる場所が光る（強さ2から）";
    case "poker":
      return `勝つと+${p * 35}点${p >= 2 ? "・残すべきカードが光る" : ""}`;
    case "oldmaid":
      return `勝つと+${p * 45}点${p >= 3 ? "・ジョーカーが光る" : ""}`;
    case "highlow":
      return `正解ごとに+${p * 18}点${p >= 2 ? "・当たる確率表示" : ""}`;
    case "gomoku":
      return `CPUのミス率${Math.round(Math.min(0.95, 0.3 + p * 0.09) * 100)}%・勝つと+${p * 60}点${p >= 2 ? "・良い手が光る" : ""}`;
    case "slot":
      return `リールの速さ-${Math.round((1 - 110 / (110 + p * 34)) * 100)}%（止めやすい）`;
    case "whack":
      return `制限時間${25 + p * 4}秒・金の星の確率${Math.round(14 + p * 3)}%`;
    case "rhythm":
      return `判定の猶予±${(0.22 + p * 0.045).toFixed(2)}秒・1音ごとに+${p * 7}点`;
    case "merge":
      return `得点+${p * 13}%・4タイル出現率${Math.round(12 + p * 5.5)}%`;
    case "mines":
      return `地雷${Math.max(2, 10 - Math.floor(p * 0.9))}個${p >= 2 ? "・安全なマスが光る" : ""}`;
    case "breakout":
      return `バーの長さ${Math.min(300, 104 + p * 18)}px・ボールの速さ-${p * 5}%`;
    case "snake":
      return `星1個+${p * 8}点・金の星の確率${(16 + p * 2.5).toFixed(1)}%${p >= 3 ? "・星が2個出る" : ""}`;
    case "blocks":
      return `落下が遅い・列を消すごとに+${p * 20}点`;
    case "match3":
      return `制限時間${60 + p * 7}秒・消すごとに+${p * 9}点`;
    case "darts":
      return `照準の速さ-${p * 7}%・100点以上で+${p * 8}点`;
    case "pong":
      return `ラケットの長さ${Math.min(230, 96 + p * 13)}px・CPUの速さ低下`;
    case "shooting":
      return `弾${p >= 6 ? 5 : p >= 2 ? 3 : 1}発同時・ライフ${3 + Math.floor(p / 3)}・撃墜ごとに+${p * 3}点`;
    case "math":
      return `1問の制限${12 + p * 2}秒・正解ごとに+${p * 9}点`;
    case "dice":
      return `振り直し${2 + Math.floor(p / 3)}回・役の得点+${p * 14}点`;
    case "autoslot":
      return `配当+${p * 9}%・7の出やすさアップ`;
    case "pachinko":
      return `持ち玉${150 + p * 14}発・大当たり確率${Math.round(10 + p * 1.5)}%・精算は得点÷1750倍`;
    case "roulette":
      return `配当+${p * 7}%`;
    case "horserace":
      return `配当+${p * 7}%`;
    case "wheel":
      return `配当+${p * 7}%・大当たりマスが増える`;
    case "pusher":
      return `持ちコイン${100 + p * 12}枚・押し出しが強い`;
    case "scratch":
      return `配当+${p * 7}%・当たりくじが増える`;
    case "bingo":
      return `抽選が速い・配当+${p * 7}%`;
    case "defense":
      return `武器の威力+${p * 12}%・城の体力+${p * 15}`;
    case "boss":
      return `武器の威力+${p * 12}%・自分の体力+${p * 10}`;
    case "danmaku":
      return `武器の威力+${p * 12}%・ライフ${3 + Math.floor(p / 3)}`;
    case "sniper":
      return `弾${10 + p * 2}発・得点+${p * 8}%`;
    case "slash":
      return `剣の威力+${p * 12}%・制限時間${45 + p * 4}秒`;
    case "connect4":
      return `CPUが迷う確率${Math.round(Math.min(0.6, p * 0.045) * 100)}%・勝つと+${p * 30}点${p >= 2 ? "・良い列が光る" : ""}`;
    case "airhockey":
      return `マレット半径${34 + Math.min(16, p * 2)}px・CPUの速さ-${Math.min(130, p * 14)}`;
    case "baseball":
      return `芯の猶予±${(0.09 + p * 0.012).toFixed(3)}秒・球が遅い${p >= 2 ? "・球種が見える" : ""}`;
    case "soccerpk":
      return `キーパーの届く半径-${Math.min(40, p * 3)}px・ゴールごとに+${p * 8}点`;
    case "boxing":
      return `予告時間${(0.55 + p * 0.04).toFixed(2)}秒・パンチの威力+${p}`;
    case "billiards":
      return `狙いの線+${p * 30}px・ポケット半径${22 + Math.min(14, p * 1.5)}px`;
    case "ski":
      return `曲がる速さ+${p * 4}%・門の半分の幅+${Math.min(44, p * 4)}px`;
    case "hitblow":
      return `CPUが迷う確率+${Math.min(42, p * 6)}%${p >= 3 ? "・3回目でヒント" : ""}`;
    case "crash":
      return `墜落点+${(Math.min(10, p) * 0.8).toFixed(1)}%（還元率が少し上がる）`;
    case "tightrope":
      return `揺れの増え方-${Math.min(4, p) * 6}%・星の得点はそのまま`;
  }
}

// ギャンブル限定アイテム: treasures that only drop from
// gambling rounds (never sold in the shop). 48 kinds in
// six rarities; each distinct kind owned adds +0.3% to
// every plaza prize, forever, through rebirth. Winning
// and high scores roll more drops at better odds.
export const GAMBLE_RARITIES = [
  "ノーマル", "レア", "スーパーレア", "ウルトラレア",
  "レジェンド", "ミシック",
] as const;
const GAMBLE_ITEM_NAMES: string[][] = [
  ["星屑チップ", "銅のサイコロ", "幸運の羽根", "赤いルーレット玉",
   "銀の蹄鉄", "星のトランプ", "小さな金貨袋", "光るビンゴ玉"],
  ["金のサイコロ", "月影チップ", "幸運の四つ葉", "銀のダーツ",
   "星屑の蹄鉄", "金のビンゴ玉", "虹色スクラッチ", "狐の金貨"],
  ["星冠チップ", "ダイヤのサイコロ", "黄金の蹄鉄", "星屑ルーレット盤",
   "月影の金貨袋", "虹のトランプ", "星のジャックポット玉", "金のパチンコ玉"],
  ["銀河チップ", "星神のサイコロ", "無量大数の小判", "宇宙ルーレット盤",
   "星屑の大金貨袋", "幻のスクラッチ", "黄金のパチンコ台の鍵", "星冠の蹄鉄"],
  ["無量大数チップ", "星神の王冠", "銀河のジャックポット", "宇宙の金貨山",
   "星屑宇宙の鍵", "幻影の大当たり札", "無量大数の蹄鉄", "星神のルーレット盤"],
  ["無量大数^4の王冠", "星屑宇宙そのものの証", "大当たりの神像",
   "無限ジャックポットの心臓", "星神の大金貨", "宇宙一の幸運",
   "無量大数^4チップ", "ギャンブルの神のサイコロ"],
];
export interface GambleItemDef {
  id: string;
  name: string;
  rarity: number; // 0..5
}
export const GAMBLE_ITEMS: GambleItemDef[] = GAMBLE_ITEM_NAMES.flatMap(
  (names, rarity) =>
    names.map((name, i) => ({ id: `gamble-${rarity}-${i}`, name, rarity })),
);
export const gambleItemBonus = (distinctOwned: number): number =>
  1 + Math.min(GAMBLE_ITEMS.length, Math.max(0, distinctOwned)) * 0.003;
// 限定アイテムの使い道: duplicates exchange for coins.
// One of each kind stays for the plaza reward bonus;
// every extra copy is worth 500 x 8^rarity coins, scaled
// by cleared stages like other side income.
export const gambleItemValueLog = (rarity: number, cleared: number): number =>
  Math.log10(500) + rarity * Math.log10(8) +
  Math.min(5, Math.max(0, cleared)) * Math.log10(2);
// kinds whose rounds can drop the limited items
export const PLAY_GAMBLE_KINDS: PlayKind[] = [
  "autoslot", "pachinko", "roulette", "horserace", "wheel",
  "pusher", "scratch", "bingo", "slot", "blackjack",
  "poker", "highlow", "dice", "crash",
];
