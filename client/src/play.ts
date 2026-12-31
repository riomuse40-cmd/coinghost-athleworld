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
  // 2026-12-20 single-title audit (other-AI judgement of
  // the 38 published kinds: 0 publishable as-is, 11 worth
  // remaking, 27 unpublished). Only the remake candidates
  // stay published; the rest keep their code, gear, save
  // data and ranking records below so each can return
  // once remade to standalone standard.
  // 2026-12-21 re-judgement after the condition round:
  // 狐の綱渡り (tightrope) and 星屑卓球 (pong) were judged
  // unpublished with no rescue, so both leave the plaza
  // entrance, tabs and rival matches. Their code, records,
  // permanent upgrades and carried-home shards stay saved.
  // Nine kinds remain published.
  "defense", "boss", "slash",
  "airhockey", "baseball", "soccerpk", "boxing",
  "fishing", "golf",
]);

export const PLAY_CATEGORIES = [
  { id: "all", name: "全部" },
  { id: "pve", name: "討伐戦" },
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
  match3: "board", darts: "skill", pong: "versus",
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
    how: "持ち玉を自動で発射して釘の間を落とす。入賞口で得点（真ん中30点・横10点）、真ん中に入ると大当たり抽選で大当たり中は得点が跳ねる。玉は入賞しても戻らないから、持ち玉がなくなるか精算で終了。4950点で賭け金と同額",
  },
  {
    kind: "roulette",
    name: "星屑ルーレット",
    tagline: "赤黒・数字に賭ける",
    how: "持ち点1000点で、赤/黒・偶数/奇数・1〜18/19〜36・数字に賭けて回す。数字は1〜36だけで0はない。オートで繰り返しもできる。赤黒などは1.9倍、数字が当たれば34倍。精算時の持ち点が得点",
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
    tagline: "回して7倍を狙え",
    how: "持ち点1000点で賭けて大きな円盤を回す。オートで繰り返しもできる。最大7倍マスに止まれば大当たり、当たりマスは半分。精算時の持ち点が得点",
  },
  {
    kind: "pusher",
    name: "星屑コイン落とし",
    tagline: "コインを押して落とせ",
    how: "コインを落として山を押し、手前から落とすと得点。金のコインは450点。8000点で賭け金と同額。オート投入もできる。持ちコインがなくなるか精算で終了",
  },
  {
    kind: "scratch",
    name: "星屑スクラッチ",
    tagline: "削ってそろえて大当たり",
    how: "持ち点でくじを買って9マスを削る。同じ絵柄が3つそろうと配当、7がそろうと6.8倍。オートで買い続けもできる",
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
    tagline: "終わらない波から星屑城を守れ",
    how: "武器を2つ持って、終わらない波から星屑城を守る。5波ごとに戦線が変わり（星屑城前・凍てつく峠・砂塵の平原・霧の湿地・闇の荒野）、地形の条件と敵の構成が変わって敵は強くなり続ける。5波ごとに魔王。波の合間に強化を3択から1つ選んで型を作る。波ごとに敵の寄せ方と弱点が変わり、次の波は予告で読める。同じ場所ばかり守ると敵は別の場所から寄せ、同じ強化を続けると敵は対策の編成を用意する。強化には相方がいて、威力と範囲・凍結と連射・貫通と援護・城壁と薙ぎのように組むと相乗が発動し、適応されても組み合わせの工夫で押し返せる。2.2秒の間に10体倒すと星屑の奔流が画面の敵全てを打つ。守り切った波の数だけ守護の星屑を持ち帰り、永続強化に使える。星屑城の体力が0になると負け。途中で撤退して精算もできる",
  },
  {
    kind: "boss",
    name: "星屑ボス討伐",
    tagline: "8体のボスと読み合い",
    how: "ボスは8体。勝つと次のボスと舞台が開く。攻撃の予告を見て回避かガード、隙に核を撃ち込む反撃が一番重い。体力が減ると怒って技が増え、速くなり、技を続けて繰り出す連撃も混ざる。ボスごとに弱点の技があり、弱点技のあとは隙が長く反撃も重い。連戦挑戦は体力を引き継いで上のボスへ進み、勝つたびに切り上げるか続けるか選べる。一度勝ったボスには真剣勝負も挑める。持ち帰る討伐の星屑で永続強化",
  },
  {
    kind: "danmaku",
    name: "星屑弾幕サバイバル",
    tagline: "弾をよけて撃ち落とせ",
    how: "自機を動かして弾をよけ、手持ちの武器で敵を撃ち落とす。60秒生き残れ",
  },
  {
    kind: "sniper",
    name: "星屑狙撃ミッション",
    tagline: "的を正確に撃ち抜け",
    how: "手持ちの武器で的を撃つ。真ん中ほど高得点。弾がなくなったらリロード",
  },
  {
    kind: "slash",
    name: "星屑剣戟アリーナ",
    tagline: "8人の剣士と読み合い",
    how: "剣士は8人。勝つと次の剣士と舞台が開く。間合いを測り、構えを見てガードか回避、隙に反撃する。一太刀で決まることはなく、体力とスタミナの削り合いになる。相手はガードや回避の癖を覚えてくる。勝ち抜き挑戦は体力を引き継いで上の剣士へ進み、勝つたびに切り上げるか続けるか選べる。一度勝った相手には真剣勝負も挑める。持ち帰る剣の星屑で永続強化",
  },
  {
    kind: "connect4",
    name: "星屑四目並べ",
    tagline: "機械と先読み対決",
    how: "列をタップして石を落とし、先に縦横斜めどれか4つ並べたら勝ち。機械は数手先まで読んでくる。勝ちが早いほど高得点",
  },
  {
    kind: "airhockey",
    name: "星屑エアホッケー",
    tagline: "相手8人・先に5点",
    how: "相手は8人。勝つと次の相手と台が開く。下半分のマレットをドラッグ（矢印キーでも可）してパックを打ち返す。上のゴールに入れれば得点、先に5点で勝ち。相手は打ち方と守り方の癖を覚えるので、同じ狙いを続けると守りが寄って止められ、左右・壁反射・緩い球・溜め打ちへ散らすと通るが一瞬マレットが小さくなる隙も増える。フェイントで守りを釣り、溜め打ちで速く打てる。縦長の台では左右の壁が長く、自分の攻め球が壁に当たると角度を変えて加速する壁反射ショットが縦長ならではの決め手で、壁反射ゴールは得点も増える。怒ると速く重く、息が上がると守りが鈍る。戦い方は一騎打ち・勝ち抜き挑戦（参加費1回で連続対戦）・真剣勝負（撃破済み限定・学習一段締め・氷の星屑1.5倍）の3種。持ち帰る氷の星屑で永続強化",
  },
  {
    kind: "baseball",
    name: "星屑バッティング",
    tagline: "12球・投手8人と読み合い",
    how: "投手は8人。勝つと次の投手と球場が開く。直球・速球・変化球・緩い球・落ちる球を投げ分け、ボール球は見送ると得点。左・中・右の狙いを決めてスイングし、何ミリ秒早い・遅いか教えてくれる。12球で目標点を超えれば勝ち。持ち帰る打撃の星屑で永続強化",
  },
  {
    kind: "soccerpk",
    name: "星屑キック対決",
    tagline: "10本・キーパー8人と読み合い",
    how: "キーパーは8人。勝つと次のキーパーと球場が開く。狙いを決め、フェイントで重心を見てからパワーを止めて蹴る。隅ほど高得点だが外しやすく、強く蹴るほどキーパーは届かないが狙いが散る。キーパーは直前の蹴り方向を強く覚え、同じ方向を繰り返すほど読みが寄って止められやすい。左右へ散らすと読みは薄れる。パワーの最中に蹴る直前で狙い方向を変えると、キーパーを反対へ振れることがある。ただし狙いが大きく散って枠外の危険が増える。10本で目標点を超えれば勝ち。戦い方は一騎打ち・勝ち抜き挑戦・真剣勝負の3種。持ち帰る蹴の星屑で永続強化。隅か強さの真ん中で決めるほど蹴りの熱が段階で上がり、キーパーの届く範囲と反応が鋭くメーターも速くなる代わりに得点が伸びる。止められると熱は冷める",
  },
  {
    kind: "boxing",
    name: "星屑ボクシング",
    tagline: "3ラウンド・よけてカウンター",
    how: "相手は8人。勝つと次の相手と会場が開く。光った拳の反対側へよけてカウンター、ガードは長押し。相手は攻撃と防御の癖を覚えるので、同じ反撃を続けると受け止められ、反撃・二発目・溜め拳・フェイントへ散らすと通るが隙も増える。怒ると速く重く、息が上がると隙が広がる。息が上がった隙にカウンターを決めるか、怒りの突進を完璧な回避か溜め拳で受け止めると相手が大きく崩れる決壊が起き、慎重な構えは溜め拳か完璧な回避からの反撃で崩せる。3回倒すか判定で勝負。戦い方は一騎打ち・勝ち抜き挑戦・真剣勝負の3種。持ち帰る拳の星屑で永続強化",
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
    tagline: "機械より先に当てろ",
    how: "重ならない4桁の数字を当てる。位置も数字も合えばヒット、数字だけ合えばブロー。機械も同時にあなたの数字を当てに来るので、先に当てた方が勝ち",
  },
  {
    kind: "fishing",
    name: "星屑釣り",
    tagline: "釣り場6か所・魚30種",
    how: "釣り場は6か所、魚は30種。1回に5匹へ挑む。投げて待ち、前アタリに惑わされず浮きが沈んだ瞬間に合わせ、長押しと離しで糸の張りを保ちながら巻き取る。魚ごとに突進・横走り・潜行・跳躍・粘りの癖があり、張りすぎると糸が切れ、緩めすぎると針が外れる。目標点を超えると次の釣り場が開き、持ち帰る潮の星屑で永続強化。釣った魚は図鑑に残る。きれいに釣り上げるほど潮の熱が段階で上がり、次の魚の引きは強くなる代わりに得点が伸びる。逃がすと熱は冷める",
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
    tagline: "全18コース・6つの巡り",
    how: "3ホール1巡りで目標打数に挑む。ホールごとに風・芝の速さ・傾斜と芝の目の向きが変わり、打つ前に表示で読める。角度と回転を決めて、長押しで強さを溜めて離して打つ。刻むは予測が長く安全、一気に狙うは予測が短い代わりに基準打数以内で入れば得点が増える。深芝とバンカーで止まり、池は罰打。少ない打数ほど高得点。巡りに勝つと次の巡りが開き、同じ巡りは傾斜と芝の目が強く、カップが小さくなる。戦い方は一巡り・連巡り挑戦・真剣巡りの3種。持ち帰る芝の星屑で永続強化。基準打数以内で入れるほど芝の熱が段階で上がり、次のホールは傾斜と風が強くカップも小さくなる代わりに得点が伸びる。外すと熱は冷める",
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
    tagline: "機械と早出し対決",
    how: "場の2枚のうち数字が1つ違いの手札をタップして出す。先に手札と山札をなくした方が勝ち",
  },
  {
    kind: "memory",
    name: "神経衰弱",
    tagline: "機械とペア取り",
    how: "カードを2枚めくって同じ数字なら取れる。機械と交互にめくり、多く取った方が勝ち",
  },
  {
    kind: "daifugo",
    name: "大富豪",
    tagline: "機械2人と対戦",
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
    tagline: "6×6で機械と対戦",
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
    tagline: "3回戦・機械と役勝負",
    how: "残すカードを選んで1回交換し、機械より強い役を作る。ワンペアからロイヤルまで、役が強いほど高得点",
  },
  {
    kind: "oldmaid",
    name: "ババ抜き",
    tagline: "ジョーカーを押し付けろ",
    how: "機械の手札から1枚引いて、同じ数字のペアを捨てる。最後にジョーカーを持っていたら負け",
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
    tagline: "9×9で機械と対戦",
    how: "先に自分の石を5つ並べたら勝ち。機械の4連は止めないと負ける",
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
    how: "4つのレーンを落ちてくる星が判定ラインに重なった瞬間に、星のレーンをタップ（D・F・J・Kキーでも可）",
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
    name: "銀のブロック崩し",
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
    name: "銀のブロック落とし",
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
    tagline: "回転とコースの読み合い",
    how: "台とネットのある卓球。ラケットを左右に動かし、球が自分の台で跳ねたら打ち返す。ドライブ・カット・スマッシュ・ブロックを左右のコースへ打ち分け、相手の癖を読んで先に7点取れ",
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
    how: "参加費が持ち点1000点になる。賭け点を決めて星のロケットを打ち上げると倍率が跳ね上がる。墜落する前に降りれば倍率ぶん増え、墜落すれば賭け点は消える。自動で降りる倍率も決められる。精算したときの持ち点が得点",
  },
  {
    kind: "tightrope",
    name: "狐の綱渡り",
    tagline: "風と揺れを読み切って渡る",
    how: "塔と塔のあいだの綱を渡る。進む・止まる・しゃがむを選び、左右で体の傾きを押し戻す。突風と鳥は予告が出るので、しゃがんでやり過ごすか、風の合間に進むか判断しよう。星を集めて向こうの塔へ着けばクリア。傾きすぎると落ちる",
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
  { id: "rod-star", kind: "fishing", name: "銀の釣り竿", desc: "糸が切れにくく、大きい魚が寄る", price: 30000, power: 2 },
  { id: "rod-moon", kind: "fishing", name: "金の釣り竿", desc: "巻き取りが速く、合わせも広い", price: 400000, power: 3 },
  { id: "rod-crown", kind: "fishing", name: "ダイヤの釣り竿", desc: "大物がよくかかる最高の竿", price: 5000000, power: 4 },
  // bows: bigger hit judgement, score bonus
  { id: "bow-wood", kind: "archery", name: "木の弓", desc: "広間の貸し弓", price: 0, power: 0 },
  { id: "bow-bamboo", kind: "archery", name: "竹の弓", desc: "当たり判定が少し広い", price: 2000, power: 1 },
  { id: "bow-star", kind: "archery", name: "銀の弓", desc: "得点が少し増える", price: 30000, power: 2 },
  { id: "bow-moon", kind: "archery", name: "金の弓", desc: "当たり判定が広く得点も増える", price: 400000, power: 3 },
  { id: "bow-crown", kind: "archery", name: "ダイヤの弓", desc: "真ん中を射抜く最高の弓", price: 5000000, power: 4 },
  // balls: wider cup capture, calmer roll
  { id: "ball-plain", kind: "golf", name: "白いボール", desc: "広間の貸しボール", price: 0, power: 0 },
  { id: "ball-striped", kind: "golf", name: "縞のボール", desc: "カップに少し入りやすい", price: 2000, power: 1 },
  { id: "ball-star", kind: "golf", name: "銀のボール", desc: "転がりが安定する", price: 30000, power: 2 },
  { id: "ball-moon", kind: "golf", name: "金のボール", desc: "カップにかなり入りやすい", price: 400000, power: 3 },
  { id: "ball-crown", kind: "golf", name: "ダイヤのボール", desc: "吸い込まれるように入る", price: 5000000, power: 4 },
  // bowling balls: heavier, wider pin chain
  { id: "bowl-plain", kind: "bowling", name: "木のボール", desc: "広間の貸しボール", price: 0, power: 0 },
  { id: "bowl-striped", kind: "bowling", name: "縞の重球", desc: "ピンが少し連鎖しやすい", price: 2000, power: 1 },
  { id: "bowl-star", kind: "bowling", name: "銀の重球", desc: "連鎖が広がる", price: 30000, power: 2 },
  { id: "bowl-moon", kind: "bowling", name: "金の重球", desc: "重くて真っすぐ転がる", price: 400000, power: 3 },
  { id: "bowl-crown", kind: "bowling", name: "ダイヤの重球", desc: "当たれば根こそぎ倒れる", price: 5000000, power: 4 },
  // crane claws: wider grab, surer grip
  { id: "claw-plain", kind: "crane", name: "鉄のアーム", desc: "広間のアーム", price: 0, power: 0 },
  { id: "claw-rubber", kind: "crane", name: "ゴム付きアーム", desc: "少し落としにくい", price: 2000, power: 1 },
  { id: "claw-star", kind: "crane", name: "銀のアーム", desc: "掴める幅が広い", price: 30000, power: 2 },
  { id: "claw-moon", kind: "crane", name: "金のアーム", desc: "重い景品も持ち上げる", price: 400000, power: 3 },
  { id: "claw-crown", kind: "crane", name: "ダイヤのアーム", desc: "ほぼ落とさない最高のアーム", price: 5000000, power: 4 },
  // stacking blocks: wider start, slower slide
  { id: "block-wood", kind: "stack", name: "木のブロック", desc: "広間のブロック", price: 0, power: 0 },
  { id: "block-bamboo", kind: "stack", name: "竹のブロック", desc: "動きが少しゆっくり", price: 2000, power: 1 },
  { id: "block-star", kind: "stack", name: "銀のブロック", desc: "最初から少し幅広い", price: 30000, power: 2 },
  { id: "block-moon", kind: "stack", name: "金のブロック", desc: "ゆっくり幅広い", price: 400000, power: 3 },
  { id: "block-crown", kind: "stack", name: "ダイヤのブロック", desc: "ぴったりが決まりやすい", price: 5000000, power: 4 },
  // maze balls: faster roll, more time
  { id: "maze-plain", kind: "maze", name: "木の玉", desc: "広間の貸し玉", price: 0, power: 0 },
  { id: "maze-striped", kind: "maze", name: "縞の玉", desc: "少し速く転がる", price: 2000, power: 1 },
  { id: "maze-star", kind: "maze", name: "銀の玉", desc: "制限時間が少し長い", price: 30000, power: 2 },
  { id: "maze-moon", kind: "maze", name: "金の玉", desc: "速くて時間も長い", price: 400000, power: 3 },
  { id: "maze-crown", kind: "maze", name: "ダイヤの玉", desc: "一番よく転がる玉", price: 5000000, power: 4 },
  // card decks: the better the deck, the kinder the game
  { id: "deck-speed-plain", kind: "speed", name: "普通のトランプ", desc: "広間の貸しカード", price: 0, power: 0 },
  { id: "deck-speed-striped", kind: "speed", name: "縞のトランプ", desc: "機械が少しゆっくり", price: 2000, power: 1 },
  { id: "deck-speed-star", kind: "speed", name: "銀のトランプ", desc: "出せるカードが光る", price: 30000, power: 2 },
  { id: "deck-speed-moon", kind: "speed", name: "金のトランプ", desc: "機械がかなりゆっくり", price: 400000, power: 3 },
  { id: "deck-speed-crown", kind: "speed", name: "ダイヤのトランプ", desc: "手が勝手に速くなる", price: 5000000, power: 4 },
  { id: "deck-memory-plain", kind: "memory", name: "普通のトランプ", desc: "広間の貸しカード", price: 0, power: 0 },
  { id: "deck-memory-striped", kind: "memory", name: "縞のトランプ", desc: "機械が少し忘れっぽい", price: 2000, power: 1 },
  { id: "deck-memory-star", kind: "memory", name: "銀のトランプ", desc: "機械がよく忘れる", price: 30000, power: 2 },
  { id: "deck-memory-moon", kind: "memory", name: "金のトランプ", desc: "めくったカードが長く見える", price: 400000, power: 3 },
  { id: "deck-memory-crown", kind: "memory", name: "ダイヤのトランプ", desc: "ペアがうっすら光る", price: 5000000, power: 4 },
  { id: "deck-daifugo-plain", kind: "daifugo", name: "普通のトランプ", desc: "広間の貸しカード", price: 0, power: 0 },
  { id: "deck-daifugo-striped", kind: "daifugo", name: "縞のトランプ", desc: "少し強い手札が来やすい", price: 2000, power: 1 },
  { id: "deck-daifugo-star", kind: "daifugo", name: "銀のトランプ", desc: "強い手札が来やすい", price: 30000, power: 2 },
  { id: "deck-daifugo-moon", kind: "daifugo", name: "金のトランプ", desc: "かなり強い手札が来やすい", price: 400000, power: 3 },
  { id: "deck-daifugo-crown", kind: "daifugo", name: "ダイヤのトランプ", desc: "大富豪の手札が来る", price: 5000000, power: 4 },
  { id: "deck-blackjack-plain", kind: "blackjack", name: "普通のトランプ", desc: "広間の貸しカード", price: 0, power: 0 },
  { id: "deck-blackjack-striped", kind: "blackjack", name: "縞のトランプ", desc: "バースト確率が見える", price: 2000, power: 1 },
  { id: "deck-blackjack-star", kind: "blackjack", name: "銀のトランプ", desc: "おすすめ行動が見える", price: 30000, power: 2 },
  { id: "deck-blackjack-moon", kind: "blackjack", name: "金のトランプ", desc: "勝ち点が少し増える", price: 400000, power: 3 },
  { id: "deck-blackjack-crown", kind: "blackjack", name: "ダイヤのトランプ", desc: "21がよく来る", price: 5000000, power: 4 },
  { id: "board-reversi-plain", kind: "reversi", name: "木の盤", desc: "広間の貸し盤", price: 0, power: 0 },
  { id: "board-reversi-striped", kind: "reversi", name: "縞の盤", desc: "一番多く返せる場所が光る", price: 2000, power: 1 },
  { id: "board-reversi-star", kind: "reversi", name: "銀の盤", desc: "機械が少し弱い", price: 30000, power: 2 },
  { id: "board-reversi-moon", kind: "reversi", name: "金の盤", desc: "機械がかなり弱い", price: 400000, power: 3 },
  { id: "board-reversi-crown", kind: "reversi", name: "ダイヤの盤", desc: "盤が勝ち筋を教えてくれる", price: 5000000, power: 4 },
  // the top shelf, one per game: a real coin sink for
  // foxes whose purse has outgrown the crown tier
  { id: "rod-god", kind: "fishing", name: "最高の釣り竿", desc: "大物しかかからない一番良い竿", price: 60000000, power: 5 },
  { id: "bow-god", kind: "archery", name: "最高の弓", desc: "矢が的へ吸い寄せられる", price: 60000000, power: 5 },
  { id: "ball-god", kind: "golf", name: "最高のボール", desc: "カップが呼んでいる", price: 60000000, power: 5 },
  { id: "bowl-god", kind: "bowling", name: "最高の重球", desc: "ピンが恐れて倒れる", price: 60000000, power: 5 },
  { id: "claw-god", kind: "crane", name: "最高のアーム", desc: "掴んだら絶対に離さない", price: 60000000, power: 5 },
  { id: "block-god", kind: "stack", name: "最高のブロック", desc: "塔が自分で整う", price: 60000000, power: 5 },
  { id: "maze-god", kind: "maze", name: "最高の玉", desc: "迷路が道を開ける", price: 60000000, power: 5 },
  { id: "deck-speed-god", kind: "speed", name: "最高のトランプ", desc: "機械が置いていかれる", price: 60000000, power: 5 },
  { id: "deck-memory-god", kind: "memory", name: "最高のトランプ", desc: "全部のペアが見える気がする", price: 60000000, power: 5 },
  { id: "deck-daifugo-god", kind: "daifugo", name: "最高のトランプ", desc: "最初から大富豪", price: 60000000, power: 5 },
  { id: "deck-blackjack-god", kind: "blackjack", name: "最高のトランプ", desc: "ディーラーが震える", price: 60000000, power: 5 },
  { id: "board-reversi-god", kind: "reversi", name: "最高の盤", desc: "全ての石が味方に見える", price: 60000000, power: 5 },
];

// gear for the newer games, same six shelves as the rest:
// free loaner, then 2千 / 3万 / 40万 / 500万 / 6000万
const GEAR_TIERS = [
  { suffix: "plain", prefix: "", price: 0 },
  { suffix: "striped", prefix: "縞の", price: 2000 },
  { suffix: "star", prefix: "銀の", price: 30000 },
  { suffix: "moon", prefix: "金の", price: 400000 },
  { suffix: "crown", prefix: "ダイヤの", price: 5000000 },
  { suffix: "god", prefix: "最高の", price: 60000000 },
] as const;
const NEW_GEAR_BASE: { kind: PlayKind; item: string; loaner: string; helps: string }[] = [
  { kind: "poker", item: "トランプ", loaner: "広間の貸しカード", helps: "残すべきカードが光り、勝ち点も増える" },
  { kind: "oldmaid", item: "トランプ", loaner: "広間の貸しカード", helps: "ジョーカーの気配が見えやすくなる" },
  { kind: "highlow", item: "トランプ", loaner: "広間の貸しカード", helps: "当たる確率が見え、連続得点も増える" },
  { kind: "gomoku", item: "碁盤", loaner: "広間の貸し盤", helps: "良い手が光り、機械も少し弱くなる" },
  { kind: "slot", item: "スロット台", loaner: "広間の台", helps: "リールがゆっくり回り、止めやすくなる" },
  { kind: "whack", item: "ハンマー", loaner: "広間のハンマー", helps: "時間が長くなり、金の星も増える" },
  { kind: "rhythm", item: "太鼓", loaner: "広間の太鼓", helps: "判定が甘くなり、得点も増える" },
  { kind: "merge", item: "合体ボード", loaner: "広間のボード", helps: "大きいタイルが出やすく、得点も増える" },
  { kind: "mines", item: "探知機", loaner: "広間の探知機", helps: "地雷が減り、安全なマスも教えてくれる" },
  { kind: "breakout", item: "バー", loaner: "広間のバー", helps: "バーが長くなり、ボールも少しゆっくり" },
  { kind: "snake", item: "ヘビ", loaner: "広間のヘビ", helps: "星が増え、得点も少し増える" },
  { kind: "blocks", item: "落下ボード", loaner: "広間のボード", helps: "落下がゆっくりになり、消した得点も増える" },
  { kind: "match3", item: "宝石盤", loaner: "広間の宝石盤", helps: "時間が長くなり、連鎖の得点も増える" },
  { kind: "darts", item: "ダーツ", loaner: "広間のダーツ", helps: "照準の動きがゆっくりになり、真ん中の得点も増える" },
  { kind: "pong", item: "ラケット", loaner: "広間のラケット", helps: "ラケットの届く幅が広がり、相手の足が少し遅くなる" },
  { kind: "shooting", item: "戦闘機", loaner: "広間の戦闘機", helps: "弾が増え、ライフも少し増える" },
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
  { kind: "sniper", item: "狙撃スコープ", loaner: "広間のスコープ", helps: "得点が増える" },
  { kind: "slash", item: "剣", loaner: "広間の剣", helps: "剣の威力が上がり、相手の構えが少し長く見える" },
  { kind: "connect4", item: "四目盤", loaner: "広間の盤", helps: "良い列が光り、機械が迷いやすくなる" },
  { kind: "airhockey", item: "マレット", loaner: "広間のマレット", helps: "マレットが大きくなり、機械が少し遅くなる" },
  { kind: "baseball", item: "バット", loaner: "広間のバット", helps: "芯が広くなり、球種も見分けやすくなる" },
  { kind: "soccerpk", item: "スパイク", loaner: "広間のスパイク", helps: "キーパーの届く範囲が狭くなり、隅の得点も増える" },
  { kind: "boxing", item: "グローブ", loaner: "広間のグローブ", helps: "予告が長くなり、パンチも重くなる" },
  { kind: "billiards", item: "キュー", loaner: "広間のキュー", helps: "狙いの線が長くなり、ポケットも広くなる" },
  { kind: "ski", item: "スキー板", loaner: "広間の板", helps: "曲がりやすくなり、門も少し広くなる" },
  { kind: "hitblow", item: "推理ノート", loaner: "広間のノート", helps: "機械が迷いやすくなり、ヒントも出る" },
  { kind: "crash", item: "ロケット", loaner: "広間のロケット", helps: "墜落点が少し先へずれる" },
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
      name: `${tier.label}・${def.name.replace("星屑", "")}の道具`,
      desc: `${def.name.replace("星屑", "")}がもっと有利になる最高級の道具`,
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
  fishing: 900, archery: 750, golf: 600, bowling: 700,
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
  boxing: 750, billiards: 800, ski: 900, hitblow: 700,
  crash: 1000, tightrope: 900,
};

// Rival strength the fox chooses before the round: a
// stronger CPU rival holds a higher target and a higher
// rating, and beating it pays a bigger prize multiplier —
// so skilled foxes can stake their skill, not just coins.
// (An online rival, when one exists, keeps its own record
// and the 普通 multiplier.)
export const PLAY_RIVAL_LEVELS = [
  { id: "easy", name: "弱い", targetMul: 0.86, rating: 1350, winMul: 1.06 },
  { id: "normal", name: "普通", targetMul: 1, rating: 1500, winMul: 1.12 },
  { id: "hard", name: "強い", targetMul: 1.16, rating: 1680, winMul: 1.2 },
  { id: "master", name: "最強", targetMul: 1.2, rating: 1880, winMul: 1.3 },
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
  { id: "col-muryo", name: "無量大数の金の杯", desc: "広場の報酬 +3%（ずっと）", price: 1e68 },
  { id: "col-muryo2", name: "無量大数^2のダイヤの冠", desc: "広場の報酬 +3%（ずっと）", price: 1e136 },
  { id: "col-muryo3", name: "無量大数^3の金の玉座", desc: "広場の報酬 +3%（ずっと）", price: 1e204 },
  { id: "col-muryo4", name: "無量大数^4の高い塔", desc: "広場の報酬 +3%（ずっと）", price: 1e272 },
  { id: "col-muryo4x8", name: "宇宙まるごと", desc: "広場の報酬 +3%（ずっと）", price: 8e272 },
];
export const playCollectionBonus = (ownedCount: number): number =>
  1 + 0.03 * Math.max(0, Math.min(PLAY_COLLECTION.length, ownedCount));

export const playLeague = (rating: number): string =>
  rating >= 2200 ? "伝説"
  : rating >= 2000 ? "名人"
  : rating >= 1850 ? "ダイヤ"
  : rating >= 1700 ? "白金"
  : rating >= 1600 ? "金"
  : rating >= 1500 ? "銀"
  : "銅";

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

// Prize money (2026-12-20 minigame audit): settled from
// the score against the rival actually faced, not from a
// per-game ratio denominator. The old denominators made
// the same rival win pay 0.55x in one game and 5.15x in
// another, and a narrow loss still paid up to 4.6x.
// Now: a loss returns 0.72 * (score/rival)^2 of the fee
// (idle score 0 returns 0, a near-miss returns ~0.71x,
// bonuses included it is capped below the fee in
// play-ui), a draw 0.95x, and a win 1.0x rising with the
// margin toward 2.0x before the rival/bonus multiplier.
// Session simulation (score/rival normal, sd 0.2, normal
// rival winMul 1.12): equal skill returns ~96.5% with a
// ~49% win rate and ~41% winning 10-play sessions; mean
// ratio 1.15 returns ~125% at a ~76% win rate; mean
// ratio 0.85 returns ~68%. Rating-scaled CPU targets
// (below) pull a sustained winner back toward equal.
export const PLAY_MAX_MULT = 2.6;
export function playMatchRewardMult(
  score: number, rivalScore: number,
): number {
  // a 0-point rival is the extreme of the ratio, not a
  // zero reward: beating 0 pays like a rout, and 0-0 is
  // a draw like any other tie (round 62)
  if (!(rivalScore > 0))
    return Math.max(0, score) > 0 ? 2 : 0.95;
  const x = Math.max(0, score) / rivalScore;
  if (x <= 0) return 0;
  if (x < 1) return 0.72 * x * x;
  if (x === 1) return 0.95;
  return 1 + (1 - Math.exp(-(x - 1) * 1.6));
}
// CPU rival targets scale with the plaza rating (start
// 1500 = factor 1), so winning streaks field stronger
// rivals instead of farming a fixed target past an 85%
// win rate, and a losing player meets a reachable one.
export const playRivalRatingFactor = (rating: number): number =>
  Math.max(0.82, Math.min(1.45, 1 + (rating - 1500) / 1200));
// 今日のおすすめ: one plaza game a day (JST date) pays
// 1.25x rewards, rotating through every kind so the whole
// plaza gets played, not just the same favourite.
export const PLAY_FEATURED_BONUS = 1.25;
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
// +1% to the plaza prize, so even the highest
// shelf always does something visible. Applied after the
// reward curve and inside the total bonus cap (play-ui),
// so stacking gear tilts a session, never guarantees it.
export const playGearRewardBonus = (power: number): number =>
  1 + Math.max(0, power) * 0.01;

// 熱の段階 (2026-12-25 depth slice): the three published
// games with the fewest attempts and the highest luck share
// in one session — fishing (5 casts), putting (3 holes) and
// the kick duel (10 kicks) — gain a within-session stage.
// Consecutive quality successes raise the stage (0..3); each
// stage makes the next attempt numerically harder (fish pull,
// slope/grain/wind and cup size, keeper reach/reaction and
// meter speed) and pays a points bonus only for quality play
// (clean tension control, at-or-under par, corner or power
// zone). The base points are trimmed first, so even a perfect
// quality streak totals at or below the pre-change total for
// the same base points: the settlement ceiling and the
// expected return never rise, but skilled and poor play now
// separate by more than the old zero gap. A failure cools the
// stage back to 0 and the message names the next hand.
export type PlayDepthKind = "fishing" | "golf" | "soccerpk";
export const playDepthStage = (streak: number): number =>
  Math.max(0, Math.min(3, Math.floor(streak)));
export const playDepthDifficulty = (stage: number): number =>
  1 + 0.12 * playDepthStage(stage);
const PLAY_DEPTH_BASE_MUL: Record<PlayDepthKind, number> = {
  fishing: 0.94, golf: 0.94, soccerpk: 0.92,
};
export function playDepthPoints(
  kind: PlayDepthKind, base: number, stage: number,
  quality: boolean,
): { points: number; bonus: number } {
  const bonus = quality
    ? Math.round(base * 0.03 * playDepthStage(stage)) : 0;
  return {
    // capped at the base itself, so no single attempt and
    // no perfect streak ever beats the pre-change ceiling
    points: Math.min(base,
      Math.round(base * PLAY_DEPTH_BASE_MUL[kind]) + bonus),
    bonus,
  };
}

// 星屑防衛戦の永続強化: a run that holds waves carries
// home 守護の星屑, spent here on permanent defense-only
// upgrades that survive rebirth like the gear. Costs
// grow ×1.6 a level with no ceiling; effects taper
// (each level adds less than the last) while the endless
// waves keep scaling exponentially, so a maxed wall
// reaches further waves but never makes winning certain
// — the score itself decays past wave 5, keeping the
// rival contest and the settlement exactly as they are.
export interface DefenseUpgradeDef {
  id: string;
  name: string;
  mark: string;
  color: string;
  baseCost: number;
}
export const DEFENSE_UPGRADES: DefenseUpgradeDef[] = [
  { id: "wall", name: "城壁の積み", mark: "壁", color: "#00838f", baseCost: 8 },
  { id: "support", name: "援護砲の強化", mark: "援", color: "#43a047", baseCost: 10 },
  { id: "power", name: "弾の研磨", mark: "威", color: "#c62828", baseCost: 10 },
  { id: "frost", name: "凍結の強化", mark: "凍", color: "#29b6f6", baseCost: 9 },
  { id: "repair", name: "修復隊の強化", mark: "修", color: "#7e57c2", baseCost: 9 },
  { id: "harvest", name: "収穫の強化", mark: "収", color: "#f9a825", baseCost: 12 },
];
export const defenseUpgradeCost = (def: DefenseUpgradeDef, lv: number): number =>
  Math.round(def.baseCost * Math.pow(1.6, Math.max(0, lv)));
// the exact numbers the defense fight uses, per level
export const defenseWallBonus = (lv: number): number => lv * 12; // castle max +
export const defenseSupportMul = (lv: number): number =>
  0.45 + 0.3 * (1 - Math.pow(0.82, lv)); // 45% -> approaches 75%
export const defensePowerMul = (lv: number): number =>
  1 + 0.6 * (1 - Math.pow(0.88, lv)); // damage, approaches +60%
export const defenseFrostSec = (lv: number): number =>
  1.6 * (1 - Math.pow(0.85, lv)); // slow seconds on every hit
export const defenseRepairHeal = (lv: number): number => lv * 4; // per wave cleared
export const defenseHarvestMul = (lv: number): number => 1 + lv * 0.1;
// Score conversion (2026-12-21 monotony slice, same
// shape as boxing): permanent upgrades and gear let a
// run hold far more waves, so the plaza score is
// discounted back down — exactly 0.92 with no upgrades
// and no gear, about 0.74 at the full build (90 upgrade
// levels, top gear). Upgrades buy waves held and 守護の
// 星屑; they no longer buy settlement margin, so maxed
// skilled play settles at or below the equal-skill rate
// (measured table in DATA-PLAN). Kill score, wave bonus
// and the settlement formula itself are untouched.
export const defenseScoreDivisor = (
  upgradeLvTotal: number, gearPower: number,
): number => 1 +
  0.18 * Math.pow(Math.min(90, Math.max(0, upgradeLvTotal)) / 90, 1.3) +
  Math.max(0, gearPower) * 0.006;
export const defenseConvertScore = (
  raw: number, upgradeLvTotal: number, gearPower: number,
): number => Math.round(
  raw * 0.92 / defenseScoreDivisor(upgradeLvTotal, gearPower));
export function defenseUpgradeText(id: string, lv: number): string {
  switch (id) {
    case "wall": return `星屑城の体力上限 +${defenseWallBonus(lv)}`;
    case "support": return `自動援護射撃の威力 ${Math.round(defenseSupportMul(lv) * 100)}%`;
    case "power": return `全ての攻撃の威力 +${Math.round((defensePowerMul(lv) - 1) * 100)}%`;
    case "frost": return lv > 0
      ? `当てた敵を${defenseFrostSec(lv).toFixed(1)}秒、速度45%に鈍らせる`
      : "当てた敵を鈍らせる（まだなし）";
    case "repair": return `波を守り切るたび星屑城を${defenseRepairHeal(lv)}回復`;
    case "harvest": return `持ち帰る守護の星屑 +${lv * 10}%`;
    default: return "";
  }
}

// 星屑ボクシング: eight named opponents in a ladder.
// Beating one unlocks the next; every opponent grows
// 9% tougher per win against them, so even a maxed
// build never reaches a near-certain win. Every number
// here is the number the fight itself uses. Matches are
// three 35-second rounds with knockdowns (down three
// times = KO), stamina on both sides, a guard gauge and
// corner advice between rounds — no instant KO: even a
// perfect maxed build needs four counter windows and two
// knockdown counts against the weakest opponent.
export interface BoxingOpponentDef {
  tier: number;
  name: string;
  title: string;
  trait: string;
  hp: number;
  dmg: number;
  telegraphSec: number;
  idleSec: number;
  guardChip: number; // damage a guarded punch still deals
  counterGuard: number; // chance the first counter is guarded
  feint: number; // chance the telegraph switches side
  double: number; // chance of a second punch right after
  venue: string; // the ring this opponent calls home
  move: string; // signature punch, named on the card
  readStyle: string; // 読みの癖, shown on the select card
  readSkill: number; // 0..1, how hard repeated answers are read
  body: string;
  glove: string;
  accent: string;
  size: number; // silhouette scale
  accessory: "headband" | "ribbon" | "belt" | "shield" | "mask" | "scarf" | "crown" | "starcrown";
}
export const BOXING_OPPONENTS: BoxingOpponentDef[] = [
  { tier: 1, name: "ねこ", title: "駆け出し", trait: "素直な拳。まず読み方を覚えよう",
    venue: "横丁の小さなリング", move: "まっすぐ拳",
    readStyle: "読みは浅い。同じ反撃でも何度か通る", readSkill: 0.15,
    hp: 160, dmg: 14, telegraphSec: 0.62, idleSec: 0.62, guardChip: 2,
    counterGuard: 0.08, feint: 0, double: 0.18, body: "#8d6e63", glove: "#e53935",
    accent: "#ffd54f", size: 0.94, accessory: "headband" },
  { tier: 2, name: "うさぎ", title: "速足", trait: "予告が短く手数が多い。軽い拳",
    venue: "夕焼け埠頭のリング", move: "速足の二連打",
    readStyle: "よける方向の癖をすぐ覚える", readSkill: 0.35,
    hp: 140, dmg: 11, telegraphSec: 0.48, idleSec: 0.5, guardChip: 2,
    counterGuard: 0.05, feint: 0.05, double: 0.25, body: "#f48fb1", glove: "#8e24aa",
    accent: "#ffffff", size: 0.88, accessory: "ribbon" },
  { tier: 3, name: "くま", title: "重拳", trait: "遅いが一発が重い。ガードも崩れる",
    venue: "石切り場の特設リング", move: "岩砕きの重拳",
    readStyle: "ガード越しの攻めを嫌い、重拳で答える", readSkill: 0.3,
    hp: 175, dmg: 15, telegraphSec: 0.72, idleSec: 0.95, guardChip: 2,
    counterGuard: 0.1, feint: 0, double: 0.05, body: "#5d4037", glove: "#263238",
    accent: "#ff8a65", size: 1.14, accessory: "belt" },
  { tier: 4, name: "かめ", title: "鉄壁", trait: "ガードが硬く、カウンターも受け止める",
    venue: "城門前の石畳リング", move: "鉄壁の受け止め",
    readStyle: "同じ反撃は受け止める。散らすと通る", readSkill: 0.55,
    hp: 160, dmg: 11, telegraphSec: 0.6, idleSec: 0.8, guardChip: 1,
    counterGuard: 0.4, feint: 0.05, double: 0.1, body: "#546e7a", glove: "#00838f",
    accent: "#b0bec5", size: 1.05, accessory: "shield" },
  { tier: 5, name: "りす", title: "フェイント", trait: "光る拳が途中で入れ替わる",
    venue: "霧の橋の上のリング", move: "霧隠れの入れ替え拳",
    readStyle: "フェイントの読み合いが得意。肩の動きを見る", readSkill: 0.65,
    hp: 155, dmg: 12, telegraphSec: 0.55, idleSec: 0.72, guardChip: 2,
    counterGuard: 0.15, feint: 0.38, double: 0.15, body: "#3949ab", glove: "#00acc1",
    accent: "#80deea", size: 0.96, accessory: "mask" },
  { tier: 6, name: "はやぶさ", title: "連打", trait: "よけた直後に二発目が来る",
    venue: "祭り広場の仮設リング", move: "祭り太鼓の連打",
    readStyle: "反撃のあとの二発目まで読んで連打する", readSkill: 0.6,
    hp: 175, dmg: 12, telegraphSec: 0.52, idleSec: 0.6, guardChip: 2,
    counterGuard: 0.15, feint: 0.1, double: 0.48, body: "#c62828", glove: "#f9a825",
    accent: "#ffecb3", size: 1.0, accessory: "scarf" },
  { tier: 7, name: "おおかみ", title: "王者", trait: "速く重く、フェイントと連打も混ざる",
    venue: "大きな城の大広間リング", move: "強い三連撃",
    readStyle: "攻撃も防御も癖を覚える王者の読み", readSkill: 0.8,
    hp: 240, dmg: 19, telegraphSec: 0.5, idleSec: 0.66, guardChip: 1,
    counterGuard: 0.25, feint: 0.22, double: 0.3, body: "#4527a0", glove: "#ffd54f",
    accent: "#ffe082", size: 1.1, accessory: "crown" },
  { tier: 8, name: "らいおん", title: "伝説", trait: "全ての技を持つ伝説。再戦でさらに強くなる",
    venue: "空の上のリング", move: "伝説の拳",
    readStyle: "全ての癖を読む伝説。同じ手は二度通らない", readSkill: 0.95,
    hp: 350, dmg: 26, telegraphSec: 0.44, idleSec: 0.52, guardChip: 1,
    counterGuard: 0.42, feint: 0.34, double: 0.45, body: "#212121", glove: "#e3c565",
    accent: "#fff8e1", size: 1.16, accessory: "starcrown" },
];
export const boxingScoreMul = (tier: number): number =>
  1 + 0.03 * Math.max(0, tier - 1);
// 拳の星屑 carried home: a win pays by tier, knockdowns
// pay even in defeat, idling pays exactly nothing.
export const boxingShardGain = (
  tier: number, win: boolean, downsDealt: number, counters: number,
): number => (win ? 5 + 3 * tier : 0) + downsDealt * 2 +
  (win ? 0 : Math.floor(counters / 8));

// Bout score: what the fight itself was worth, before
// conversion. Damage dealt is a share of the opponent's
// health, and the counter/perfect terms are capped, so a
// long rematch cannot farm score by stretching the bout.
export const boxingRawScore = (
  dealtFrac: number, counters: number, perfects: number,
  downsDealt: number, result: "win" | "lose" | "draw",
  hpFrac: number, tier: number,
): number => Math.round((
  Math.min(1, Math.max(0, dealtFrac)) * 310 +
  Math.min(counters, 16) * 4 + Math.min(perfects, 10) * 6 +
  downsDealt * 45 +
  (result === "win" ? 120 : result === "draw" ? 55 : 0) +
  (result === "win" ? Math.max(0, hpFrac) * 55 : 0)
) * (1 + 0.02 * Math.max(0, tier - 1)));
// Score conversion (2026-12-21 settlement fix, same shape
// as the slash arena): the raw score grows with the
// permanent upgrades and the gear shelf, so it is divided
// back down — 1 with no upgrades and no gear (the first
// bouts convert exactly as scored), about 1.37 at the
// full build (90 upgrade levels, top gear). Upgrades buy
// wins and shards; they no longer buy settlement margin,
// so maxed skilled play settles at or below the equal-
// skill rate in every mode (measured table in DATA-PLAN).
export const boxingScoreDivisor = (
  upgradeLvTotal: number, gearPower: number,
): number => 1 +
  0.30 * Math.pow(Math.min(90, Math.max(0, upgradeLvTotal)) / 90, 1.3) +
  Math.max(0, gearPower) * 0.006;
export const boxingConvertScore = (
  raw: number, upgradeLvTotal: number, gearPower: number,
): number => Math.round(
  raw / boxingScoreDivisor(upgradeLvTotal, gearPower));
// 勝ち抜き挑戦: one fee, from the chosen opponent up to
// the eighth in a row, health carried with a 30% heal on
// each win and a continue / cash-out choice. The score is
// the mean of the won bouts plus a capped streak bonus; a
// lost or drawn bout mixes in at half weight, so pushing
// on can lower the settlement. Shards pay per bout plus a
// streak bonus, and every beaten opponent learns one
// rematch stage.
export const BOXING_STREAK_HEAL = 0.3;
export const boxingStreakScore = (
  wonScores: number[], lostScore: number | null,
): number => {
  const wins = wonScores.length;
  const bonus = Math.min(54, 18 * Math.max(0, wins - 1));
  const sum = wonScores.reduce((a, b) => a + b, 0);
  if (lostScore === null)
    return Math.round(sum / Math.max(1, wins) + bonus);
  return Math.round((sum + 0.5 * lostScore) / (wins + 0.5) + bonus);
};
export const boxingStreakShardBonus = (wins: number): number =>
  Math.max(0, wins) * Math.max(0, wins - 1);
// 真剣勝負: only opponents already beaten, and they come
// with one extra rematch stage of learning. Shards pay
// half again as much; the score is divided by 1.15 so the
// settlement expectation stays at or below a plain bout.
export const BOXING_SHIN_SCORE_DIVISOR = 1.15;
export const BOXING_SHIN_SHARD_MUL = 1.5;

// 星屑ボクシングの永続強化: 拳の星屑 spent on permanent
// boxing-only upgrades that survive rebirth. Costs grow
// ×1.6 a level with no ceiling; effects taper while the
// champion keeps scaling, so the ladder never becomes a
// formality.
export interface BoxingUpgradeDef {
  id: string;
  name: string;
  mark: string;
  color: string;
  baseCost: number;
}
export const BOXING_UPGRADES: BoxingUpgradeDef[] = [
  { id: "fist", name: "拳の研ぎ", mark: "拳", color: "#c62828", baseCost: 10 },
  { id: "chin", name: "顎の鍛え", mark: "顎", color: "#5d4037", baseCost: 9 },
  { id: "foot", name: "足さばきの強化", mark: "足", color: "#00838f", baseCost: 9 },
  { id: "lung", name: "肺活量の強化", mark: "肺", color: "#43a047", baseCost: 10 },
  { id: "recover", name: "回復の水", mark: "回", color: "#7e57c2", baseCost: 8 },
  { id: "harvest", name: "収穫の袋", mark: "収", color: "#f9a825", baseCost: 12 },
];
export const boxingUpgradeCost = (def: BoxingUpgradeDef, lv: number): number =>
  Math.round(def.baseCost * Math.pow(1.6, Math.max(0, lv)));
// the exact numbers the boxing match uses, per level
export const boxingFistMul = (lv: number): number =>
  1 + 0.45 * (1 - Math.pow(0.88, lv)); // punch damage, approaches +45%
export const boxingChinBonus = (lv: number): number => lv * 6; // max HP +
export const boxingFootSec = (lv: number): number =>
  0.3 * (1 - Math.pow(0.85, lv)); // counter window +, approaches +0.3s
export const boxingLungBonus = (lv: number): number => lv * 6; // stamina max +
export const boxingRecoverHeal = (lv: number): number => lv * 4; // per round break
export const boxingHarvestMul = (lv: number): number => 1 + lv * 0.1;
export function boxingUpgradeText(id: string, lv: number): string {
  switch (id) {
    case "fist": return `パンチの威力 +${Math.round((boxingFistMul(lv) - 1) * 100)}%`;
    case "chin": return `体力上限 +${boxingChinBonus(lv)}`;
    case "foot": return lv > 0
      ? `カウンターの隙が${boxingFootSec(lv).toFixed(2)}秒長くなる`
      : "カウンターの隙が長くなる（まだなし）";
    case "lung": return `スタミナ上限 +${boxingLungBonus(lv)}`;
    case "recover": return `ラウンドの合間に体力+${boxingRecoverHeal(lv)}回復`;
    case "harvest": return `持ち帰る拳の星屑 +${lv * 10}%`;
    default: return "";
  }
}

// 星屑バッティング: eight pitchers on a ladder, each with a
// pitch mix, a ball rate (pitches outside the zone that must
// be taken), and a target score over 12 pitches. Beating one
// opens the next; every win against the same pitcher makes
// them learn (faster, more balls, higher target), so max
// build never farms a certain win. Matches carry home
// 打撃の星屑 for permanent batting upgrades that survive
// rebirth.
export type BattingPitchKind = "straight" | "fast" | "curve" | "slow" | "fork";
export interface BattingPitcherDef {
  tier: number;
  name: string;
  title: string;
  trait: string;
  signature: string; // 得意球
  habit: string; // 構えの癖
  stadium: string;
  durMul: number; // pitch flight time multiplier (lower = faster)
  ballRate: number;
  target: number; // raw points over 12 pitches to win
  mix: Partial<Record<BattingPitchKind, number>>;
  body: string;
  cap: string;
  accent: string;
  sky: [string, string];
  size: number;
}
export const BATTING_PITCHERS: BattingPitcherDef[] = [
  { tier: 1, name: "ねこ", title: "駆け出し", trait: "素直な直球が中心。まず芯で捉えよう",
    signature: "まっすぐ直球", habit: "大きく振りかぶる",
    stadium: "大きなドーム", durMul: 1.05, ballRate: 0.08, target: 1300,
    mix: { straight: 6, slow: 2, curve: 2 },
    body: "#8d6e63", cap: "#e53935", accent: "#ffd54f",
    sky: ["#0d2137", "#1b4f72"], size: 0.94 },
  { tier: 2, name: "りす", title: "変化球", trait: "大きく曲がる球で狙いを外してくる",
    signature: "大きく曲がる変化球", habit: "横からしなる腕",
    stadium: "曲線スタジアム", durMul: 1.0, ballRate: 0.12, target: 1550,
    mix: { straight: 3, curve: 5, slow: 2 },
    body: "#f48fb1", cap: "#8e24aa", accent: "#ffffff",
    sky: ["#1a1033", "#4a148c"], size: 0.88 },
  { tier: 3, name: "うま", title: "速い球", trait: "速い直球と緩い球の緩急",
    signature: "うなる豪速球", habit: "高く上げる足",
    stadium: "疾風ドーム", durMul: 0.88, ballRate: 0.1, target: 1750,
    mix: { fast: 5, straight: 3, slow: 2 },
    body: "#5d4037", cap: "#263238", accent: "#ff8a65",
    sky: ["#102027", "#37474f"], size: 1.14 },
  { tier: 4, name: "ふくろう", title: "落ちる球", trait: "手元で落ちる球に手を出させる",
    signature: "手元で落ちる球", habit: "低く沈む構え",
    stadium: "滝の球場", durMul: 0.95, ballRate: 0.14, target: 1900,
    mix: { fork: 5, straight: 3, curve: 2 },
    body: "#546e7a", cap: "#00838f", accent: "#b0bec5",
    sky: ["#0a2e3a", "#00695c"], size: 1.05 },
  { tier: 5, name: "しか", title: "緩急", trait: "緩い球と速球を行き来する読み合い",
    signature: "緩急の切り替え", habit: "ゆったりした間合い",
    stadium: "夕凪スタジアム", durMul: 0.93, ballRate: 0.16, target: 2050,
    mix: { slow: 4, fast: 3, curve: 3 },
    body: "#3949ab", cap: "#00acc1", accent: "#80deea",
    sky: ["#2e1a47", "#ad1457"], size: 0.96 },
  { tier: 6, name: "きつね", title: "上手", trait: "球種が多く、ボール球も混ぜてくる",
    signature: "球種の使い分け", habit: "指先を見せない握り",
    stadium: "匠のドーム", durMul: 0.88, ballRate: 0.18, target: 2200,
    mix: { curve: 3, fork: 3, fast: 2, slow: 2 },
    body: "#c62828", cap: "#f9a825", accent: "#ffecb3",
    sky: ["#1b0f2e", "#6a1b9a"], size: 1.0 },
  { tier: 7, name: "はやぶさ", title: "一番の投手", trait: "速く、落ちて、曲がる。見極めが要る",
    signature: "一番速い球", habit: "静かな構え",
    stadium: "大きな球場", durMul: 0.82, ballRate: 0.2, target: 2350,
    mix: { fast: 4, fork: 3, curve: 3 },
    body: "#4527a0", cap: "#ffd54f", accent: "#ffe082",
    sky: ["#0b1030", "#283593"], size: 1.1 },
  { tier: 8, name: "わし", title: "伝説の投手", trait: "全ての球種を持つ伝説。再戦でさらに読んでくる",
    signature: "伝説の変化球", habit: "影に溶ける構え",
    stadium: "変化球ドーム", durMul: 0.76, ballRate: 0.22, target: 2500,
    mix: { fast: 3, fork: 3, curve: 2, slow: 2 },
    body: "#212121", cap: "#e3c565", accent: "#fff8e1",
    sky: ["#050510", "#311b92"], size: 1.16 },
];
export const battingScoreMul = (tier: number): number =>
  0.33 * (1 + 0.05 * Math.max(0, tier - 1));
// Score conversion (cg-bat-convert-1221): permanent
// upgrades and gear widen the timing window and raise raw
// points, so the plaza score is discounted by both —
// otherwise a maxed build settles far above the equal-
// skill principle against the 800-point rival. The
// divisor is exactly 1 with no upgrades and no gear, so
// the first match is never discounted; at the maximum
// (90 upgrade levels, gear power 11) it is about 1.66.
// Upgrades still buy wins and 打撃の星屑, not coin profit.
export const battingScoreDivisor = (
  upgradeLvTotal: number, gearPower: number,
): number =>
  1 + 0.55 * Math.pow(Math.min(90, Math.max(0, upgradeLvTotal)) / 90, 1.3) +
  Math.max(0, gearPower) * 0.01;
export const battingConvertScore = (
  raw: number, tier: number, upgradeLvTotal: number, gearPower: number,
): number => Math.round(
  raw * battingScoreMul(tier) /
  battingScoreDivisor(upgradeLvTotal, gearPower));
// Rematch learning (cg-bat-rematch-0210): every win against
// the same pitcher raises the target 13%, adds 3 points of
// ball rate, quickens the flight 5.5%, sharpens the lane /
// timing read 18%, and disguises the release so the timing
// window shrinks 3%. Measured with max upgrades + max gear
// + skilled play (DATA-PLAN 2026-12-21): every pitcher is
// under 85% win rate by rematch 段階5, and all but the first
// pitcher by 段階3, so no pitcher stays a certain-win farm.
export const battingTarget = (base: number, rematchLv: number): number =>
  Math.round(base * Math.pow(1.13, Math.max(0, rematchLv)));
export const battingBallRate = (base: number, rematchLv: number): number =>
  Math.min(0.45, base + Math.max(0, rematchLv) * 0.03);
export const battingDurMul = (base: number, rematchLv: number): number =>
  base * Math.pow(0.945, Math.max(0, rematchLv));
export const battingReadMul = (tier: number, rematchLv: number): number =>
  (0.7 + tier * 0.08) * (1 + Math.max(0, rematchLv) * 0.18);
export const battingWindowMul = (rematchLv: number): number =>
  Math.pow(0.97, Math.max(0, rematchLv));
// 打撃の星屑 carried home: a win pays by tier, home runs
// pay even in defeat, idling pays exactly nothing.
export const battingShardGain = (
  tier: number, win: boolean, homeRuns: number, perfects: number,
): number => (win ? 5 + 3 * tier : 0) + homeRuns * 2 +
  (win ? 0 : Math.floor(perfects / 2));

export interface BattingUpgradeDef {
  id: string;
  name: string;
  mark: string;
  color: string;
  baseCost: number;
}
export const BATTING_UPGRADES: BattingUpgradeDef[] = [
  { id: "core", name: "芯の強化", mark: "芯", color: "#c62828", baseCost: 10 },
  { id: "eye", name: "目の強化", mark: "目", color: "#00838f", baseCost: 9 },
  { id: "arm", name: "腕の強化", mark: "腕", color: "#5d4037", baseCost: 10 },
  { id: "focus", name: "集中の強化", mark: "集", color: "#43a047", baseCost: 8 },
  { id: "step", name: "踏み込みの強化", mark: "踏", color: "#7e57c2", baseCost: 9 },
  { id: "harvest", name: "収穫の袋", mark: "収", color: "#f9a825", baseCost: 12 },
];
export const battingUpgradeCost = (def: BattingUpgradeDef, lv: number): number =>
  Math.round(def.baseCost * Math.pow(1.6, Math.max(0, lv)));
// the exact numbers the batting match uses, per level
export const battingCoreSec = (lv: number): number =>
  0.03 * (1 - Math.pow(0.85, lv)); // timing window +, approaches +0.03s
export const battingEyeTell = (lv: number): number =>
  Math.min(0.45, lv * 0.05); // ball drift shows this much earlier (fraction)
export const battingArmMul = (lv: number): number =>
  1 + 0.3 * (1 - Math.pow(0.88, lv)); // hit points, approaches +30%
export const battingFocusMul = (lv: number): number =>
  1 + lv * 0.04; // combo bonus multiplier
export const battingStepSec = (lv: number): number =>
  0.02 * (1 - Math.pow(0.85, lv)); // late-side window +, approaches +0.02s
export const battingHarvestMul = (lv: number): number => 1 + lv * 0.1;
export function battingUpgradeText(id: string, lv: number): string {
  switch (id) {
    case "core": return `芯の猶予 +${battingCoreSec(lv).toFixed(3)}秒`;
    case "eye": return lv > 0
      ? `ボール球の逸れが${Math.round(battingEyeTell(lv) * 100)}%早く見える`
      : "ボール球の逸れが早く見える（まだなし）";
    case "arm": return `打球の得点 +${Math.round((battingArmMul(lv) - 1) * 100)}%`;
    case "focus": return `連続安打の上乗せ +${lv * 4}%`;
    case "step": return `遅い側の猶予 +${battingStepSec(lv).toFixed(3)}秒`;
    case "harvest": return `持ち帰る打撃の星屑 +${lv * 10}%`;
    default: return "";
  }
}


// 星屑キック対決: eight keepers on a ladder, ten kicks each.
// The keeper reads the kicker's side/height habits and has
// a personal tendency (leans left, stays centre, reacts
// late...); a feint shows the keeper's lean before the
// kick at the cost of a faster power meter, and power
// trades placement scatter against the keeper's reach and
// reaction. Beating a keeper opens the next; every win
// against the same keeper teaches them (higher target,
// longer reach, sharper read and reaction, feint
// resistance), so max build never farms a certain win.
// Matches carry home 蹴の星屑 for permanent PK upgrades
// that survive rebirth.
export interface PkKeeperDef {
  tier: number;
  name: string;
  title: string;
  trait: string;
  signature: string; // the read this keeper is known for
  habit: string; // the stance shown before the kick
  look: number; // drawing variant: ears, kit, gloves, stance
  stadium: string;
  reach: number; // save radius around the dive point
  read: number; // habit-reading strength
  feintWeak: number; // chance a feint locks the dive
  bias: [number, number, number]; // dive tendency L/C/R
  react: number; // late correction toward the ball
  target: number; // raw points over 10 kicks to win
  body: string;
  cap: string;
  accent: string;
  sky: [string, string];
  size: number;
}
export const PK_KEEPERS: PkKeeperDef[] = [
  { tier: 1, name: "いぬ", title: "駆け出し", trait: "左へ跳びがち。重心も素直",
    signature: "左へ跳びつく読み", habit: "大きく広げた両手", look: 0,
    stadium: "大きな球場", reach: 96, read: 0.7, feintWeak: 0.55,
    bias: [1.5, 0.5, 0.8], react: 0.12, target: 1200,
    body: "#8d6e63", cap: "#e53935", accent: "#ffd54f",
    sky: ["#0d2137", "#1b4f72"], size: 0.94 },
  { tier: 2, name: "ねこ", title: "真ん中残り", trait: "真ん中に残って様子を見る",
    signature: "真ん中残りの我慢", habit: "低く構えた両手", look: 1,
    stadium: "月見スタジアム", reach: 100, read: 0.85, feintWeak: 0.5,
    bias: [0.7, 1.6, 0.7], react: 0.15, target: 1550,
    body: "#f48fb1", cap: "#8e24aa", accent: "#ffffff",
    sky: ["#1a1033", "#4a148c"], size: 0.9 },
  { tier: 3, name: "くま", title: "巨漢", trait: "体が大きく届く範囲が広い",
    signature: "大きな体での範囲", habit: "肩を張った構え", look: 2,
    stadium: "岩山ドーム", reach: 110, read: 0.8, feintWeak: 0.45,
    bias: [1.0, 0.6, 1.2], react: 0.16, target: 1700,
    body: "#5d4037", cap: "#263238", accent: "#ff8a65",
    sky: ["#102027", "#37474f"], size: 1.16 },
  { tier: 4, name: "はやぶさ", title: "反応", trait: "蹴ってから伸びてくる反応の速さ",
    signature: "蹴ってからの伸び", habit: "つま先立ちの構え", look: 3,
    stadium: "疾風スタジアム", reach: 106, read: 1.05, feintWeak: 0.35,
    bias: [1.1, 0.5, 1.1], react: 0.22, target: 1825,
    body: "#546e7a", cap: "#00838f", accent: "#b0bec5",
    sky: ["#0a2e3a", "#00695c"], size: 1.0 },
  { tier: 5, name: "ふくろう", title: "読み", trait: "蹴る癖を覚えて先に跳ぶ",
    signature: "蹴る癖の読み", habit: "片手を前に出した構え", look: 4,
    stadium: "夕凪スタジアム", reach: 108, read: 1.3, feintWeak: 0.3,
    bias: [1.0, 0.7, 1.0], react: 0.24, target: 1950,
    body: "#3949ab", cap: "#00acc1", accent: "#80deea",
    sky: ["#2e1a47", "#ad1457"], size: 0.98 },
  { tier: 6, name: "かめ", title: "冷静", trait: "フェイントにほとんど乗らない",
    signature: "フェイントへの冷静さ", habit: "静かに構えた両手", look: 5,
    stadium: "霧のスタジアム", reach: 114, read: 1.2, feintWeak: 0.18,
    bias: [0.9, 0.8, 1.1], react: 0.26, target: 2075,
    body: "#c62828", cap: "#f9a825", accent: "#ffecb3",
    sky: ["#1b0f2e", "#6a1b9a"], size: 1.02 },
  { tier: 7, name: "おおかみ", title: "一番の守り手", trait: "読みも反応も届く範囲も一級",
    signature: "読みと反応の両立", habit: "静かな構え", look: 6,
    stadium: "大きな球場", reach: 120, read: 1.4, feintWeak: 0.22,
    bias: [1.05, 0.6, 1.05], react: 0.3, target: 2200,
    body: "#4527a0", cap: "#ffd54f", accent: "#ffe082",
    sky: ["#0b1030", "#283593"], size: 1.1 },
  { tier: 8, name: "ぞう", title: "伝説の守り手", trait: "全てを読む伝説。再戦でさらに読んでくる",
    signature: "全てを読む守り", habit: "影に溶ける構え", look: 7,
    stadium: "守りのドーム", reach: 128, read: 1.55, feintWeak: 0.12,
    bias: [1.0, 0.7, 1.0], react: 0.34, target: 2325,
    body: "#212121", cap: "#e3c565", accent: "#fff8e1",
    sky: ["#050510", "#311b92"], size: 1.14 },
];
export const pkScoreMul = (tier: number): number =>
  0.44 * (1 + 0.05 * Math.max(0, tier - 1));
// Score conversion (cg-pk-convert-1221): permanent
// upgrades and gear shrink the scatter and the keeper's
// reach and raise raw points (gear alone adds 8 points a
// goal per tier), so the plaza score is discounted by
// both — otherwise a maxed build settles far above the
// equal-skill principle against the 850-point rival. The
// divisor is exactly 1 with no upgrades and no gear, so
// the first match converts at the plain rate; at the
// maximum (90 upgrade levels, gear power 11) it is about
// 2.07. Upgrades still buy wins and 蹴の星屑, not coin
// profit (measured table in DATA-PLAN 2026-12-21).
export const pkScoreDivisor = (
  upgradeLvTotal: number, gearPower: number,
): number =>
  1 + 0.85 * Math.pow(Math.min(90, Math.max(0, upgradeLvTotal)) / 90, 1.3) +
  Math.max(0, gearPower) * 0.02;
export const pkConvertScore = (
  raw: number, tier: number, upgradeLvTotal: number, gearPower: number,
): number => Math.round(
  raw * pkScoreMul(tier) /
  pkScoreDivisor(upgradeLvTotal, gearPower));
// 勝ち抜き挑戦: one fee, from the chosen keeper up to the
// eighth in a row, with a continue / cash-out choice
// after every win. The score is the mean of the won
// matches plus a capped streak bonus; a lost match mixes
// in at half weight, so pushing on can lower the
// settlement. Shards pay per match plus a streak bonus,
// and every beaten keeper learns one rematch stage.
export const pkStreakScore = (
  wonScores: number[], lostScore: number | null,
): number => {
  const wins = wonScores.length;
  const bonus = Math.min(36, 12 * Math.max(0, wins - 1));
  const sum = wonScores.reduce((a, b) => a + b, 0);
  if (lostScore === null)
    return Math.round(sum / Math.max(1, wins) + bonus);
  return Math.round((sum + 0.5 * lostScore) / (wins + 0.5) + bonus);
};
export const pkStreakShardBonus = (wins: number): number =>
  Math.max(0, wins) * Math.max(0, wins - 1);
// 真剣勝負: only keepers already beaten, and they come
// with one extra rematch stage of learning. Shards pay
// half again as much; the score is divided by 1.15 so the
// settlement expectation stays at or below a plain match.
export const PK_SHIN_SCORE_DIVISOR = 1.15;
export const PK_SHIN_SHARD_MUL = 1.5;
// Rematch learning (cg-pk-rematch-1221): every win against
// the same keeper raises the target 14%, lengthens the
// reach 4%, sharpens the habit read 18%, adds late
// reaction, and hardens feint resistance. Measured with
// max upgrades + max gear + skilled play (DATA-PLAN
// 2026-12-21): every keeper is under an 85% win rate by
// rematch 段階5, and all but the first two by 段階3, so no
// keeper stays a certain-win farm.
export const pkTarget = (base: number, rematchLv: number): number =>
  Math.round(base * Math.pow(1.14, Math.max(0, rematchLv)));
export const pkReach = (base: number, rematchLv: number): number =>
  base * Math.pow(1.04, Math.max(0, rematchLv));
export const pkReadMul = (base: number, rematchLv: number): number =>
  base * Math.pow(1.18, Math.max(0, rematchLv));
export const pkReact = (base: number, rematchLv: number): number =>
  Math.min(0.55, base + Math.max(0, rematchLv) * 0.022);
export const pkFeintWeak = (base: number, rematchLv: number): number =>
  base * Math.pow(0.86, Math.max(0, rematchLv));
// 蹴の星屑 carried home: a win pays by tier, corner goals
// pay even in defeat, idling pays exactly nothing.
export const pkShardGain = (
  tier: number, win: boolean, goals: number, corners: number,
): number => (win ? 5 + 3 * tier : 0) + corners * 2 +
  (win ? 0 : Math.floor(goals / 3));

export interface PkUpgradeDef {
  id: string;
  name: string;
  mark: string;
  color: string;
  baseCost: number;
}
export const PK_UPGRADES: PkUpgradeDef[] = [
  { id: "accuracy", name: "精度の強化", mark: "精", color: "#c62828", baseCost: 10 },
  { id: "power", name: "威力の強化", mark: "威", color: "#5d4037", baseCost: 10 },
  { id: "read", name: "読みの強化", mark: "読", color: "#00838f", baseCost: 9 },
  { id: "feint", name: "フェイントの強化", mark: "誘", color: "#7e57c2", baseCost: 9 },
  { id: "focus", name: "集中の強化", mark: "集", color: "#43a047", baseCost: 8 },
  { id: "harvest", name: "収穫の袋", mark: "収", color: "#f9a825", baseCost: 12 },
];
export const pkUpgradeCost = (def: PkUpgradeDef, lv: number): number =>
  Math.round(def.baseCost * Math.pow(1.6, Math.max(0, lv)));
// the exact numbers the PK match uses, per level
export const pkAccuracyMul = (lv: number): number =>
  1 - 0.35 * (1 - Math.pow(0.88, lv)); // aim scatter, approaches -35%
export const pkPowerReachMul = (lv: number): number =>
  1 - 0.18 * (1 - Math.pow(0.88, lv)); // keeper reach, approaches -18%
export const pkReadHint = (lv: number): number =>
  Math.min(0.6, lv * 0.04); // chance the lean hint tells the truth
export const pkFeintMul = (lv: number): number =>
  1 + 0.4 * (1 - Math.pow(0.88, lv)); // feint bite, approaches +40%
export const pkFocusMul = (lv: number): number =>
  1 + lv * 0.04; // combo bonus multiplier
export const pkHarvestMul = (lv: number): number => 1 + lv * 0.1;
export function pkUpgradeText(id: string, lv: number): string {
  switch (id) {
    case "accuracy":
      return `狙いの散り -${Math.round((1 - pkAccuracyMul(lv)) * 100)}%`;
    case "power":
      return `キーパーの届く範囲 -${Math.round((1 - pkPowerReachMul(lv)) * 100)}%`;
    case "read": return lv > 0
      ? `重心の本物が${Math.round(pkReadHint(lv) * 100)}%の確率で分かる`
      : "重心の本物が分かるようになる（まだなし）";
    case "feint":
      return `フェイントに乗る確率 +${Math.round((pkFeintMul(lv) - 1) * 100)}%`;
    case "focus": return `連続ゴールの上乗せ +${lv * 4}%`;
    case "harvest": return `持ち帰る蹴の星屑 +${lv * 10}%`;
    default: return "";
  }
}

// 星屑エアホッケー: eight named opponents on a ladder,
// first to five goals in 75 seconds. The old single
// keeper was judged too strong for a first match, so the
// ladder starts with a slow, honest keeper a beginner can
// score on and climbs to opponents who feint, bank shots
// off the wall, change shot speed, shade their guard
// toward the player's favourite side, and position deep
// or pressing by habit. Beating one opens the next table;
// every win against the same opponent teaches them
// (faster mallet, smaller guard and aim error, quicker
// reaction, more feints and bank shots, sharper habit
// reading), so a maxed build never farms a certain win.
// Matches carry home 氷の星屑 for permanent hockey
// upgrades that survive rebirth. Every number here is
// the number the match itself uses.
export interface HockeyOpponentDef {
  tier: number;
  name: string;
  title: string;
  trait: string;
  signature: string; // 得意な読み
  stance: string; // 構え
  readStyle: string; // 読みの癖 shown on the card
  readSkill: number; // reading strength 0..1
  look: number; // 姿の描き分け番号
  table: string;
  speed: number; // mallet top speed, px/s
  err: number; // guard prediction error amplitude, px
  aimErr: number; // shot aim error amplitude, px
  reactSec: number; // seconds between plan refreshes
  guardY: number; // home guard line depth from the top
  press: number; // attack speed multiplier
  feint: number; // chance an attack fakes its aim first
  wall: number; // chance an attack banks off a side wall
  slow: number; // chance an attack is a soft tap
  read: number; // habit-reading strength
  malletR: number;
  goalHalf: number; // half the goal mouth, both ends
  shotMul: number; // outgoing puck speed multiplier
  body: string;
  mallet: string;
  accent: string;
  tableColors: [string, string];
  accessory: "headband" | "ribbon" | "belt" | "shield" | "mask" | "scarf" | "crown" | "starcrown";
}
export const HOCKEY_OPPONENTS: HockeyOpponentDef[] = [
  { tier: 1, name: "ぺんぎん", title: "駆け出し", trait: "素直に真ん中を守る。速い球と隅狙いに追いつけない",
    signature: "真ん中を守る素直さ", stance: "低く構えた両手", readStyle: "読みは浅い。同じ狙いでも何度か通る", readSkill: 0.15, look: 0,
    table: "氷のリンク", speed: 252, err: 96, aimErr: 95, reactSec: 0.34,
    guardY: 88, press: 0.85, feint: 0, wall: 0, slow: 0.1, read: 0.2,
    malletR: 27, goalHalf: 114, shotMul: 0.85,
    body: "#8d6e63", mallet: "#e53935", accent: "#ffd54f",
    tableColors: ["#0d2b4c", "#14508c"], accessory: "headband" },
  { tier: 2, name: "うさぎ", title: "速足", trait: "左右へよく動く。動きすぎて真ん中が空く",
    signature: "左右の往復", stance: "つま先立ちの構え", readStyle: "左右の偏りを覚える", readSkill: 0.3, look: 1,
    table: "月見リンク", speed: 282, err: 86, aimErr: 80, reactSec: 0.33,
    guardY: 80, press: 0.98, feint: 0.04, wall: 0.05, slow: 0.12, read: 0.35,
    malletR: 28, goalHalf: 110, shotMul: 0.92,
    body: "#f48fb1", mallet: "#8e24aa", accent: "#ffffff",
    tableColors: ["#1a1033", "#4a148c"], accessory: "ribbon" },
  { tier: 3, name: "くま", title: "重い一打", trait: "守りは遅いが一打が重く、まっすぐ押し込んでくる",
    signature: "重い押し込み", stance: "肩を張った構え", readStyle: "真ん中狙いと緩い球を読む", readSkill: 0.38, look: 2,
    table: "岩山リンク", speed: 318, err: 72, aimErr: 62, reactSec: 0.29,
    guardY: 94, press: 1.08, feint: 0.03, wall: 0.08, slow: 0.05, read: 0.4,
    malletR: 33, goalHalf: 108, shotMul: 1.18,
    body: "#5d4037", mallet: "#263238", accent: "#ff8a65",
    tableColors: ["#102027", "#37474f"], accessory: "belt" },
  { tier: 4, name: "かめ", title: "鉄壁", trait: "ゴール前に深く構え、壁際の球も拾う。隅の読みが要る",
    signature: "壁際の拾い", stance: "盾を前に出した構え", readStyle: "壁反射の先で待つ読み", readSkill: 0.5, look: 3,
    table: "滝のリンク", speed: 355, err: 58, aimErr: 58, reactSec: 0.25,
    guardY: 64, press: 0.92, feint: 0.06, wall: 0.12, slow: 0.18, read: 0.55,
    malletR: 31, goalHalf: 104, shotMul: 1.0,
    body: "#546e7a", mallet: "#00838f", accent: "#b0bec5",
    tableColors: ["#0a2e3a", "#00695c"], accessory: "shield" },
  { tier: 5, name: "りす", title: "フェイント", trait: "打つ直前に狙いを変える。マレットの傾きを見よう",
    signature: "打つ直前の狙い替え", stance: "面で顔を隠した構え", readStyle: "フェイントの肩を読む", readSkill: 0.65, look: 4,
    table: "夕凪リンク", speed: 392, err: 52, aimErr: 48, reactSec: 0.23,
    guardY: 82, press: 1.14, feint: 0.34, wall: 0.16, slow: 0.22, read: 0.7,
    malletR: 29, goalHalf: 102, shotMul: 1.06,
    body: "#3949ab", mallet: "#00acc1", accent: "#80deea",
    tableColors: ["#2e1a47", "#ad1457"], accessory: "mask" },
  { tier: 6, name: "はやぶさ", title: "壁反射", trait: "壁に当てて角度を変えてくる。反射の先を守ろう",
    signature: "壁反射の角度", stance: "襟巻をなびかせた構え", readStyle: "壁反射と左右を両方読む", readSkill: 0.75, look: 5,
    table: "疾風リンク", speed: 428, err: 46, aimErr: 40, reactSec: 0.21,
    guardY: 78, press: 1.22, feint: 0.14, wall: 0.42, slow: 0.16, read: 0.8,
    malletR: 29, goalHalf: 100, shotMul: 1.12,
    body: "#c62828", mallet: "#f9a825", accent: "#ffecb3",
    tableColors: ["#1b0f2e", "#6a1b9a"], accessory: "scarf" },
  { tier: 7, name: "おおかみ", title: "一番の守り手", trait: "速く正確で、緩い球と速い球を使い分ける",
    signature: "緩急の使い分け", stance: "静かな構え", readStyle: "緩急と守りの癖まで読む", readSkill: 0.88, look: 6,
    table: "大きなリンク", speed: 462, err: 43, aimErr: 34, reactSec: 0.2,
    guardY: 74, press: 1.28, feint: 0.26, wall: 0.3, slow: 0.26, read: 0.95,
    malletR: 30, goalHalf: 96, shotMul: 1.18,
    body: "#4527a0", mallet: "#ffd54f", accent: "#ffe082",
    tableColors: ["#0b1030", "#283593"], accessory: "crown" },
  { tier: 8, name: "しろくま", title: "伝説", trait: "全ての技を持つ伝説。再戦でさらに読んでくる",
    signature: "全ての技の読み", stance: "影に溶ける構え", readStyle: "全ての癖を読む伝説。同じ狙いは二度通らない", readSkill: 0.98, look: 7,
    table: "一番大きなリンク", speed: 495, err: 40, aimErr: 32, reactSec: 0.185,
    guardY: 72, press: 1.35, feint: 0.36, wall: 0.4, slow: 0.3, read: 1.1,
    malletR: 31, goalHalf: 92, shotMul: 1.25,
    body: "#212121", mallet: "#e3c565", accent: "#fff8e1",
    tableColors: ["#050510", "#311b92"], accessory: "starcrown" },
];
export const hockeyScoreMul = (tier: number): number =>
  0.7 * (1 + 0.03 * Math.max(0, tier - 1));
// Score conversion (cg-hockey-convert-1221): permanent
// upgrades and gear widen the player's mallet, quicken
// the puck, narrow the player's goal mouth and slow the
// opponent, so the plaza score is discounted by both —
// otherwise a maxed build settles far above the equal-
// skill principle against the 850-point rival. The
// divisor is exactly 1 with no upgrades and no gear.
// The base rate itself is 0.7 (lowered from 1.0 in this
// slice): at the old rate even a beginner model settled
// about 0.92x and a normal model about 1.24x against the
// 850-point rival, while at 0.7 the beginner first match
// settles about 0.67x and the normal model about 0.90x
// (measured table in DATA-PLAN 2026-12-21). At the
// maximum (90 upgrade levels, gear power 11) the divisor
// is about 1.28. Upgrades still buy wins and 氷の星屑, not coin
// profit (measured table in DATA-PLAN 2026-12-21).
export const hockeyScoreDivisor = (
  upgradeLvTotal: number, gearPower: number,
): number =>
  1 + 0.18 * Math.pow(Math.min(90, Math.max(0, upgradeLvTotal)) / 90, 1.3) +
  Math.max(0, gearPower) * 0.009;
// A still mallet can fluke a 4-5 loss (deflections do
// the scoring), and at full value that idle ceiling
// settled above a weak player who actually played and
// lost 2-5 (measured 2026-12-22: idle 0.523x vs bad
// 0.130x). Goals alone cannot separate the two — four
// fluked goals outscore two earned ones — so a loss or
// draw is scaled by how much the mallet actually moved
// (activity 0 = never moved, 1 = played the match):
// a quarter value standing still, full value playing.
// Wins are untouched: beating the opponent pays the
// same however the mallet travelled.
export const hockeyActivityFactor = (activity: number): number =>
  0.25 + 0.75 * Math.max(0, Math.min(1, activity));
export const hockeyRawScore = (
  me: number, cpu: number, tier: number, bankGoals = 0,
  activity = 1,
): number => Math.round(
  (me * 170 + (me > cpu ? 450 : 0) +
    Math.max(0, 5 - cpu) * 40 + (me === cpu ? 150 : 0) +
    // 壁反射ゴール: the portrait rink's own shot pays
    // raw score on top of its shard bonus
    Math.min(3, Math.max(0, bankGoals)) * 35) *
  hockeyScoreMul(tier) *
  (me > cpu ? 1 : hockeyActivityFactor(activity)));
export const hockeyConvertScore = (
  me: number, cpu: number, tier: number,
  upgradeLvTotal: number, gearPower: number, bankGoals = 0,
  activity = 1,
): number => Math.round(
  hockeyRawScore(me, cpu, tier, bankGoals, activity) /
  hockeyScoreDivisor(upgradeLvTotal, gearPower));
// 勝ち抜き挑戦: one fee, from the chosen opponent up to
// the eighth in a row, with a continue / cash-out choice
// after every win. The score is the mean of the won
// matches plus a capped streak bonus; a lost match mixes
// in at half weight, so pushing on can lower the
// settlement. Shards pay per match plus a streak bonus,
// and every beaten opponent learns one rematch stage.
export const hockeyStreakScore = (
  wonScores: number[], lostScore: number | null,
): number => {
  const wins = wonScores.length;
  const bonus = Math.min(36, 12 * Math.max(0, wins - 1));
  const sum = wonScores.reduce((a, b) => a + b, 0);
  if (lostScore === null)
    return Math.round(sum / Math.max(1, wins) + bonus);
  return Math.round((sum + 0.5 * lostScore) / (wins + 0.5) + bonus);
};
export const hockeyStreakShardBonus = (wins: number): number =>
  Math.max(0, wins) * Math.max(0, wins - 1);
// 真剣勝負: only opponents already beaten, and they come
// with one extra rematch stage of learning. Shards pay
// half again as much; the score is divided by 1.15 so the
// settlement expectation stays at or below a plain match.
export const HOCKEY_SHIN_SCORE_DIVISOR = 1.15;
export const HOCKEY_SHIN_SHARD_MUL = 1.5;
// Rematch learning: every win against the same opponent
// quickens the mallet 5.5%, shrinks guard and aim error
// 10%, quickens the plan refresh, and adds feints, bank
// shots and habit reading.
export const hockeySpeed = (base: number, rematchLv: number): number =>
  base * Math.pow(1.055, Math.max(0, rematchLv));
export const hockeyErr = (base: number, rematchLv: number): number =>
  Math.max(6, base * Math.pow(0.9, Math.max(0, rematchLv)));
export const hockeyAimErr = (base: number, rematchLv: number): number =>
  Math.max(5, base * Math.pow(0.9, Math.max(0, rematchLv)));
export const hockeyReactSec = (base: number, rematchLv: number): number =>
  Math.max(0.07, base * Math.pow(0.93, Math.max(0, rematchLv)));
export const hockeyFeint = (base: number, rematchLv: number): number =>
  Math.min(0.6, base + Math.max(0, rematchLv) * 0.02);
export const hockeyWall = (base: number, rematchLv: number): number =>
  Math.min(0.65, base + Math.max(0, rematchLv) * 0.02);
export const hockeyRead = (base: number, rematchLv: number): number =>
  base * Math.pow(1.14, Math.max(0, rematchLv));
// 氷の星屑 carried home: a win pays by tier, bank-shot
// goals pay even in defeat, idling pays exactly nothing.
export const hockeyShardGain = (
  tier: number, win: boolean, goals: number, bankGoals: number,
): number => (win ? 5 + 3 * tier : 0) + bankGoals * 2 +
  (win ? 0 : Math.floor(goals / 2));

export interface HockeyUpgradeDef {
  id: string;
  name: string;
  mark: string;
  color: string;
  baseCost: number;
}
export const HOCKEY_UPGRADES: HockeyUpgradeDef[] = [
  { id: "size", name: "大きさの強化", mark: "大", color: "#c62828", baseCost: 10 },
  { id: "shot", name: "速射の強化", mark: "速", color: "#5d4037", baseCost: 10 },
  { id: "guard", name: "守りの強化", mark: "守", color: "#00838f", baseCost: 9 },
  { id: "read", name: "読みの強化", mark: "読", color: "#3949ab", baseCost: 9 },
  { id: "calm", name: "静けさの強化", mark: "静", color: "#43a047", baseCost: 8 },
  { id: "harvest", name: "収穫の袋", mark: "収", color: "#f9a825", baseCost: 12 },
];
export const hockeyUpgradeCost = (def: HockeyUpgradeDef, lv: number): number =>
  Math.round(def.baseCost * Math.pow(1.6, Math.max(0, lv)));
// the exact numbers the hockey match uses, per level
export const hockeySizeBonus = (lv: number): number =>
  Math.round(10 * (1 - Math.pow(0.88, lv))); // mallet radius +, approaches +10
export const hockeyShotMul = (lv: number): number =>
  1 + 0.3 * (1 - Math.pow(0.88, lv)); // outgoing puck speed, approaches +30%
export const hockeyGuardNarrow = (lv: number): number =>
  Math.round(14 * (1 - Math.pow(0.88, lv))); // own goal half -, approaches -14
export const hockeyReadSec = (lv: number): number =>
  0.55 * (1 - Math.pow(0.85, lv)); // puck path shown ahead, approaches 0.55s
export const hockeyCalmMul = (lv: number): number =>
  1 - 0.12 * (1 - Math.pow(0.88, lv)); // opponent speed, approaches -12%
export const hockeyHarvestMul = (lv: number): number => 1 + lv * 0.1;
export function hockeyUpgradeText(id: string, lv: number): string {
  switch (id) {
    case "size": return `マレットの半径 +${hockeySizeBonus(lv)}`;
    case "shot":
      return `打ったパックの速さ +${Math.round((hockeyShotMul(lv) - 1) * 100)}%`;
    case "guard": return `自分のゴールの半分の幅 -${hockeyGuardNarrow(lv)}`;
    case "read": return lv > 0
      ? `パックの進む先が${hockeyReadSec(lv).toFixed(2)}秒分見える`
      : "パックの進む先が見えるようになる（まだなし）";
    case "calm":
      return `相手のマレットの速さ -${Math.round((1 - hockeyCalmMul(lv)) * 100)}%`;
    case "harvest": return `持ち帰る氷の星屑 +${lv * 10}%`;
    default: return "";
  }
}

// 星屑卓球: a real table-tennis rally on a table with a
// net. The ball arcs under gravity, bounces on each side,
// carries topspin / backspin / side spin, and must bounce
// on the receiver's side before it can be played. Eight
// named opponents climb from an honest beginner to a
// legend; each has a habit (chop-heavy, quick block,
// smash punisher, spin artist...), a weakness to read
// (wide angles, backspin, repeated topspin), their own
// table colours and dress. Beating one opens the next;
// every win against the same opponent teaches them
// (quicker feet, smaller prediction and shot error,
// faster reaction, sharper habit reading). Matches carry
// home 回転の星屑 for permanent pong upgrades that
// survive rebirth. Every number here is the number the
// match itself uses (see pong-core.ts).
export interface PongOpponentDef {
  tier: number;
  name: string;
  title: string;
  trait: string;
  table: string;
  speed: number; // feet speed along the baseline, table widths/s
  reach: number; // racket reach in table widths
  react: number; // seconds before feet answer a shot
  err: number; // landing prediction error amplitude
  shotErr: number; // return placement error amplitude
  pace: number; // return flight-time multiplier (lower = faster)
  spin: number; // return spin magnitude
  serveSpin: number; // serve spin magnitude
  sideSpin: number; // how much returns curve sideways
  smash: number; // chance to punish a high ball
  chop: number; // chance a return is a heavy chop
  drive: number; // chance a return is a drive
  signature: string; // 得意な読み・球質 shown on the card
  stance: string; // 構え shown on the card and drawn
  look: number; // ear / dress variant for the drawing
  weak: "back" | "top" | "wide" | "none";
  weakAmt: number; // extra error against the weakness
  read: number; // habit-reading strength
  depth: number; // preferred contact depth (front < 1 < back)
  aim: number; // how wide returns are placed
  body: string;
  racket: string;
  accent: string;
  tableColors: [string, string];
  accessory: "headband" | "ribbon" | "belt" | "scarf" | "cap" | "mask" | "crown" | "starcrown";
}
export const PONG_OPPONENTS: PongOpponentDef[] = [
  { tier: 1, name: "ねこ", title: "駆け出し", trait: "素直に真ん中へ返す。左右の隅を突くと追いつけない",
    signature: "真ん中へ素直に返す球", stance: "ラケットを体の前で構える", look: 0,
    table: "星屑台", speed: 1.20, reach: 0.35, react: 0.28, err: 0.11,
    shotErr: 0.15, pace: 1.08, spin: 0.5, serveSpin: 0.4, sideSpin: 0,
    smash: 0.05, chop: 0.1, drive: 0.25, weak: "wide", weakAmt: 0.35,
    read: 0.2, depth: 1.0, aim: 0.52, body: "#8d6e63", racket: "#c62828", accent: "#ffd54f",
    tableColors: ["#14406b", "#1b5e20"], accessory: "headband" },
  { tier: 2, name: "りす", title: "速足", trait: "足は速いが下回転に弱い。カットを混ぜるとネットに引っかかる",
    signature: "足で拾って速く弾く球", stance: "つま先立ちで前へ構える", look: 1,
    table: "月見台", speed: 1.16, reach: 0.36, react: 0.28, err: 0.16,
    shotErr: 0.22, pace: 1.12, spin: 0.7, serveSpin: 0.7, sideSpin: 0.1,
    smash: 0.12, chop: 0.15, drive: 0.4, weak: "back", weakAmt: 0.35,
    read: 0.35, depth: 0.95, aim: 0.45, body: "#f48fb1", racket: "#00838f", accent: "#ffffff",
    tableColors: ["#1a1033", "#283593"], accessory: "ribbon" },
  { tier: 3, name: "くま", title: "重打", trait: "一打が重く速い。足は遅いので左右へ振り回そう",
    signature: "重く速い一打", stance: "肩を張って後ろへ構える", look: 2,
    table: "岩山台", speed: 1.46, reach: 0.40, react: 0.22, err: 0.08,
    shotErr: 0.145, pace: 0.98, spin: 1.0, serveSpin: 0.8, sideSpin: 0.1,
    smash: 0.3, chop: 0.05, drive: 0.65, weak: "wide", weakAmt: 0.22,
    read: 0.4, depth: 1.1, aim: 0.58, body: "#5d4037", racket: "#263238", accent: "#ff8a65",
    tableColors: ["#102027", "#37474f"], accessory: "belt" },
  { tier: 4, name: "かめ", title: "下回転", trait: "重い下回転で粘る。ドライブを続けると押し切れる",
    signature: "重い下回転の粘り", stance: "台から離れて低く構える", look: 3,
    table: "滝の台", speed: 1.34, reach: 0.40, react: 0.18, err: 0.10,
    shotErr: 0.14, pace: 1.06, spin: 1.15, serveSpin: 1.2, sideSpin: 0.2,
    smash: 0.08, chop: 0.55, drive: 0.2, weak: "top", weakAmt: 0.28,
    read: 0.55, depth: 1.18, aim: 0.56, body: "#546e7a", racket: "#1565c0", accent: "#b3e5fc",
    tableColors: ["#0a2e3a", "#00695c"], accessory: "scarf" },
  { tier: 5, name: "はやぶさ", title: "速攻", trait: "台の近くで速く弾く。深い下回転で間合いを崩そう",
    signature: "台の近くで弾く速攻", stance: "台に張り付いて前で構える", look: 4,
    table: "疾風台", speed: 1.20, reach: 0.40, react: 0.18, err: 0.14,
    shotErr: 0.16, pace: 1.06, spin: 0.8, serveSpin: 0.8, sideSpin: 0.25,
    smash: 0.35, chop: 0.05, drive: 0.55, weak: "back", weakAmt: 0.3,
    read: 0.65, depth: 0.78, aim: 0.54, body: "#c62828", racket: "#f9a825", accent: "#ffecb3",
    tableColors: ["#1b0f2e", "#6a1b9a"], accessory: "cap" },
  { tier: 6, name: "しか", title: "回転が上手", trait: "横回転で球が曲がる。曲がる向きを読んで早めに構えよう",
    signature: "横回転で曲がる球", stance: "面で顔を隠して構える", look: 5,
    table: "夕凪台", speed: 1.31, reach: 0.41, react: 0.16, err: 0.125,
    shotErr: 0.145, pace: 1.04, spin: 1.2, serveSpin: 1.35, sideSpin: 0.55,
    smash: 0.3, chop: 0.35, drive: 0.4, weak: "none", weakAmt: 0,
    read: 0.8, depth: 1.05, aim: 0.60, body: "#3949ab", racket: "#ad1457", accent: "#80deea",
    tableColors: ["#2e1a47", "#ad1457"], accessory: "mask" },
  { tier: 7, name: "おおかみ", title: "強い打ち手", trait: "高い球は容赦なく叩く。低く鋭いカットで浮かせない",
    signature: "高い球を叩く一打", stance: "襟巻をなびかせて構える", look: 6,
    table: "星冠台", speed: 1.40, reach: 0.42, react: 0.13, err: 0.08,
    shotErr: 0.12, pace: 1.05, spin: 1.0, serveSpin: 1.0, sideSpin: 0.3,
    smash: 0.5, chop: 0.05, drive: 0.6, weak: "back", weakAmt: 0.18,
    read: 0.9, depth: 1.0, aim: 0.60, body: "#4527a0", racket: "#ffd54f", accent: "#ffe082",
    tableColors: ["#0b1030", "#283593"], accessory: "crown" },
  { tier: 8, name: "とら", title: "伝説", trait: "全ての技を持つ伝説。再戦でさらに読んでくる",
    signature: "全ての技の読みと球質", stance: "影に溶ける静かな構え", look: 7,
    table: "星球台", speed: 1.44, reach: 0.44, react: 0.10, err: 0.095,
    shotErr: 0.12, pace: 0.97, spin: 1.35, serveSpin: 1.4, sideSpin: 0.4,
    smash: 0.65, chop: 0.3, drive: 0.55, weak: "none", weakAmt: 0,
    read: 1.05, depth: 1.02, aim: 0.64, body: "#212121", racket: "#e3c565", accent: "#fff8e1",
    tableColors: ["#050510", "#311b92"], accessory: "starcrown" },
];
export const pongScoreMul = (tier: number): number =>
  0.6 * (1 + 0.03 * Math.max(0, tier - 1));
// Score conversion (cg-pong-convert-1221): permanent
// upgrades and gear widen the player's reach, quicken
// the racket and the drive, strengthen spin and slow the
// opponent's feet, so the plaza score is discounted by
// both — otherwise a maxed build settles far above the
// equal-skill principle against the 800-point rival.
// The divisor is exactly 1 with no upgrades and no gear.
// The base rate itself is 0.6 (lowered from 1.0 in this
// slice): at the old rate a skilled maxed build settled
// up to about 1.75x and even a beginner model about
// 1.62x on the first opponent; at 0.6 with the divisor
// every measured condition settles at or below the
// equal-skill line while the beginner first match stays
// reachable (measured table in DATA-PLAN 2026-12-21).
// At the maximum (90 upgrade levels, gear power 11) the
// divisor is about 1.22. Upgrades still buy wins and
// 回転の星屑, not coin profit.
export const pongScoreDivisor = (
  upgradeLvTotal: number, gearPower: number,
): number =>
  1 + 0.14 * Math.pow(Math.min(90, Math.max(0, upgradeLvTotal)) / 90, 1.3) +
  Math.max(0, gearPower) * 0.007;
export const pongRawScore = (
  me: number, cpu: number, tier: number,
  bestRally: number, smashWinners: number,
): number => Math.max(0, Math.round(
  (me * 105 + (me > cpu ? 330 : 0) +
    Math.min(10, bestRally) * 6 + smashWinners * 25 -
    cpu * 30) * pongScoreMul(tier)));
export const pongConvertScore = (
  me: number, cpu: number, tier: number,
  bestRally: number, smashWinners: number,
  upgradeLvTotal: number, gearPower: number,
): number => Math.round(
  pongRawScore(me, cpu, tier, bestRally, smashWinners) /
  pongScoreDivisor(upgradeLvTotal, gearPower));
// 勝ち抜き挑戦: one fee, from the chosen opponent up to
// the eighth in a row, with a continue / cash-out choice
// after every win. The score is the mean of the won
// matches plus a capped streak bonus; a lost match mixes
// in at half weight, so pushing on can lower the
// settlement. Shards pay per match plus a streak bonus,
// and every beaten opponent learns one rematch stage.
export const pongStreakScore = (
  wonScores: number[], lostScore: number | null,
): number => {
  const wins = wonScores.length;
  const bonus = Math.min(36, 12 * Math.max(0, wins - 1));
  const sum = wonScores.reduce((a, b) => a + b, 0);
  if (lostScore === null)
    return Math.round(sum / Math.max(1, wins) + bonus);
  return Math.round((sum + 0.5 * lostScore) / (wins + 0.5) + bonus);
};
export const pongStreakShardBonus = (wins: number): number =>
  Math.max(0, wins) * Math.max(0, wins - 1);
// 真剣勝負: only opponents already beaten, and they come
// with one extra rematch stage learned; shards pay 1.5x
// and the score is normalised down so the harder fight
// is for shards and the record, not coin profit.
export const PONG_SHIN_SHARD_MUL = 1.5;
export const PONG_SHIN_SCORE_DIVISOR = 1.15;
// Rematch learning: every win against the same opponent
// quickens their feet, shrinks prediction and shot error,
// quickens reaction and sharpens habit reading.
export const pongSpeed = (base: number, rematchLv: number): number =>
  base * Math.min(1.75, Math.pow(1.14, Math.max(0, rematchLv)));
export const pongErr = (base: number, rematchLv: number): number =>
  Math.max(0.03, base * Math.pow(0.80, Math.max(0, rematchLv)));
export const pongShotErr = (base: number, rematchLv: number): number =>
  Math.max(0.03, base * Math.pow(0.82, Math.max(0, rematchLv)));
export const pongReact = (base: number, rematchLv: number): number =>
  Math.max(0.05, base * Math.pow(0.88, Math.max(0, rematchLv)));
export const pongRead = (base: number, rematchLv: number): number =>
  base * Math.pow(1.1, Math.max(0, rematchLv));
// they also learn the weakness the player keeps poking,
// and their returns quicken a little each rematch
export const pongWeak = (base: number, rematchLv: number): number =>
  base * Math.pow(0.78, Math.max(0, rematchLv));
export const pongPace = (base: number, rematchLv: number): number =>
  base * Math.max(0.82, Math.pow(0.97, Math.max(0, rematchLv)));
export const pongAim = (base: number, rematchLv: number): number =>
  Math.min(0.72, base + Math.max(0, rematchLv) * 0.015);
// 回転の星屑 carried home: a win pays by tier, a long
// rally and smash winners pay even in defeat, idling
// pays exactly nothing.
export const pongShardGain = (
  tier: number, win: boolean, me: number, bestRally: number,
  smashWinners: number,
): number => (win ? 5 + 3 * tier : Math.floor(me / 2)) +
  (bestRally >= 10 ? 2 : bestRally >= 7 ? 1 : 0) +
  Math.min(3, smashWinners);

export interface PongUpgradeDef {
  id: string;
  name: string;
  mark: string;
  color: string;
  baseCost: number;
}
export const PONG_UPGRADES: PongUpgradeDef[] = [
  { id: "reach", name: "幅の強化", mark: "幅", color: "#c62828", baseCost: 10 },
  { id: "drive", name: "威力の強化", mark: "威", color: "#5d4037", baseCost: 10 },
  { id: "spin", name: "回転の玉", mark: "回", color: "#1565c0", baseCost: 9 },
  { id: "foot", name: "足回りの強化", mark: "足", color: "#00838f", baseCost: 9 },
  { id: "read", name: "読みの強化", mark: "読", color: "#3949ab", baseCost: 8 },
  { id: "harvest", name: "収穫の袋", mark: "収", color: "#f9a825", baseCost: 12 },
];
export const pongUpgradeCost = (def: PongUpgradeDef, lv: number): number =>
  Math.round(def.baseCost * Math.pow(1.6, Math.max(0, lv)));
// the exact numbers the pong match uses, per level
export const pongReachBonus = (lv: number): number =>
  Math.round(5 * (1 - Math.pow(0.88, lv))); // reach +x/100 table widths
export const pongDriveMul = (lv: number): number =>
  1 - 0.10 * (1 - Math.pow(0.88, lv)); // drive flight time, approaches -10%
export const pongSpinMul = (lv: number): number =>
  1 + 0.25 * (1 - Math.pow(0.88, lv)); // spin magnitude, approaches +25%
export const pongFootMul = (lv: number): number =>
  1 + 0.20 * (1 - Math.pow(0.88, lv)); // racket speed, approaches +20%
export const pongReadSec = (lv: number): number =>
  0.55 * (1 - Math.pow(0.85, lv)); // landing marker lead, approaches 0.55s
export const pongHarvestMul = (lv: number): number => 1 + lv * 0.1;
export function pongUpgradeText(id: string, lv: number): string {
  switch (id) {
    case "reach": return `ラケットの届く幅 +${pongReachBonus(lv)}`;
    case "drive":
      return `ドライブとスマッシュの速さ +${Math.round((1 / pongDriveMul(lv) - 1) * 100)}%`;
    case "spin":
      return `球の回転の強さ +${Math.round((pongSpinMul(lv) - 1) * 100)}%`;
    case "foot":
      return `ラケットの移動の速さ +${Math.round((pongFootMul(lv) - 1) * 100)}%`;
    case "read": return lv > 0
      ? `球の落ちる場所が${pongReadSec(lv).toFixed(2)}秒前から見える`
      : "球の落ちる場所が見えるようになる（まだなし）";
    case "harvest": return `持ち帰る回転の星屑 +${lv * 10}%`;
    default: return "";
  }
}

// 狐の綱渡り: eight rope courses between towers. The
// fox only moves while the player holds 進む; standing
// still still demands balance against the wind, and
// idling from the start falls with a score of exactly
// zero. Gusts and swooping birds are telegraphed, so
// the game is reading the sky: advance in the calm,
// crouch through the gust, lean against the tilt.
// Clearing a course opens the next; every clear of the
// same course tightens the conditions (stronger gusts
// and sway, less time), so a maxed build never farms a
// certain clear. Runs carry home 風の星屑 for permanent
// rope upgrades that survive rebirth. Every number
// here is the number the run itself uses (rope-core.ts).
export interface RopeCourseDef {
  tier: number;
  name: string;
  title: string;
  trait: string;
  length: number; // metres to the far tower
  timeLimit: number; // seconds
  wind: number; // wandering wind strength
  gust: number; // gust strength
  gustEvery: number; // mean seconds between gusts
  sway: number; // inverted-pendulum growth
  shakeZones: number; // rope sections that shake hard
  birds: number; // swooping birds on the way
  rain: number; // 0..1 slippery rope, weaker lean
  stars: number; // stars to collect
  sky: [string, string];
  accent: string;
}
export const ROPE_COURSES: RopeCourseDef[] = [
  { tier: 1, name: "星空の綱", title: "入門", trait: "風は穏やか。進むと止まるの判断を覚えよう",
    length: 60, timeLimit: 75, wind: 0.15, gust: 0.4, gustEvery: 11,
    sway: 0.7, shakeZones: 0, birds: 0, rain: 0, stars: 6,
    sky: ["#1a2a6e", "#7e6bb8"], accent: "#ffd54f" },
  { tier: 2, name: "月見の綱", title: "月明かり", trait: "突風が増える。予告を見てしゃがもう",
    length: 75, timeLimit: 85, wind: 0.3, gust: 0.65, gustEvery: 9,
    sway: 0.95, shakeZones: 0, birds: 1, rain: 0, stars: 7,
    sky: ["#141c4e", "#5e4b9e"], accent: "#f4ecd8" },
  { tier: 3, name: "岩山の綱", title: "揺れる綱", trait: "綱が大きく揺れる区間がある。揺れ区間は一気に渡ろう",
    length: 90, timeLimit: 95, wind: 0.45, gust: 0.95, gustEvery: 8,
    sway: 1.2, shakeZones: 2, birds: 1, rain: 0, stars: 8,
    sky: ["#263238", "#546e7a"], accent: "#ff8a65" },
  { tier: 4, name: "滝の綱", title: "水しぶき", trait: "滝の風が不規則に吹き上げる",
    length: 105, timeLimit: 105, wind: 0.7, gust: 1.25, gustEvery: 7,
    sway: 1.35, shakeZones: 2, birds: 2, rain: 0.25, stars: 8,
    sky: ["#0a2e3a", "#00838f"], accent: "#b3e5fc" },
  { tier: 5, name: "疾風の綱", title: "突風の谷", trait: "突風が強く頻繁。風の合間だけ進もう",
    length: 120, timeLimit: 115, wind: 0.85, gust: 1.45, gustEvery: 6,
    sway: 1.45, shakeZones: 2, birds: 2, rain: 0, stars: 9,
    sky: ["#1b0f2e", "#6a1b9a"], accent: "#ffecb3" },
  { tier: 6, name: "夕凪の綱", title: "鳥の巣", trait: "鳥が何度も横切る。鳴き声でしゃがもう",
    length: 130, timeLimit: 120, wind: 0.8, gust: 1.45, gustEvery: 6.5,
    sway: 1.45, shakeZones: 3, birds: 5, rain: 0, stars: 9,
    sky: ["#2e1a47", "#ad1457"], accent: "#80deea" },
  { tier: 7, name: "雨の綱", title: "雨の綱", trait: "雨で綱が滑り、押し戻しが弱くなる",
    length: 145, timeLimit: 130, wind: 0.85, gust: 1.4, gustEvery: 6,
    sway: 1.4, shakeZones: 3, birds: 3, rain: 0.55, stars: 10,
    sky: ["#0b1030", "#283593"], accent: "#ffe082" },
  { tier: 8, name: "天空の綱", title: "伝説", trait: "風も揺れも鳥も全部入り。再挑戦でさらに締まる",
    length: 160, timeLimit: 140, wind: 0.9, gust: 1.6, gustEvery: 5.5,
    sway: 1.5, shakeZones: 4, birds: 4, rain: 0.4, stars: 10,
    sky: ["#050510", "#311b92"], accent: "#fff8e1" },
];
export const ropeScoreMul = (tier: number): number =>
  1 + 0.03 * Math.max(0, tier - 1);
// Re-challenge tightening: every clear of the same
// course strengthens gusts and sway and trims the clock.
export const ropeGust = (base: number, clearLv: number): number =>
  Math.max(base * Math.pow(1.08, Math.max(0, clearLv)) +
    0.09 * Math.max(0, clearLv), 0.24 * Math.max(0, clearLv));
export const ropeSway = (base: number, clearLv: number): number =>
  Math.max(base * Math.pow(1.06, Math.max(0, clearLv)) +
    0.07 * Math.max(0, clearLv), 0.26 * Math.max(0, clearLv));
export const ropeWind = (base: number, clearLv: number): number =>
  base * Math.pow(1.06, Math.max(0, clearLv));
export const ropeTimeLimit = (base: number, clearLv: number): number =>
  Math.max(30, Math.round(base * Math.pow(0.98, Math.max(0, clearLv))));
// 風の星屑 carried home: a clear pays by tier, stars
// pay even on a fall, idling pays exactly nothing.
export const ropeShardGain = (
  tier: number, clear: boolean, distFrac: number, stars: number,
  allStars: boolean,
): number => (clear ? 5 + 3 * tier : Math.floor(distFrac * 4)) +
  Math.floor(stars / 3) + (clear && allStars ? 2 : 0);

// Score conversion (2026-12-21 settlement fix, same
// shape as the boss hunt): the raw score grows with the
// permanent upgrades and the gear shelf, so it is
// divided back down — 1 with no upgrades and no gear
// (the first crossings convert exactly as scored),
// about 1.37 at the full build (90 upgrade levels, top
// gear). Upgrades buy clears and shards; they no longer
// buy settlement margin, so maxed skilled play settles
// at or below the equal-skill rate (measured table in
// DATA-PLAN.md).
export const ropeScoreDivisor = (
  upgradeLvTotal: number, gearPower: number,
): number => 1 +
  0.30 * Math.pow(Math.min(90, Math.max(0, upgradeLvTotal)) / 90, 1.3) +
  Math.max(0, gearPower) * 0.006;
export const ropeConvertScore = (
  raw: number, upgradeLvTotal: number, gearPower: number,
): number => Math.round(
  raw / ropeScoreDivisor(upgradeLvTotal, gearPower));

// 連渡挑戦: one fee, from the chosen course up to the
// eighth in a row, with a continue / cash-out choice
// after every clear. The score is the mean of the
// cleared courses plus a streak bonus (the course
// fallen on counts at half weight), and the shards are
// every crossing's shards plus a streak bonus, so the
// long run pays in shards, not in settlement margin.
export const ropeStreakScore = (
  clearScores: number[], fallScore: number | null,
): number => {
  const wins = clearScores.length;
  const bonus = Math.min(54, 18 * Math.max(0, wins - 1));
  const sum = clearScores.reduce((a, b) => a + b, 0);
  if (fallScore === null)
    return Math.round(sum / Math.max(1, wins) + bonus);
  return Math.round((sum + 0.5 * fallScore) / (wins + 0.5) + bonus);
};
export const ropeStreakShardBonus = (wins: number): number =>
  Math.max(0, wins) * Math.max(0, wins - 1);

// 真剣渡り: a course already cleared, crossed again
// with the re-challenge conditions one step tighter.
// Shards pay half again as much; the score is divided
// back so the harder crossing never settles richer.
export const ROPE_SHIN_CLEAR_BONUS = 1;
export const ROPE_SHIN_SHARD_MUL = 1.5;
export const ROPE_SHIN_SCORE_DIV = 1.15;

export interface RopeUpgradeDef {
  id: string;
  name: string;
  mark: string;
  color: string;
  baseCost: number;
}
export const ROPE_UPGRADES: RopeUpgradeDef[] = [
  { id: "pole", name: "棒の強化", mark: "棒", color: "#c62828", baseCost: 10 },
  { id: "grip", name: "足裏の強化", mark: "足", color: "#5d4037", baseCost: 10 },
  { id: "read", name: "風読みの強化", mark: "読", color: "#3949ab", baseCost: 8 },
  { id: "pace", name: "速足の強化", mark: "速", color: "#00838f", baseCost: 9 },
  { id: "crouch", name: "しゃがみの強化", mark: "屈", color: "#1565c0", baseCost: 9 },
  { id: "harvest", name: "収穫の袋", mark: "収", color: "#f9a825", baseCost: 12 },
];
export const ropeUpgradeCost = (def: RopeUpgradeDef, lv: number): number =>
  Math.round(def.baseCost * Math.pow(1.6, Math.max(0, lv)));
// the exact numbers the rope run uses, per level
export const ropePoleMul = (lv: number): number =>
  1 + 0.22 * (1 - Math.pow(0.88, lv)); // lean torque, approaches +22%
export const ropeGripMul = (lv: number): number =>
  1 - 0.16 * (1 - Math.pow(0.88, lv)); // sway growth, approaches -16%
export const ropeReadSec = (lv: number): number =>
  0.8 + 0.9 * (1 - Math.pow(0.85, lv)); // gust warning lead, 0.8s -> 1.7s
export const ropePaceMul = (lv: number): number =>
  1 + 0.25 * (1 - Math.pow(0.88, lv)); // advance speed, approaches +25%
export const ropeCrouchMul = (lv: number): number =>
  1 - 0.35 * (1 - Math.pow(0.88, lv)); // sway while crouching, approaches -35%
export const ropeHarvestMul = (lv: number): number => 1 + lv * 0.1;
export function ropeUpgradeText(id: string, lv: number): string {
  switch (id) {
    case "pole":
      return `傾きの押し戻し +${Math.round((ropePoleMul(lv) - 1) * 100)}%`;
    case "grip":
      return `体の揺れの増え方 -${Math.round((1 - ropeGripMul(lv)) * 100)}%`;
    case "read":
      return `突風の予告が${ropeReadSec(lv).toFixed(2)}秒前から出る`;
    case "pace":
      return `進む速さ +${Math.round((ropePaceMul(lv) - 1) * 100)}%`;
    case "crouch":
      return `しゃがんだときの揺れ -${Math.round((1 - ropeCrouchMul(lv)) * 100)}%`;
    case "harvest": return `持ち帰る風の星屑 +${lv * 10}%`;
    default: return "";
  }
}

// 星屑剣戟アリーナ: eight named swordsmen in a ladder,
// fought one on one. No instant death either way: every
// single hit is capped at a slice of the receiver's max
// HP, both sides carry a stamina gauge, and the bout is
// won by reading the 構え (telegraph), keeping 間合い,
// guarding / dodging, and countering into the recovery.
// Beating a swordsman opens the next; every win against
// the same swordsman teaches them (body, damage, faster
// 構え, sharper guard/feint/counter reading), so a maxed
// build never farms a certain win. Matches carry home
// 剣の星屑 for permanent slash upgrades that survive
// rebirth. Every number here is the number the duel uses.
export type SlashSpecial =
  | "thrust" | "double" | "heavy" | "sweep"
  | "shadow" | "iaido" | "wave";
export interface SlashOpponentDef {
  tier: number;
  name: string;
  title: string;
  trait: string;
  stage: string;
  specialName: string;
  special: SlashSpecial;
  hp: number;
  dmg: number;
  telegraphSec: number; // 構え before the strike lands
  aggression: number; // chance a decision becomes an attack
  guardP: number; // chance a clean player hit is guarded
  feintP: number; // chance the 構え is a feint
  counterP: number; // chance a guarded hit is answered
  speed: number; // footwork px/s
  reach: number; // strike reach px
  prefRange: number; // distance they like to keep
  body: string;
  robe: string;
  accent: string;
  sky: [string, string];
  size: number;
  accessory: "headband" | "ribbon" | "belt" | "shield" | "mask" | "scarf" | "crown" | "starcrown";
}
export const SLASH_OPPONENTS: SlashOpponentDef[] = [
  { tier: 1, name: "ねこ", title: "駆け出し", trait: "素直な構え。まず間合いと反撃を覚えよう",
    stage: "道場", specialName: "踏み込み突き", special: "thrust",
    hp: 390, dmg: 9, telegraphSec: 0.62, aggression: 0.46,
    guardP: 0.16, feintP: 0, counterP: 0.25, speed: 150,
    reach: 104, prefRange: 128, body: "#8d6e63", robe: "#5d4037",
    accent: "#ffd54f", sky: ["#1b2a4a", "#3d5a80"], size: 0.95, accessory: "headband" },
  { tier: 2, name: "とり", title: "速剣", trait: "構えが短く、二連斬で追ってくる",
    stage: "竹林の舞台", specialName: "二連斬", special: "double",
    hp: 370, dmg: 11, telegraphSec: 0.5, aggression: 0.68,
    guardP: 0.18, feintP: 0.06, counterP: 0.28, speed: 185,
    reach: 100, prefRange: 116, body: "#f48fb1", robe: "#6a1b9a",
    accent: "#ffffff", sky: ["#0d2b26", "#1b5e4b"], size: 0.9, accessory: "ribbon" },
  { tier: 3, name: "くま", title: "重剣", trait: "遅いが一太刀が重い。ガードも崩れる",
    stage: "石庭の舞台", specialName: "重斬", special: "heavy",
    hp: 495, dmg: 17, telegraphSec: 0.72, aggression: 0.52,
    guardP: 0.3, feintP: 0, counterP: 0.32, speed: 118,
    reach: 112, prefRange: 136, body: "#5d4037", robe: "#263238",
    accent: "#ff8a65", sky: ["#263238", "#546e7a"], size: 1.14, accessory: "belt" },
  { tier: 4, name: "かめ", title: "鉄壁", trait: "受けが硬く、斬撃を受け止めて返してくる",
    stage: "城門前の舞台", specialName: "払い斬", special: "sweep",
    hp: 470, dmg: 15, telegraphSec: 0.6, aggression: 0.55,
    guardP: 0.55, feintP: 0.05, counterP: 0.5, speed: 140,
    reach: 106, prefRange: 124, body: "#546e7a", robe: "#00838f",
    accent: "#b0bec5", sky: ["#102a43", "#335c81"], size: 1.05, accessory: "shield" },
  { tier: 5, name: "こうもり", title: "見せかけ", trait: "構えが影に化ける。早い回避を読まれる",
    stage: "霧の橋", specialName: "影分身", special: "shadow",
    hp: 440, dmg: 15, telegraphSec: 0.55, aggression: 0.62,
    guardP: 0.3, feintP: 0.38, counterP: 0.38, speed: 165,
    reach: 104, prefRange: 132, body: "#3949ab", robe: "#1a237e",
    accent: "#80deea", sky: ["#141b3d", "#37474f"], size: 0.97, accessory: "mask" },
  { tier: 6, name: "はやぶさ", title: "連斬", trait: "よけた直後に二太刀目が来る",
    stage: "夕焼けの丘", specialName: "二連斬", special: "double",
    hp: 470, dmg: 15, telegraphSec: 0.52, aggression: 0.72,
    guardP: 0.28, feintP: 0.1, counterP: 0.4, speed: 180,
    reach: 106, prefRange: 118, body: "#c62828", robe: "#7f1d1d",
    accent: "#ffecb3", sky: ["#3d1d4e", "#ad1457"], size: 1.0, accessory: "scarf" },
  { tier: 7, name: "おおかみ", title: "一番の剣士", trait: "速く重く、居合の一太刀が待つ",
    stage: "神社", specialName: "居合", special: "iaido",
    hp: 600, dmg: 22, telegraphSec: 0.5, aggression: 0.72,
    guardP: 0.4, feintP: 0.22, counterP: 0.46, speed: 174,
    reach: 112, prefRange: 130, body: "#4527a0", robe: "#311b92",
    accent: "#ffe082", sky: ["#0b1030", "#283593"], size: 1.08, accessory: "crown" },
  { tier: 8, name: "とら", title: "伝説", trait: "剣気波と居合を持つ伝説。再戦でさらに読んでくる",
    stage: "月夜の天守", specialName: "剣気波", special: "wave",
    hp: 800, dmg: 30, telegraphSec: 0.44, aggression: 0.76,
    guardP: 0.55, feintP: 0.34, counterP: 0.55, speed: 185,
    reach: 116, prefRange: 134, body: "#212121", robe: "#37474f",
    accent: "#fff8e1", sky: ["#050510", "#311b92"], size: 1.14, accessory: "starcrown" },
];
export const slashScoreMul = (tier: number): number =>
  1 + 0.02 * Math.max(0, tier - 1);
// Rematch learning: every win against the same swordsman
// grows their body and damage 20%, shortens the 構え 9%,
// and sharpens guard / feint / counter reading, so the
// ladder never becomes a formality at max build.
export const slashRematchScale = (rematchLv: number): number =>
  Math.pow(1.2, Math.max(0, rematchLv));
export const slashTelegraphSec = (
  base: number, gearPower: number, rematchLv: number,
): number => Math.max(0.3,
  (base + Math.max(0, gearPower) * 0.01) *
    Math.pow(0.91, Math.max(0, rematchLv)));
export const slashGuardP = (base: number, rematchLv: number): number =>
  Math.min(0.85, base + Math.max(0, rematchLv) * 0.09);
export const slashFeintP = (base: number, rematchLv: number): number =>
  Math.min(0.8, base + Math.max(0, rematchLv) * 0.08);
export const slashCounterP = (base: number, rematchLv: number): number =>
  Math.min(0.9, base + Math.max(0, rematchLv) * 0.09);
// 剣の星屑 carried home: a win pays by tier and counters,
// counters pay a little even in defeat, idling pays zero.
export const slashShardGain = (
  tier: number, win: boolean, counters: number, dealtFrac: number,
): number => (win ? 5 + 3 * tier + Math.floor(counters / 3) : 0) +
  (win ? 0 : Math.floor(counters / 4) + (dealtFrac >= 0.5 ? 2 : 0));

// 勝ち抜き挑戦: one entry fee, consecutive bouts from the
// chosen swordsman upward to the eighth. Health carries
// over with a 30% heal between bouts; after each win the
// player chooses to stop there or press on, and losing
// ends the run. The score is the mean of the won bouts
// plus a streak bonus (a lost bout counts at half weight,
// so pressing on can lower the settlement), which keeps
// one fee from buying several full settlements. Shards
// add a growing streak bonus per extra win. Every beaten
// swordsman still learns (tier wins +1 each), so repeated
// runs get harder instead of farming a certain clear.
export const SLASH_STREAK_HEAL = 0.3;
export const slashStreakScore = (
  wonScores: number[], lostScore: number | null,
): number => {
  const wins = wonScores.length;
  const bonus = Math.min(54, 18 * Math.max(0, wins - 1));
  const sum = wonScores.reduce((a, b) => a + b, 0);
  if (lostScore === null)
    return Math.round(sum / Math.max(1, wins) + bonus);
  return Math.round((sum + 0.5 * lostScore) / (wins + 0.5) + bonus);
};
export const slashStreakBonusShards = (wins: number): number =>
  wins >= 2 ? wins * (wins - 1) : 0; // 2連勝+2, 3連勝+6, 8連勝+56
// 真剣勝負: a rematch against a swordsman already beaten,
// fought as if they had learned one more stage. Shards
// pay half again; the score is divided down because a
// tougher body inflates the dealt-damage part of the
// score, so the settlement never beats the plain bout
// in expectation — the shards and the record are the prize.
export const SLASH_SHIN_REMATCH_BONUS = 1;
export const SLASH_SHIN_SHARD_MUL = 1.5;
export const SLASH_SHIN_SCORE_DIV = 1.15;

// Score conversion (2026-12-21 settlement fix): the raw
// bout score grows with the permanent upgrades and the
// gear shelf, so a maxed build converted wins against
// every swordsman into a settlement above the equal-
// skill rate (~0.965x). The score now measures the
// play, not the build: it is divided by a factor that
// is 1 with no upgrades and no gear (the first bouts
// convert exactly as before) and rises to about 1.46
// at the full build (90 upgrade levels, top gear),
// which keeps every mode's settlement expectation at
// or below the equal-skill rate even for maxed,
// skilled play. Upgrades still buy wins and shards;
// they no longer buy settlement margin.
export const slashScoreDivisor = (
  upgradeLvTotal: number, gearPower: number,
): number => 1 +
  0.38 * Math.pow(Math.min(90, Math.max(0, upgradeLvTotal)) / 90, 1.3) +
  Math.max(0, gearPower) * 0.007;
export const slashConvertScore = (
  raw: number, upgradeLvTotal: number, gearPower: number,
): number => Math.round(
  raw / slashScoreDivisor(upgradeLvTotal, gearPower));

export interface SlashUpgradeDef {
  id: string;
  name: string;
  mark: string;
  color: string;
  baseCost: number;
}
export const SLASH_UPGRADES: SlashUpgradeDef[] = [
  { id: "blade", name: "刃の研ぎ", mark: "刃", color: "#c62828", baseCost: 10 },
  { id: "body", name: "体の鍛え", mark: "体", color: "#5d4037", baseCost: 9 },
  { id: "foot", name: "足さばきの強化", mark: "足", color: "#00838f", baseCost: 9 },
  { id: "guard", name: "守りの強化", mark: "守", color: "#546e7a", baseCost: 9 },
  { id: "mind", name: "心の強化", mark: "心", color: "#43a047", baseCost: 10 },
  { id: "harvest", name: "収穫の袋", mark: "収", color: "#f9a825", baseCost: 12 },
];
export const slashUpgradeCost = (def: SlashUpgradeDef, lv: number): number =>
  Math.round(def.baseCost * Math.pow(1.6, Math.max(0, lv)));
// the exact numbers the duel uses, per level
export const slashBladeMul = (lv: number): number =>
  1 + 0.35 * (1 - Math.pow(0.88, lv)); // strike damage, approaches +35%
export const slashBodyBonus = (lv: number): number => lv * 5; // max HP +
export const slashFootMul = (lv: number): number =>
  1 + 0.25 * (1 - Math.pow(0.85, lv)); // footwork, approaches +25%
export const slashDodgeSec = (lv: number): number =>
  0.32 + 0.12 * (1 - Math.pow(0.85, lv)); // dodge invulnerability
export const slashGuardChipMul = (lv: number): number =>
  1 - 0.5 * (1 - Math.pow(0.85, lv)); // guarded damage, approaches half
export const slashMindBonus = (lv: number): number => lv * 4; // stamina max +
export const slashCounterSec = (lv: number): number =>
  0.35 * (1 - Math.pow(0.85, lv)); // counter window +, approaches +0.35s
export const slashHarvestMul = (lv: number): number => 1 + lv * 0.1;
export function slashUpgradeText(id: string, lv: number): string {
  switch (id) {
    case "blade": return `斬撃の威力 +${Math.round((slashBladeMul(lv) - 1) * 100)}%`;
    case "body": return `体力上限 +${slashBodyBonus(lv)}`;
    case "foot": return `足さばき +${Math.round((slashFootMul(lv) - 1) * 100)}%・回避の無敵${slashDodgeSec(lv).toFixed(2)}秒`;
    case "guard": return `ガードで受ける傷 -${Math.round((1 - slashGuardChipMul(lv)) * 100)}%`;
    case "mind": return `スタミナ上限 +${slashMindBonus(lv)}・反撃の隙 +${slashCounterSec(lv).toFixed(2)}秒`;
    case "harvest": return `持ち帰る剣の星屑 +${lv * 10}%`;
    default: return "";
  }
}


// 星屑ボス討伐 (remade 2026-12-21): eight named bosses on
// a ladder, each on its own stage with its own pattern
// set. Every attack is telegraphed (name + warning zone
// for telegraphSec), then the boss is exposed for
// recoverSec — damage outside the opening is armored to
// 34%, inside it the core takes about 3.7-4.9x, so the fight is
// read -> dodge/guard -> counter, never a damage race.
// At 66% and 33% health the boss roars (briefly
// invulnerable, deals no damage), gains a pattern and
// quickens. No single hit can take more than 16% of the
// fox's health. Beating a boss opens the next; every win
// against the same boss teaches it (health/damage +7% a
// win, telegraph x0.97, opening x0.98), so a maxed build
// still loses often — measured table in DATA-PLAN.md.
// hpSec is toughness in seconds of the starting
// slingshot's output before threat scaling (pve-ui).
export type BossPattern = "fan" | "aim" | "beam" | "wave" | "rain" | "charge";
export const BOSS_PATTERN_NAME: Record<BossPattern, string> = {
  fan: "扇弾", aim: "狙撃弾", beam: "光の柱",
  wave: "衝撃波", rain: "星の雨", charge: "突進",
};
export interface BossDef {
  tier: number;
  name: string;
  title: string;
  trait: string;
  stage: string;
  hpSec: number;
  dmg: number; // per hit before rematch scaling / cap
  telegraphSec: number;
  recoverSec: number; // the opening after each attack
  idleSec: number;
  patterns: BossPattern[]; // phase 1; later phases add
  phase2: BossPattern;
  phase3: BossPattern;
  weak: BossPattern; // after this technique the opening is long
  weakText: string; // how to read the weakness, shown on select
  combo: [BossPattern, BossPattern]; // rage chain, in order
  body: string;
  dark: string;
  accent: string;
  sky: [string, string];
  size: number;
  shape: "golem" | "moth" | "serpent" | "knight" |
    "jelly" | "dragon" | "crown" | "star";
}
export const BOSS_OPPONENTS: BossDef[] = [
  { tier: 1, name: "くま", title: "岩の番人", trait: "扇弾と衝撃波。予告を見て横へ逃げ、隙に撃ち込もう",
    stage: "採石場", hpSec: 108, dmg: 8, telegraphSec: 0.7,
    recoverSec: 2.2, idleSec: 0.71, patterns: ["fan", "wave"],
    phase2: "aim", phase3: "fan",
    weak: "wave", weakText: "衝撃波のあとは跳ね上がって隙が長い",
    combo: ["wave", "fan"],
    body: "#8d6e63", dark: "#4e342e", accent: "#ffd54f",
    sky: ["#1b2a4a", "#3d5a80"], size: 1.0, shape: "golem" },
  { tier: 2, name: "が", title: "夜の蛾", trait: "狙撃弾を重ねてくる。動き続けると狙いがずれる",
    stage: "月明かりの森", hpSec: 112, dmg: 9, telegraphSec: 0.65,
    recoverSec: 2.05, idleSec: 0.67, patterns: ["aim", "fan"],
    phase2: "rain", phase3: "aim",
    weak: "rain", weakText: "星の雨のあとは翅を休めて隙が長い",
    combo: ["aim", "rain"],
    body: "#b39ddb", dark: "#4527a0", accent: "#fff9c4",
    sky: ["#141b3d", "#37474f"], size: 0.94, shape: "moth" },
  { tier: 3, name: "へび", title: "海の主", trait: "星の雨と突進。光る柱の間へ逃げよう",
    stage: "入り江", hpSec: 128, dmg: 12, telegraphSec: 0.61,
    recoverSec: 1.95, idleSec: 0.63, patterns: ["rain", "charge"],
    phase2: "wave", phase3: "rain",
    weak: "charge", weakText: "突進のあとは体が伸び切って隙が長い",
    combo: ["rain", "charge"],
    body: "#26a69a", dark: "#004d40", accent: "#b2dfdb",
    sky: ["#0a2e3a", "#00695c"], size: 1.04, shape: "serpent" },
  { tier: 4, name: "しか", title: "鉄壁", trait: "光の柱と突進。柱の予告が消える前に横へ",
    stage: "城門前の広場", hpSec: 130, dmg: 14, telegraphSec: 0.58,
    recoverSec: 1.85, idleSec: 0.60, patterns: ["beam", "charge"],
    phase2: "fan", phase3: "beam",
    weak: "beam", weakText: "光の柱のあとは剣を支えに隙が長い",
    combo: ["beam", "charge"],
    body: "#78909c", dark: "#263238", accent: "#ffcc80",
    sky: ["#102a43", "#335c81"], size: 1.06, shape: "knight" },
  { tier: 5, name: "くらげ", title: "深い海の姫", trait: "星の雨と扇弾が重なる。ガードも混ぜよう",
    stage: "深海の宮殿", hpSec: 130, dmg: 16, telegraphSec: 0.55,
    recoverSec: 1.75, idleSec: 0.57, patterns: ["rain", "fan"],
    phase2: "aim", phase3: "rain",
    weak: "fan", weakText: "扇弾のあとは傘が開いて隙が長い",
    combo: ["rain", "fan"],
    body: "#f48fb1", dark: "#880e4f", accent: "#fce4ec",
    sky: ["#0d1b3e", "#4a148c"], size: 0.98, shape: "jelly" },
  { tier: 6, name: "りゅう", title: "炎の竜", trait: "突進のあと衝撃波。回避の無敵で抜けよう",
    stage: "溶岩の火口", hpSec: 128, dmg: 18, telegraphSec: 0.52,
    recoverSec: 1.65, idleSec: 0.54, patterns: ["charge", "wave"],
    phase2: "fan", phase3: "charge",
    weak: "wave", weakText: "衝撃波のあとは首を垂れて隙が長い",
    combo: ["charge", "wave"],
    body: "#e64a19", dark: "#7f1d1d", accent: "#ffecb3",
    sky: ["#3d1d4e", "#ad1457"], size: 1.1, shape: "dragon" },
  { tier: 7, name: "おおかみ", title: "一番強い王", trait: "光の柱と狙撃弾。予告が短い分、隙は確実に",
    stage: "銀の玉座", hpSec: 130, dmg: 20, telegraphSec: 0.49,
    recoverSec: 1.55, idleSec: 0.52, patterns: ["beam", "aim"],
    phase2: "rain", phase3: "beam",
    weak: "aim", weakText: "狙撃弾のあとは玉座へ戻るまで隙が長い",
    combo: ["beam", "aim"],
    body: "#5e35b1", dark: "#311b92", accent: "#ffe082",
    sky: ["#0b1030", "#283593"], size: 1.08, shape: "crown" },
  { tier: 8, name: "くじら", title: "伝説", trait: "全ての技を持つ伝説。再戦でさらに読んでくる",
    stage: "空の上", hpSec: 125, dmg: 22, telegraphSec: 0.46,
    recoverSec: 1.45, idleSec: 0.49, patterns: ["fan", "beam", "charge"],
    phase2: "rain", phase3: "aim",
    weak: "charge", weakText: "突進のあとは核がむき出しで隙が長い",
    combo: ["fan", "beam"],
    body: "#263238", dark: "#050510", accent: "#e3c565",
    sky: ["#050510", "#311b92"], size: 1.16, shape: "star" },
];
export const BOSS_TIME_SEC = 180;
export const BOSS_ARMOR_MUL = 0.34; // damage outside the opening
export const BOSS_COUNTER_MUL = 3.7; // damage into the exposed core
// Tempo (2026-12-21): a maxed skilled fight used to run
// 95-114s; the read -> dodge/guard -> counter loop is
// kept, but idle time, attack time, the roar and the
// opening all turn over faster while the counter itself
// bites much harder, landing the same fight in 60-80s
// without cutting boss health (measured in DATA-PLAN.md).
export const BOSS_INTRO_SEC = 0.8;
export const BOSS_ROAR_SEC = 0.9;
export const bossAttackSec = (pattern: BossPattern): number =>
  pattern === "charge" ? 0.6 : pattern === "aim" ? 0.68 : 0.52;
// Weakness technique: after a boss's weak technique the
// opening lasts longer and the counter bites harder;
// after every other technique the opening is shorter and
// softer, so reading which technique just came out
// matters. Both openings turn over faster than before
// and both counters bite harder (tempo fix above).
export const BOSS_WEAK_RECOVER_MUL = 1.12;
export const BOSS_WEAK_COUNTER_MUL = 4.9;
export const BOSS_PLAIN_RECOVER_MUL = 0.7;
export const BOSS_PLAIN_COUNTER_MUL = 3.7;
// Rage chain: from phase 2 the boss sometimes follows its
// first technique straight into its combo partner with a
// short telegraph, then hangs exposed longer. Phase 3
// chains more often and telegraphs faster.
export const bossComboChance = (phase: number): number =>
  phase >= 3 ? 0.55 : phase === 2 ? 0.38 : 0;
export const BOSS_COMBO_TELE_MUL = 0.62;
export const BOSS_COMBO_RECOVER_MUL = 1.18;
// surviving the rage chain also makes the counter heavier
export const BOSS_COMBO_COUNTER_MUL = 1.18;
export const bossScoreMul = (tier: number): number =>
  1 + 0.03 * Math.max(0, tier - 1);
export const bossRematchScale = (rematchLv: number): number =>
  Math.pow(1.07, Math.max(0, rematchLv));
// rematch damage grows faster than rematch health, so a
// farmed boss eventually hits hard enough to end the run
export const bossRematchDmgScale = (rematchLv: number): number =>
  Math.pow(1.13, Math.max(0, rematchLv));
export const bossTelegraphSec = (base: number, rematchLv: number): number =>
  Math.max(0.34, base * Math.pow(0.97, Math.max(0, rematchLv)));
export const bossRecoverSec = (base: number, bonus: number, rematchLv: number): number =>
  Math.max(1.05, (base + bonus) * Math.pow(0.98, Math.max(0, rematchLv)));
// 討伐の星屑 carried home: a win pays by tier and clean
// counters, counters and phase breaks pay a little even
// in defeat, idling (never moving) pays exactly nothing.
export const bossShardGain = (
  tier: number, win: boolean, counters: number,
  phaseBreaks: number, moved: boolean,
): number => !moved ? 0
  : (win ? 5 + 3 * tier + Math.floor(counters / 3) : 0) +
    (win ? 0 : Math.floor(counters / 4) + phaseBreaks * 2);
// Integer score, computed once at the end from whole
// counts — no fractional points anywhere on screen.
export const bossScore = (
  tier: number, win: boolean, dealtFrac: number,
  counters: number, phaseBreaks: number, timeLeftSec: number,
  moved: boolean,
): number => !moved ? 0 : Math.floor(
  (Math.max(0, Math.min(1, dealtFrac)) * 330 + counters * 8 +
    phaseBreaks * 25 +
    // 撃破ボーナス260: at 200 the skilled line (top boss,
    // 12 counters, 3 breaks, 90s left) won only 61.6% of
    // sessions against the 900 rival, the lowest of the
    // nine published kinds; 260 lifts it past 70% while
    // idle stays exactly 0 (measured 2026-12-22)
    (win ? 260 + Math.max(0, timeLeftSec) * 0.9 : 0)) *
  bossScoreMul(tier));
// Score conversion (2026-12-21 settlement fix, same shape
// as the slash arena): the raw score grows with the
// permanent upgrades and the gear shelf, so it is divided
// back down — 1 with no upgrades and no gear (the first
// fights convert exactly as scored), about 1.37 at the
// full build (90 upgrade levels, top gear). Upgrades buy
// wins and shards; they no longer buy settlement margin,
// so maxed skilled play settles at or below the
// equal-skill rate (measured table in DATA-PLAN.md).
export const bossScoreDivisor = (
  upgradeLvTotal: number, gearPower: number,
): number => 1 +
  0.30 * Math.pow(Math.min(90, Math.max(0, upgradeLvTotal)) / 90, 1.3) +
  Math.max(0, gearPower) * 0.006;
export const bossConvertScore = (
  raw: number, upgradeLvTotal: number, gearPower: number,
): number => Math.round(
  raw / bossScoreDivisor(upgradeLvTotal, gearPower));
// 連戦挑戦: one fee, from the chosen boss up to the
// eighth, health carried with a 30% heal on each win and
// a continue/cash-out choice. The score is the mean of
// the won fights plus a capped streak bonus; a lost
// fight mixes in at half weight, so pushing on can lower
// the settlement. Shards pay per fight plus a streak
// bonus, and every beaten boss learns one stage.
export const BOSS_STREAK_HEAL = 0.3;
export const bossStreakScore = (
  wonScores: number[], lostScore: number | null,
): number => {
  const wins = wonScores.length;
  const bonus = Math.min(54, 18 * Math.max(0, wins - 1));
  const sum = wonScores.reduce((a, b) => a + b, 0);
  if (lostScore === null)
    return Math.round(sum / Math.max(1, wins) + bonus);
  return Math.round((sum + 0.5 * lostScore) / (wins + 0.5) + bonus);
};
export const bossStreakBonusShards = (wins: number): number =>
  wins >= 2 ? wins * (wins - 1) : 0; // 2連勝+2, 3連勝+6, 8連勝+56
// 真剣勝負: a boss already beaten, fought as if it had
// learned one more stage. Shards pay half again; the
// score is divided down so the settlement never beats
// the plain fight in expectation.
export const BOSS_SHIN_REMATCH_BONUS = 1;
export const BOSS_SHIN_SHARD_MUL = 1.5;
export const BOSS_SHIN_SCORE_DIV = 1.15;

export interface BossUpgradeDef {
  id: string;
  name: string;
  mark: string;
  color: string;
  baseCost: number;
}
export const BOSS_UPGRADES: BossUpgradeDef[] = [
  { id: "fang", name: "牙の研ぎ", mark: "牙", color: "#c62828", baseCost: 10 },
  { id: "body", name: "体の鍛え", mark: "体", color: "#5d4037", baseCost: 9 },
  { id: "foot", name: "足さばきの強化", mark: "足", color: "#00838f", baseCost: 9 },
  { id: "guard", name: "守りの強化", mark: "守", color: "#546e7a", baseCost: 9 },
  { id: "core", name: "核を穿つ力", mark: "核", color: "#f9a825", baseCost: 10 },
  { id: "harvest", name: "収穫の袋", mark: "収", color: "#43a047", baseCost: 12 },
];
export const bossUpgradeCost = (def: BossUpgradeDef, lv: number): number =>
  Math.round(def.baseCost * Math.pow(1.6, Math.max(0, lv)));
// the exact numbers the boss fight uses, per level
export const bossFangMul = (lv: number): number =>
  1 + 0.45 * (1 - Math.pow(0.88, lv)); // weapon damage, approaches +45%
export const bossBodyBonus = (lv: number): number => lv * 4; // max HP +
export const bossFootMul = (lv: number): number =>
  1 + 0.25 * (1 - Math.pow(0.85, lv)); // move speed, approaches +25%
export const bossDodgeSec = (lv: number): number =>
  0.34 + 0.14 * (1 - Math.pow(0.85, lv)); // dodge invulnerability
export const bossGuardChipMul = (lv: number): number =>
  0.3 - 0.18 * (1 - Math.pow(0.85, lv)); // guarded damage 30% -> 12%
export const bossCoreBonusSec = (lv: number): number =>
  0.5 * (1 - Math.pow(0.85, lv)); // opening lasts longer, approaches +0.5s
export const bossHarvestMul = (lv: number): number => 1 + lv * 0.1;
export function bossUpgradeText(id: string, lv: number): string {
  switch (id) {
    case "fang": return `武器の威力 +${Math.round((bossFangMul(lv) - 1) * 100)}%`;
    case "body": return `体力上限 +${bossBodyBonus(lv)}`;
    case "foot": return `移動速度 +${Math.round((bossFootMul(lv) - 1) * 100)}%・回避の無敵${bossDodgeSec(lv).toFixed(2)}秒`;
    case "guard": return `ガードで受ける傷 ${Math.round(bossGuardChipMul(lv) * 100)}%まで減る`;
    case "core": return lv > 0
      ? `ボスの隙が${bossCoreBonusSec(lv).toFixed(2)}秒長くなる`
      : "ボスの隙が長くなる（まだなし）";
    case "harvest": return `持ち帰る討伐の星屑 +${lv * 10}%`;
    default: return "";
  }
}

// ---------- 星屑パット: 18 courses in 6 tours of 3 holes.
// A tour is won by finishing at or under its target strokes.
// Rematch learning: every tour win tightens the target,
// steepens slope/grain and shrinks the cup, so a maxed
// player cannot farm one tour forever. ----------
export interface PuttTourDef {
  tier: number;
  name: string;
  desc: string;
  courses: [number, number, number]; // indices into the 18 courses
  pars: [number, number, number];
  target: number; // total strokes to win, before rematch
}
export const PUTT_TOURS: PuttTourDef[] = [
  { tier: 1, name: "星空の巡り", desc: "素直な芝と緩い傾斜。読みの基本を覚える巡り",
    courses: [0, 2, 11], pars: [3, 3, 3], target: 8 },
  { tier: 2, name: "月明かりの巡り", desc: "芝の目が強く、真っすぐ打っても曲がる巡り",
    courses: [1, 9, 14], pars: [3, 3, 3], target: 8 },
  { tier: 3, name: "岩と橋の巡り", desc: "岩と壁の跳ね返りを読む巡り",
    courses: [4, 13, 8], pars: [3, 3, 3], target: 9 },
  { tier: 4, name: "池と波の巡り", desc: "池の罰打と波の傾斜が待ち受ける巡り",
    courses: [6, 16, 15], pars: [3, 3, 4], target: 11 },
  { tier: 5, name: "迷路の巡り", desc: "壁の迷路を抜ける巡り。跳ね返りの角度が命",
    courses: [3, 7, 12], pars: [4, 4, 4], target: 10 },
  { tier: 6, name: "銀河の巡り", desc: "強い傾斜と芝の目、狭い通り道の巡り",
    courses: [5, 10, 17], pars: [4, 4, 4], target: 11 },
];
export const puttParTotal = (tour: PuttTourDef): number =>
  tour.pars[0] + tour.pars[1] + tour.pars[2];
export const puttTargetStrokes = (tour: PuttTourDef, rematchLv: number): number =>
  Math.max(puttParTotal(tour) - 3,
    tour.target - Math.floor(Math.max(0, rematchLv) / 2));
export const puttCondMul = (rematchLv: number): number =>
  1 + 0.22 * Math.max(0, rematchLv); // slope + grain strength
export const puttCupMul = (rematchLv: number): number =>
  Math.max(0.42, 1 - 0.09 * Math.max(0, rematchLv));
// 芝の熱 (heat stage 0..3) folded into the hole's actual
// difficulty values: slope, grain and wind accel all scale
// by the stage difficulty and the cup shrinks 4% a stage.
// Pure and heat-explicit so the caller passes the heat it
// holds right now (hole start, every rolling frame, every
// draw) and the values can never lag the displayed stage
// behind a memoised callback. Payouts never read this.
export interface PuttHeatEnvValues {
  heatStage: number; heatMul: number;
  slopeAcc: number; grainAcc: number;
  windAccX: number; windAccY: number; cupR: number;
}
export function puttHeatEnvValues(input: {
  heat: number;
  baseSlopeAcc: number; baseGrainAcc: number;
  condSlopeMul: number; condGrainMul: number;
  windAcc: number; windDeg: number; cupBaseR: number;
}): PuttHeatEnvValues {
  const heatStage = playDepthStage(input.heat);
  const heatMul = playDepthDifficulty(heatStage);
  const windA = (input.windDeg * Math.PI) / 180;
  return {
    heatStage, heatMul,
    slopeAcc: input.baseSlopeAcc * input.condSlopeMul * heatMul,
    grainAcc: input.baseGrainAcc * input.condGrainMul * heatMul,
    windAccX: Math.cos(windA) * input.windAcc * heatMul,
    windAccY: Math.sin(windA) * input.windAcc * heatMul,
    cupR: input.cupBaseR * (1 - 0.04 * heatStage),
  };
}
// 芝の星屑 carried home: a tour win pays by tier and
// under-target margin, sunk holes pay a little in defeat,
// idling (no stroke at all) pays zero.
export const puttShardGain = (
  tier: number, win: boolean, margin: number, sunkHoles: number,
  strokes: number,
): number => strokes <= 0 ? 0
  : (win ? 5 + 3 * tier + Math.max(0, margin) * 2 : sunkHoles);

export interface PuttUpgradeDef {
  id: string;
  name: string;
  mark: string;
  color: string;
  baseCost: number;
}
export const PUTT_UPGRADES: PuttUpgradeDef[] = [
  { id: "putter", name: "パターの強化", mark: "打", color: "#2e7d32", baseCost: 10 },
  { id: "read", name: "芝読みの強化", mark: "読", color: "#00838f", baseCost: 9 },
  { id: "spin", name: "回転の強化", mark: "回", color: "#6a1b9a", baseCost: 9 },
  { id: "cup", name: "カップの強化", mark: "穴", color: "#c62828", baseCost: 10 },
  { id: "calm", name: "静かな構え", mark: "静", color: "#546e7a", baseCost: 9 },
  { id: "harvest", name: "収穫の袋", mark: "収", color: "#f9a825", baseCost: 12 },
];
export const puttUpgradeCost = (def: PuttUpgradeDef, lv: number): number =>
  Math.round(def.baseCost * Math.pow(1.6, Math.max(0, lv)));
// the exact numbers the putter uses, per level
export const puttChargeMul = (lv: number): number =>
  1 - 0.35 * (1 - Math.pow(0.85, lv)); // charge speed, approaches -35%
export const puttGuideSec = (lv: number): number =>
  0.45 + 0.85 * (1 - Math.pow(0.85, lv)); // preview dots, approaches 1.3s
export const puttSpinMul = (lv: number): number =>
  1 + 0.6 * (1 - Math.pow(0.85, lv)); // spin effect, approaches +60%
export const puttCupBonus = (lv: number): number =>
  6 * (1 - Math.pow(0.85, lv)); // cup capture radius +, approaches +6px
export const puttCalmMul = (lv: number): number =>
  1 - 0.5 * (1 - Math.pow(0.85, lv)); // grain effect, approaches half
export const puttHarvestMul = (lv: number): number => 1 + lv * 0.1;
// Score conversion (cg-putt-convert-1221): raw hole
// points were measured with the shipped physics (best-
// shot search + execution noise): a maxed skilled build
// averages about 780 raw on the first tour and 680 on
// the sixth, against the same 600-point rival on every
// tour, so the plaza score scales slightly with tour
// tier and is discounted by permanent upgrades and
// gear — a maxed build sinks more holes and must not
// settle above the equal-skill principle. The divisor
// is exactly 1 with no upgrades and no gear; at the
// maximum (90 upgrade levels, gear power 11) it is
// about 1.25. Upgrades buy tour wins and 芝の星屑, not
// coin profit (measured table in DATA-PLAN 2026-12-21).
export const puttScoreMul = (tour: PuttTourDef): number =>
  0.86 * (1 + 0.01 * Math.max(0, tour.tier - 1));
export const puttScoreDivisor = (
  upgradeLvTotal: number, gearPower: number,
): number =>
  1 + 0.16 * Math.pow(Math.min(90, Math.max(0, upgradeLvTotal)) / 90, 1.3) +
  Math.max(0, gearPower) * 0.008;
export const puttConvertScore = (
  raw: number, tour: PuttTourDef,
  upgradeLvTotal: number, gearPower: number,
): number => Math.round(
  raw * puttScoreMul(tour) /
  puttScoreDivisor(upgradeLvTotal, gearPower));
// 連巡り挑戦: one fee, from the chosen tour up to the
// sixth in a row, with a continue / cash-out choice
// after every tour win. The score is the mean of the
// won tours plus a capped streak bonus; a lost tour
// mixes in at half weight, so pushing on can lower the
// settlement. Shards pay per tour plus a streak bonus,
// and every beaten tour learns one rematch stage.
export const puttStreakScore = (
  wonScores: number[], lostScore: number | null,
): number => {
  const wins = wonScores.length;
  const bonus = Math.min(36, 12 * Math.max(0, wins - 1));
  const sum = wonScores.reduce((a, b) => a + b, 0);
  if (lostScore === null)
    return Math.round(sum / Math.max(1, wins) + bonus);
  return Math.round((sum + 0.5 * lostScore) / (wins + 0.5) + bonus);
};
export const puttStreakShardBonus = (wins: number): number =>
  Math.max(0, wins) * Math.max(0, wins - 1);
// 真剣巡り: only tours already cleared, and they come
// with one extra rematch stage of learning (steeper
// slope/grain, smaller cup, tighter target). Shards pay
// half again as much; the score is divided by 1.15 so
// the settlement expectation stays at or below a plain
// tour.
export const PUTT_SHIN_SCORE_DIVISOR = 1.15;
export const PUTT_SHIN_SHARD_MUL = 1.5;
export function puttUpgradeText(id: string, lv: number): string {
  switch (id) {
    case "putter": return `強さの溜まる速さ -${Math.round((1 - puttChargeMul(lv)) * 100)}%`;
    case "read": return `転がり予測の点 ${puttGuideSec(lv).toFixed(2)}秒分`;
    case "spin": return `回転の効き +${Math.round((puttSpinMul(lv) - 1) * 100)}%`;
    case "cup": return `カップ判定の大きさ +${puttCupBonus(lv).toFixed(1)}`;
    case "calm": return `芝の目の影響 -${Math.round((1 - puttCalmMul(lv)) * 100)}%`;
    case "harvest": return `持ち帰る芝の星屑 +${lv * 10}%`;
    default: return "";
  }
}

// ---------- 星屑釣り: 6 spots in a ladder, 30 species.
// A round is five casts. Cast, wait (some fish feint with
// nibbles before the real bite), strike when the bobber
// sinks, then work the reel: hold to gain line while the
// tension climbs, release before it snaps, but never let
// it go slack or the hook slips. Each species fights with
// its own habit — steady, surging, running sideways,
// diving, jumping, or stubborn — and the surge/jump is
// telegraphed so releasing in time is the skill. Winning
// a spot (score at or over its target) opens the next;
// every win at a spot tightens it (rematch learning:
// narrower strike window, stronger pull), so a maxed
// angler cannot farm one spot forever. 潮の星屑 carried
// home buys permanent upgrades that survive rebirth;
// every effect tapers and gear help is capped, so no
// build makes landing a fish certain. ----------
export type FishPattern =
  | "steady" | "surge" | "runner" | "diver" | "jumper" | "stubborn";
export const FISH_PATTERN_NAME: Record<FishPattern, string> = {
  steady: "素直な引き", surge: "突進", runner: "横走り",
  diver: "潜行", jumper: "跳躍", stubborn: "粘り",
};
export interface FishDef {
  id: string;
  name: string;
  tier: number; // spot tier 1..6 where it lives
  rarity: number; // 0 common .. 4 legendary
  pts: number;
  pull: number; // tension strength while reeling
  stamina: number; // divides reel speed
  pattern: FishPattern;
  feint: number; // max nibbles before the real bite
  color: string;
  accent: string;
  shape: "round" | "long" | "flat" | "eel" | "angler" | "tuna" | "whale";
  size: number;
  desc: string;
}
export const FISH_DEFS: FishDef[] = [
  // 星空の池
  { id: "funa", name: "池のフナ", tier: 1, rarity: 0, pts: 95, pull: 0.72, stamina: 0.8, pattern: "steady", feint: 0, color: "#90caf9", accent: "#e3f2fd", shape: "round", size: 34, desc: "池の主役。素直に引く" },
  { id: "dojo", name: "泥星ドジョウ", tier: 1, rarity: 0, pts: 95, pull: 0.78, stamina: 0.85, pattern: "diver", feint: 1, color: "#a1887f", accent: "#d7ccc8", shape: "eel", size: 38, desc: "底へ潜って粘る" },
  { id: "ayu", name: "銀鱗アユ", tier: 1, rarity: 1, pts: 140, pull: 0.95, stamina: 0.95, pattern: "runner", feint: 1, color: "#eceff1", accent: "#80cbc4", shape: "long", size: 42, desc: "左右へ走り回る" },
  { id: "nijimasu", name: "虹鱗ニジマス", tier: 1, rarity: 2, pts: 200, pull: 1.18, stamina: 1.12, pattern: "jumper", feint: 1, color: "#f48fb1", accent: "#fff59d", shape: "long", size: 46, desc: "跳ねて糸を緩めに来る" },
  { id: "koi", name: "金鱗コイ", tier: 1, rarity: 3, pts: 280, pull: 1.42, stamina: 1.38, pattern: "stubborn", feint: 2, color: "#ffd54f", accent: "#ff8f00", shape: "round", size: 54, desc: "池の大物。重くて粘る" },
  // 月明かりの川
  { id: "haya", name: "苔星ハヤ", tier: 2, rarity: 0, pts: 95, pull: 0.8, stamina: 0.84, pattern: "runner", feint: 0, color: "#a5d6a7", accent: "#33691e", shape: "long", size: 36, desc: "流れに乗って走る" },
  { id: "tsukiayu", name: "月明かりのアユ", tier: 2, rarity: 1, pts: 145, pull: 1.0, stamina: 0.98, pattern: "runner", feint: 1, color: "#b0bec5", accent: "#eceff1", shape: "long", size: 44, desc: "月明かりに銀色に光る" },
  { id: "iwana", name: "渓流イワナ", tier: 2, rarity: 1, pts: 145, pull: 1.04, stamina: 1.02, pattern: "steady", feint: 1, color: "#8d6e63", accent: "#ffecb3", shape: "long", size: 46, desc: "岩陰から力強く引く" },
  { id: "yamame", name: "銀河ヤマメ", tier: 2, rarity: 2, pts: 205, pull: 1.26, stamina: 1.16, pattern: "jumper", feint: 2, color: "#7986cb", accent: "#e8eaf6", shape: "long", size: 48, desc: "星空の斑点で跳ねる" },
  { id: "takikoi", name: "滝登りコイ", tier: 2, rarity: 3, pts: 285, pull: 1.52, stamina: 1.42, pattern: "surge", feint: 1, color: "#ef9a9a", accent: "#ffffff", shape: "round", size: 56, desc: "滝を登る勢いで突進する" },
  // 蛍火の湖
  { id: "wakasagi", name: "蛍火ワカサギ", tier: 3, rarity: 0, pts: 100, pull: 0.86, stamina: 0.88, pattern: "steady", feint: 1, color: "#fff59d", accent: "#f9a825", shape: "long", size: 34, desc: "蛍の光に集まる小魚" },
  { id: "kirifuna", name: "霧星フナ", tier: 3, rarity: 1, pts: 145, pull: 1.08, stamina: 1.05, pattern: "diver", feint: 1, color: "#b39ddb", accent: "#ede7f6", shape: "round", size: 46, desc: "霧の底へ潜る" },
  { id: "namazu", name: "湖底ナマズ", tier: 3, rarity: 2, pts: 210, pull: 1.34, stamina: 1.3, pattern: "stubborn", feint: 1, color: "#546e7a", accent: "#cfd8dc", shape: "eel", size: 58, desc: "湖底に張り付いて粘る" },
  { id: "hotarubass", name: "蛍鱗バス", tier: 3, rarity: 2, pts: 210, pull: 1.38, stamina: 1.2, pattern: "surge", feint: 2, color: "#66bb6a", accent: "#fff59d", shape: "round", size: 52, desc: "蛍鱗を光らせて突進する" },
  { id: "tsukiyomi", name: "月読ウナギ", tier: 3, rarity: 3, pts: 290, pull: 1.58, stamina: 1.45, pattern: "diver", feint: 2, color: "#3949ab", accent: "#c5cae9", shape: "eel", size: 62, desc: "月明かりの底を泳ぐ" },
  // 潮騒の入り江
  { id: "iwashi", name: "潮星イワシ", tier: 4, rarity: 0, pts: 100, pull: 0.92, stamina: 0.92, pattern: "runner", feint: 0, color: "#81d4fa", accent: "#e1f5fe", shape: "long", size: 38, desc: "群れで走る銀の魚" },
  { id: "karei", name: "砂星カレイ", tier: 4, rarity: 1, pts: 150, pull: 1.14, stamina: 1.1, pattern: "diver", feint: 1, color: "#d7ccc8", accent: "#8d6e63", shape: "flat", size: 50, desc: "砂に潜って張り付く" },
  { id: "tai", name: "潮騒タイ", tier: 4, rarity: 2, pts: 210, pull: 1.42, stamina: 1.24, pattern: "steady", feint: 1, color: "#ef5350", accent: "#ffcdd2", shape: "round", size: 54, desc: "入り江の王様。力強い" },
  { id: "hirame", name: "紅星ヒラメ", tier: 4, rarity: 2, pts: 210, pull: 1.46, stamina: 1.28, pattern: "diver", feint: 2, color: "#ec407a", accent: "#fce4ec", shape: "flat", size: 56, desc: "底から急に浮き上がる" },
  { id: "buri", name: "渦巻ブリ", tier: 4, rarity: 3, pts: 295, pull: 1.66, stamina: 1.5, pattern: "surge", feint: 1, color: "#26a69a", accent: "#e0f2f1", shape: "tuna", size: 62, desc: "渦を巻いて突進する" },
  // 大物の海
  { id: "saba", name: "青星サバ", tier: 5, rarity: 0, pts: 105, pull: 1.03, stamina: 1.01, pattern: "runner", feint: 1, color: "#42a5f5", accent: "#bbdefb", shape: "long", size: 44, desc: "青い背で走り続ける" },
  { id: "sanma", name: "銀波サンマ", tier: 5, rarity: 1, pts: 150, pull: 1.25, stamina: 1.13, pattern: "jumper", feint: 1, color: "#cfd8dc", accent: "#78909c", shape: "long", size: 50, desc: "波間を跳ねて逃げる" },
  { id: "katsuo", name: "海のカツオ", tier: 5, rarity: 2, pts: 215, pull: 1.55, stamina: 1.35, pattern: "surge", feint: 1, color: "#5c6bc0", accent: "#e8eaf6", shape: "tuna", size: 58, desc: "止まらず突進し続ける" },
  { id: "ankou", name: "深海アンコウ", tier: 5, rarity: 3, pts: 300, pull: 1.77, stamina: 1.60, pattern: "diver", feint: 2, color: "#4db6ac", accent: "#fff59d", shape: "angler", size: 60, desc: "提灯の光で誘って潜る" },
  { id: "maguro", name: "大きなマグロ", tier: 5, rarity: 4, pts: 420, pull: 1.97, stamina: 1.77, pattern: "surge", feint: 1, color: "#ba68c8", accent: "#f3e5f5", shape: "tuna", size: 68, desc: "大物の海の伝説" },
  // 深い海
  { id: "mebaru", name: "闇星メバル", tier: 6, rarity: 1, pts: 155, pull: 1.33, stamina: 1.19, pattern: "steady", feint: 1, color: "#7e57c2", accent: "#d1c4e9", shape: "round", size: 50, desc: "闇の中で目だけ光る" },
  { id: "kurageuo", name: "幽光クラゲ魚", tier: 6, rarity: 2, pts: 220, pull: 1.61, stamina: 1.39, pattern: "diver", feint: 2, color: "#80deea", accent: "#e0f7fa", shape: "angler", size: 56, desc: "幽かに光って潜る" },
  { id: "shinenankou", name: "深い海のアンコウ", tier: 6, rarity: 3, pts: 310, pull: 1.87, stamina: 1.67, pattern: "diver", feint: 2, color: "#26c6da", accent: "#fff59d", shape: "angler", size: 64, desc: "深い海の提灯。重く潜る" },
  { id: "kajiki", name: "大きなカジキ", tier: 6, rarity: 4, pts: 430, pull: 2.07, stamina: 1.85, pattern: "surge", feint: 2, color: "#283593", accent: "#e3c565", shape: "tuna", size: 72, desc: "剣のような鼻の魚" },
  { id: "kujirauo", name: "銀河クジラ魚", tier: 6, rarity: 4, pts: 430, pull: 2.00, stamina: 2.00, pattern: "stubborn", feint: 1, color: "#1565c0", accent: "#bbdefb", shape: "whale", size: 78, desc: "銀河を泳ぐ最大の魚" },
];
export const FISH_RARITY_NAME = ["よく見る", "珍しい", "貴重", "大物", "伝説"] as const;

export interface FishSpotDef {
  tier: number;
  name: string;
  desc: string;
  sky: [string, string];
  water: string;
  deep: string;
  windowMul: number; // strike window scale
  target: number; // score to win the spot and open the next
  weights: number[]; // per species of this tier, in FISH_DEFS order
  scene: "pond" | "river" | "lake" | "cove" | "sea" | "abyss";
}
export const FISH_SPOTS: FishSpotDef[] = [
  { tier: 1, name: "星空の池", desc: "穏やかな池。合わせも引きも優しい入門の釣り場",
    sky: ["#0b3550", "#1565c0"], water: "#1e88e5", deep: "#0d47a1",
    windowMul: 1.15, target: 640, weights: [34, 26, 22, 13, 5], scene: "pond" },
  { tier: 2, name: "月明かりの川", desc: "流れが速く、魚が左右へ走る川",
    sky: ["#123524", "#1b5e20"], water: "#1b7a6b", deep: "#004d40",
    windowMul: 1.05, target: 710, weights: [30, 26, 22, 15, 7], scene: "river" },
  { tier: 3, name: "蛍火の湖", desc: "蛍の光る湖。底へ潜る魚が多い",
    sky: ["#1a2340", "#283593"], water: "#283593", deep: "#10163a",
    windowMul: 1.0, target: 690, weights: [28, 26, 20, 17, 9], scene: "lake" },
  { tier: 4, name: "潮騒の入り江", desc: "潮の満ち引きで魚の引きが重くなる入り江",
    sky: ["#263238", "#00695c"], water: "#00838f", deep: "#004d5a",
    windowMul: 0.94, target: 660, weights: [30, 27, 21, 15, 7], scene: "cove" },
  { tier: 5, name: "大物の海", desc: "大物が集まる海。合わせは一瞬、引きは重い",
    sky: ["#0d1b3e", "#1565c0"], water: "#0d47a1", deep: "#06265c",
    windowMul: 0.86, target: 760, weights: [30, 28, 22, 14, 6], scene: "sea" },
  { tier: 6, name: "深い海", desc: "星明かりの届かない深い海。伝説の魚が眠る",
    sky: ["#050510", "#1a1040"], water: "#311b92", deep: "#0a0620",
    windowMul: 0.78, target: 800, weights: [26, 28, 24, 14, 8], scene: "abyss" },
];
export const fishOfTier = (tier: number): FishDef[] =>
  FISH_DEFS.filter((f) => f.tier === tier);

// Rematch learning per spot win: the strike window
// narrows and the pull grows, both bounded.
export const fishWindowMul = (rematchLv: number): number =>
  Math.max(0.5, Math.pow(0.92, Math.max(0, rematchLv)));
export const fishPullMul = (rematchLv: number): number =>
  Math.min(2.2, 1 + 0.16 * Math.max(0, rematchLv));
// The spot target itself also rises with rematch
// learning: the fish that remain are warier, so the
// same raw score stops winning the spot (cg-fish-
// convert-1221; before this a maxed angler won the
// first four spots about 99% even at rematch 段階3).
export const fishSpotTarget = (
  spot: FishSpotDef, rematchLv: number,
): number => spot.target +
  Math.min(320, 40 * Math.max(0, rematchLv));

export interface FishUpgradeDef {
  id: string;
  name: string;
  mark: string;
  color: string;
  baseCost: number;
}
export const FISH_UPGRADES: FishUpgradeDef[] = [
  { id: "hook", name: "合わせの強化", mark: "合", color: "#c62828", baseCost: 9 },
  { id: "line", name: "糸の強化", mark: "糸", color: "#00838f", baseCost: 10 },
  { id: "reel", name: "リールの強化", mark: "巻", color: "#2e7d32", baseCost: 9 },
  { id: "bait", name: "餌の強化", mark: "餌", color: "#ef6c00", baseCost: 10 },
  { id: "net", name: "網の強化", mark: "網", color: "#6a1b9a", baseCost: 9 },
  { id: "harvest", name: "収穫の袋", mark: "収", color: "#f9a825", baseCost: 12 },
];
export const fishUpgradeCost = (def: FishUpgradeDef, lv: number): number =>
  Math.round(def.baseCost * Math.pow(1.6, Math.max(0, lv)));
// the exact numbers the fight uses, per level (all tapered)
export const fishHookBonusSec = (lv: number): number =>
  0.22 * (1 - Math.pow(0.85, lv)); // strike window +, approaches +0.22s
export const fishLineMul = (lv: number): number =>
  1 - 0.18 * (1 - Math.pow(0.85, lv)); // tension gain, approaches -18%
export const fishBreakGraceSec = (lv: number): number =>
  0.45 + 0.3 * (1 - Math.pow(0.85, lv)); // full tension grace
export const fishReelMul = (lv: number): number =>
  1 + 0.2 * (1 - Math.pow(0.85, lv)); // reel speed, approaches +20%
export const fishBaitTilt = (lv: number): number =>
  0.22 * (1 - Math.pow(0.85, lv)); // rarity tilt, approaches 0.22
export const fishSlipSec = (lv: number): number =>
  1.1 + 0.9 * (1 - Math.pow(0.85, lv)); // slack before hook slips
export const fishSweetWiden = (lv: number): number =>
  8 * (1 - Math.pow(0.85, lv)); // sweet tension zone widening
export const fishHarvestMul = (lv: number): number => 1 + lv * 0.1;

// Quit-confirmation pause clock (cg-remake13): while the
// 「本当にやめる？」 confirmation is open the session clock
// must not run — before this, deciding whether to quit
// burned the 150s fishing limit and the fee with it.
// advance() returns the frame dt and the game-time `now`
// (wall seconds minus every paused span), so bite times
// scheduled in game time stay put across the pause.
export interface PauseClock {
  advance: (nowMs: number, paused: boolean) =>
    { dt: number; now: number };
  // game-time now without advancing (button presses)
  peek: (nowMs: number) => number;
}
export function createPauseClock(): PauseClock {
  let lastMs = -1;
  let pausedSec = 0;
  return {
    advance(nowMs: number, paused: boolean) {
      if (lastMs < 0) lastMs = nowMs;
      const raw = Math.max(0, (nowMs - lastMs) / 1000);
      lastMs = nowMs;
      if (paused) pausedSec += raw;
      return {
        dt: paused ? 0 : Math.min(0.05, raw),
        now: nowMs / 1000 - pausedSec,
      };
    },
    peek(nowMs: number) {
      return nowMs / 1000 - pausedSec;
    },
  };
}
export function fishUpgradeText(id: string, lv: number): string {
  switch (id) {
    case "hook": return `合わせの猶予 +${fishHookBonusSec(lv).toFixed(2)}秒`;
    case "line": return `糸の張りの増え方 -${Math.round((1 - fishLineMul(lv)) * 100)}%・切れるまでの猶予${fishBreakGraceSec(lv).toFixed(2)}秒`;
    case "reel": return `巻き取り速度 +${Math.round((fishReelMul(lv) - 1) * 100)}%`;
    case "bait": return `珍しい魚が寄る +${Math.round(fishBaitTilt(lv) * 100)}%`;
    case "net": return `緩めてよい時間${fishSlipSec(lv).toFixed(2)}秒・張りの適正幅 ±${Math.round(fishSweetWiden(lv))}`;
    case "harvest": return `持ち帰る潮の星屑 +${lv * 10}%`;
    default: return "";
  }
}

// Gear help is capped at power 5 (the 星神 rod): the huge
// shelves past it still pay their reward bonus, but the
// fight itself never becomes certain.
export const fishEffPower = (power: number): number =>
  Math.max(0, Math.min(5, power));
export interface FishParams {
  windowSec: number;
  reelSpeed: number;
  tensionMul: number;
  breakGrace: number;
  slipSec: number;
  sweetLo: number;
  sweetHi: number;
  tilt: number;
}
export function fishParams(
  power: number, up: Record<string, number>,
  spot: FishSpotDef, rematchLv: number,
): FishParams {
  const p = fishEffPower(power);
  return {
    windowSec: (0.6 + p * 0.05 + fishHookBonusSec(up.hook ?? 0)) *
      spot.windowMul * fishWindowMul(rematchLv),
    reelSpeed: 16.5 * (1 + p * 0.02) * fishReelMul(up.reel ?? 0),
    tensionMul: (1 - p * 0.02) * fishLineMul(up.line ?? 0) *
      fishPullMul(rematchLv),
    breakGrace: fishBreakGraceSec(up.line ?? 0),
    slipSec: fishSlipSec(up.net ?? 0),
    sweetLo: 32 - fishSweetWiden(up.net ?? 0),
    sweetHi: 82 + fishSweetWiden(up.net ?? 0),
    tilt: p * 0.04 + fishBaitTilt(up.bait ?? 0),
  };
}
// Which fish bites: spot weights tilted toward rarer
// species by rod and bait. Pure, so the win-rate sim and
// the screen draw from the same table.
export function fishPick(
  spot: FishSpotDef, tilt: number, rand: () => number,
): FishDef {
  const list = fishOfTier(spot.tier);
  const weights = list.map((f, i) =>
    (spot.weights[i] ?? 0) * (1 + tilt * f.rarity));
  const total = weights.reduce((a, b) => a + b, 0);
  let roll = rand() * total;
  for (let i = 0; i < list.length; i++) {
    roll -= weights[i] as number;
    if (roll <= 0) return list[i] as FishDef;
  }
  return list[list.length - 1] as FishDef;
}

// The fight's rhythm: how hard the fish pulls right now,
// and whether a surge/jump is being telegraphed or is
// active. Deterministic in fight time + a per-fish seed,
// so the screen and the sim fight the same fish.
export function fishPatternAt(
  fish: FishDef, t: number, seed: number,
): { mul: number; warn: "" | "surge" | "jump"; active: boolean } {
  const x = t + seed;
  switch (fish.pattern) {
    case "steady":
      return { mul: 0.88 + 0.26 * Math.sin(x * 2.4), warn: "", active: false };
    case "runner":
      return { mul: 1.0 + 0.45 * Math.sin(x * 4.6), warn: "", active: false };
    case "diver":
      return { mul: 0.95 + 0.5 * Math.sin(x * 1.15), warn: "", active: false };
    case "stubborn":
      return { mul: 0.95 + 0.2 * Math.sin(x * 1.6), warn: "", active: false };
    case "surge": {
      const c = x % 3.1;
      if (c < 1.7) return { mul: 0.72, warn: "", active: false };
      if (c < 2.2) return { mul: 0.95, warn: "surge", active: false };
      return { mul: 2.0, warn: "surge", active: true };
    }
    case "jumper": {
      const c = x % 2.9;
      if (c < 1.9) return { mul: 0.85, warn: "", active: false };
      if (c < 2.35) return { mul: 0.9, warn: "jump", active: false };
      return { mul: 2.45, warn: "jump", active: true };
    }
  }
}
export interface FishFight {
  progress: number; // 0..100, landed at 100
  tension: number; // 0..100, snaps at 100
  overT: number;
  slackT: number;
  reelT: number;
  goodT: number; // time inside the sweet zone
  seed: number;
}
export const fishFightStart = (seed: number): FishFight => ({
  progress: 0, tension: 35, overT: 0, slackT: 0, reelT: 0, goodT: 0, seed,
});
export type FishFightEvent = "" | "caught" | "snap" | "slip" | "timeout";
// One step of the reel fight, shared by screen and sim.
// Holding gains line and tension; releasing sheds tension
// but the fish takes line back (runners fastest) and a
// slack line lets the hook slip.
export function fishFightStep(
  s: FishFight, fish: FishDef, par: FishParams,
  holding: boolean, dt: number,
): FishFightEvent {
  s.reelT += dt;
  const pat = fishPatternAt(fish, s.reelT, s.seed);
  const sweet = s.tension >= par.sweetLo && s.tension <= par.sweetHi;
  if (sweet) s.goodT += dt;
  if (holding) {
    const zoneMul = s.tension > 88 ? 0.3 : sweet ? 1.15 : 0.82;
    s.progress += (par.reelSpeed / fish.stamina) * zoneMul * dt;
    s.tension += (15 + 34 * fish.pull * pat.mul) * par.tensionMul * dt;
  } else {
    s.tension -= 55 * dt;
    if (fish.pattern === "diver" && pat.mul > 1.35) s.tension += 12 * dt;
    const drain = fish.pattern === "runner" ? 5.5
      : fish.pattern === "diver" ? 3.6 : 2.6;
    s.progress = Math.max(0, s.progress - drain * dt);
  }
  s.tension = Math.max(0, Math.min(100, s.tension));
  if (s.tension >= 100) {
    s.overT += dt;
    if (s.overT > par.breakGrace) return "snap";
  } else s.overT = Math.max(0, s.overT - dt * 2);
  if (s.tension < 12) {
    s.slackT += dt;
    if (s.slackT > par.slipSec) return "slip";
  } else s.slackT = Math.max(0, s.slackT - dt * 1.5);
  if (s.progress >= 100) return "caught";
  if (s.reelT > 20) return "timeout";
  return "";
}
// Integer points for one landed fish: species value plus
// a fast strike and clean tension control, each capped.
export const fishCatchPts = (
  fish: FishDef, reaction: number, windowSec: number,
  goodT: number, reelT: number,
): number => fish.pts +
  Math.round(20 * Math.max(0, 1 - reaction / Math.max(0.05, windowSec))) +
  Math.round(20 * Math.min(1, goodT / Math.max(1, reelT)));
// 潮の星屑 carried home: winning the spot pays by tier
// plus the rare fish landed; a losing round pays a little
// for the fish actually landed; landing nothing (idle or
// random pressing) pays exactly zero.
export const fishShardGain = (
  tier: number, win: boolean, caught: number, rareCaught: number,
): number => caught <= 0 ? 0
  : win ? 5 + 3 * tier + rareCaught * 2
  : caught + Math.floor(rareCaught / 2);
// Score conversion (cg-fish-convert-1221): the spot win
// still reads the raw catch score against the spot
// target, but the plaza score is converted — permanent
// upgrades and rod power widen the strike window, steady
// the line, quicken the reel and tilt rarer fish in, so
// a maxed angler's raw score settles far above the
// equal-skill principle against the 900-point rival
// (measured up to about 1.73x before this slice). The
// divisor is exactly 1 with no upgrades and no gear;
// the base rate 0.72 keeps a beginner's first spot
// reachable while every measured maxed condition settles
// at or below the equal-skill line (DATA-PLAN
// 2026-12-21). At the maximum (90 upgrade levels, gear
// power 11) the divisor is about 1.32. Upgrades still
// buy spot wins and 潮の星屑, not coin profit.
export const fishScoreMul = (tier: number): number =>
  0.72 * (1 + 0.02 * Math.max(0, tier - 1));
export const fishScoreDivisor = (
  upgradeLvTotal: number, gearPower: number,
): number =>
  1 + 0.22 * Math.pow(Math.min(90, Math.max(0, upgradeLvTotal)) / 90, 1.3) +
  Math.max(0, gearPower) * 0.009;
export const fishConvertScore = (
  rawScore: number, tier: number,
  upgradeLvTotal: number, gearPower: number,
): number => Math.max(0, Math.round(
  rawScore * fishScoreMul(tier) /
  fishScoreDivisor(upgradeLvTotal, gearPower)));
// 連釣挑戦: one fee, from the chosen spot up to the
// sixth in a row, with a continue / cash-out choice
// after every spot win. The score is the mean of the won
// spots plus a capped streak bonus; a lost spot mixes
// in at half weight, so pushing on can lower the
// settlement. Shards pay per spot plus a streak bonus,
// and every beaten spot learns one rematch stage.
export const fishStreakScore = (
  wonScores: number[], lostScore: number | null,
): number => {
  const wins = wonScores.length;
  const bonus = Math.min(36, 12 * Math.max(0, wins - 1));
  const sum = wonScores.reduce((a, b) => a + b, 0);
  if (lostScore === null)
    return Math.round(sum / Math.max(1, wins) + bonus);
  return Math.round((sum + 0.5 * lostScore) / (wins + 0.5) + bonus);
};
export const fishStreakShardBonus = (wins: number): number =>
  Math.max(0, wins) * Math.max(0, wins - 1);
// 真剣釣り: only spots already won, and the fish come
// with one extra rematch stage learned; shards pay 1.5x
// and the score is normalised down so the harder spot
// is for shards and the record, not coin profit.
export const FISH_SHIN_SHARD_MUL = 1.5;
export const FISH_SHIN_SCORE_DIVISOR = 1.15;

export function gearEffectText(kind: PlayKind, power: number): string {
  const p = Math.max(0, power);
  switch (kind) {
    case "fishing": {
      const e = fishEffPower(p);
      return `合わせの猶予+${(e * 0.05).toFixed(2)}秒・巻き取り+${Math.round(e * 2)}%・糸の張り-${Math.round(e * 2)}%・珍しい魚+${Math.round(e * 4)}%（竿の効きは強さ5まで）`;
    }
    case "archery":
      return `当たり判定+${p * 6}・得点+${p * 9}%`;
    case "golf":
      return `カップ判定の大きさ${(13 + p * 2.2).toFixed(1)}・転がりの減速が安定`;
    case "bowling":
      return `ピンの連鎖範囲+${p * 10}・連鎖確率+${p * 10}%`;
    case "crane":
      return `掴める幅${40 + p * 11}・落とす確率-${p * 16}%`;
    case "stack":
      return `最初の幅${230 + p * 26}・ぴったり判定+${p * 5}・動きが遅い`;
    case "maze":
      return `制限時間${40 + p * 6}秒・玉の速さ+${p * 11}%・星の判定+${p * 6}`;
    case "speed":
      return `機械が出す間隔${(1.45 / (1 + p * 0.4)).toFixed(2)}秒${p >= 2 ? "・出せるカードが光る" : ""}`;
    case "memory":
      return `機械の記憶率${Math.round(Math.max(0.05, 0.72 / (1 + p * 0.6)) * 100)}%${p >= 3 ? "・カードが長く見える" : ""}${p >= 4 ? "・ペアが光る" : ""}`;
    case "daifugo":
      return `強い手札になるまで最大${p * 4}回引き直し`;
    case "blackjack":
      return `勝ち点+${p * 7}%${p >= 1 ? "・バースト確率表示" : ""}${p >= 2 ? "・おすすめ行動表示" : ""}`;
    case "reversi":
      return p >= 2
        ? `機械が適当に打つ確率${Math.round(Math.min(0.4, p * 0.05) * 100)}%・一番返せる場所が光る`
        : "一番返せる場所が光る（強さ2から）";
    case "poker":
      return `勝つと+${p * 35}点${p >= 2 ? "・残すべきカードが光る" : ""}`;
    case "oldmaid":
      return `勝つと+${p * 45}点${p >= 3 ? "・ジョーカーが光る" : ""}`;
    case "highlow":
      return `正解ごとに+${p * 18}点${p >= 2 ? "・当たる確率表示" : ""}`;
    case "gomoku":
      return `機械のミス率${Math.round(Math.min(0.45, 0.08 + p * 0.06) * 100)}%・勝つと+${p * 60}点${p >= 2 ? "・良い手が光る" : ""}`;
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
      return `バーの長さ${Math.min(300, 104 + p * 18)}・ボールの速さ-${p * 5}%`;
    case "snake":
      return `星1個+${p * 8}点・金の星の確率${(16 + p * 2.5).toFixed(1)}%${p >= 3 ? "・星が2個出る" : ""}`;
    case "blocks":
      return `落下が遅い・列を消すごとに+${p * 20}点`;
    case "match3":
      return `制限時間${60 + p * 7}秒・消すごとに+${p * 9}点`;
    case "darts":
      return `照準の速さ-${p * 7}%・100点以上で+${p * 8}点`;
    case "pong":
      return `届く幅+${Math.round(p * 0.4)}・相手の足の速さ-${Math.round(p * 0.7)}%`;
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
      return `武器の威力+${p * 12}%・自分の体力+${p * 6}`;
    case "danmaku":
      return `武器の威力+${p * 12}%・ライフ${3 + Math.floor(p / 3)}`;
    case "sniper":
      return `得点+${(p * 0.8).toFixed(1)}%・弾は10発`;
    case "slash":
      return `斬撃の威力+${(p * 0.45).toFixed(2)}・相手の構えが${(p * 0.01).toFixed(2)}秒長く見える`;
    case "connect4":
      return `機械が迷う確率${Math.round(Math.min(0.6, p * 0.045) * 100)}%・勝つと+${p * 30}点${p >= 2 ? "・良い列が光る" : ""}`;
    case "airhockey":
      return `マレットの大きさ${30 + Math.min(11, p)}・相手の速さ-${Math.round(Math.min(0.18, p * 0.016) * 100)}%`;
    case "baseball":
      return `芯の猶予±${(0.09 + p * 0.012).toFixed(3)}秒・球が遅い${p >= 2 ? "・球種が見える" : ""}`;
    case "soccerpk":
      return `キーパーの届く範囲-${Math.min(40, p * 3)}・ゴールごとに+${p * 8}点`;
    case "boxing":
      return `予告時間が${(p * 0.03).toFixed(2)}秒長く・パンチの威力+${(p * 0.35).toFixed(1)}`;
    case "billiards":
      return `狙いの線+${p * 30}・ポケットの大きさ${22 + Math.min(14, p * 1.5)}`;
    case "ski":
      return `曲がる速さ+${p * 4}%・門の半分の幅+${Math.min(44, p * 4)}`;
    case "hitblow":
      return `機械が迷う確率+${Math.min(42, p * 6)}%${p >= 3 ? "・3回目でヒント" : ""}`;
    case "crash":
      return `墜落点+${(Math.min(10, p) * 0.15).toFixed(2)}%（少し有利になる）`;
    case "tightrope":
      return `揺れの増え方-${Math.min(4, p) * 6}%・星の得点は変わらない`;
  }
}

// ギャンブル限定アイテム: treasures that only drop from
// gambling rounds (never sold in the shop). 48 kinds in
// six rarities; each distinct kind owned adds +0.3% to
// every plaza prize, forever, through rebirth. Winning
// and high scores roll more drops at better odds.
export const GAMBLE_RARITIES = [
  "普通", "珍しい", "とても珍しい", "すごく珍しい",
  "伝説級", "最高級",
] as const;
const GAMBLE_ITEM_NAMES: string[][] = [
  ["銀のチップ", "銅のサイコロ", "幸運の羽根", "赤いルーレット玉",
   "小さな蹄鉄", "星柄のトランプ", "小さな金貨袋", "光るビンゴ玉"],
  ["金のサイコロ", "金のチップ", "幸運の四つ葉", "銀のダーツ",
   "銀の蹄鉄", "金のビンゴ玉", "虹色スクラッチ", "狐の金貨"],
  ["ダイヤのチップ", "ダイヤのサイコロ", "黄金の蹄鉄", "銀のルーレット盤",
   "金の金貨袋", "虹のトランプ", "ジャックポット玉", "金のパチンコ玉"],
  ["大きなチップ", "最高のサイコロ", "無量大数の小判", "大きなルーレット盤",
   "銀の大金貨袋", "金のスクラッチ", "黄金のパチンコ台の鍵", "ダイヤの蹄鉄"],
  ["無量大数チップ", "最高の王冠", "大きなジャックポット", "大きな金貨山",
   "宇宙の鍵", "金の大当たり札", "無量大数の蹄鉄", "最高のルーレット盤"],
  ["無量大数^4の王冠", "宇宙の証", "大当たりの置物",
   "一番大きなジャックポット玉", "最高の大金貨", "一番の幸運",
   "無量大数^4チップ", "一番のサイコロ"],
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

// One plaza round's settlement, as a pure function of the
// score and the bonuses in force (2026-12-25: lifted out
// of the plaza screen so the shipped arithmetic itself is
// what the reloop sim asserts; every constant is the one
// the screen already used). The bonus stack (rival win
// multiplier, streak, collection, gamble items, gear,
// featured day) caps at 1.18x — or the rival multiplier
// itself when that is larger — and a loss or draw never
// returns the fee or more, however much is stacked. The
// reward moves in log space, so a huge all-in fee settles
// at the same multiplier as a 100-coin one.
export interface PlaySettlement {
  outcome: "win" | "lose" | "draw";
  rewardMult: number;
  rewardLog: number; // -1 = nothing comes back
  streakAfter: number;
  streakBonus: number;
  collectionBonus: number;
  bonusRaw: number;
  bonusCap: number;
}
export function playSettlement(args: {
  score: number;
  rivalScore: number;
  rivalWinMul: number;
  feeLog: number;
  streakBefore: number;
  gearPower: number;
  collectionCount: number;
  gambleItemCount: number;
  featured: boolean;
}): PlaySettlement {
  const outcome = args.score > args.rivalScore ? "win"
    : args.score < args.rivalScore ? "lose" : "draw";
  const streakAfter = outcome === "win" ? args.streakBefore + 1 : 0;
  const streakBonus = outcome === "win"
    ? Math.min(0.16, Math.max(0, streakAfter - 1) * 0.04) : 0;
  const collectionBonus = playCollectionBonus(args.collectionCount) *
    gambleItemBonus(args.gambleItemCount);
  const winMul = outcome === "win" ? args.rivalWinMul
    : outcome === "draw" ? 1.05 : 1;
  const bonusRaw = winMul * (1 + streakBonus) * collectionBonus *
    playGearRewardBonus(args.gearPower) *
    (args.featured ? PLAY_FEATURED_BONUS : 1);
  const bonusCap = Math.max(1.18, winMul);
  const outcomeCap = outcome === "win" ? PLAY_MAX_MULT
    : outcome === "draw" ? 0.98 : 0.92;
  const rewardMult = Math.min(outcomeCap,
    playMatchRewardMult(args.score, args.rivalScore) *
    Math.min(bonusCap, bonusRaw));
  return {
    outcome, rewardMult,
    rewardLog: rewardMult > 0
      ? args.feeLog + Math.log10(rewardMult) : -1,
    streakAfter, streakBonus, collectionBonus, bonusRaw, bonusCap,
  };
}

// もう1回が押せるか: 所持コイン（log10）が参加費
// （log10）に届くときだけ押せる。届かない・数値でない
// ときは押せず、精算画面は理由を文で出す（理由のない
// 薄いボタンは意味のないボタンに見える）。
export const playAgainBlocked = (
  purseLog: number, feeLog: number,
): boolean => !(purseLog >= feeLog);

// One live plaza session at a time, settled exactly once.
// The screen's finish path had no such gate: a game that
// reported its end twice before the next render would
// have been paid twice, and a double-tapped start would
// have charged the fee twice. begin/settle/cancel answer
// whether the caller may proceed; identity is the session
// object itself, so a stale finish from a previous round
// can never settle the current one.
export class PlaySessionGate {
  private active: object | null = null;
  canBegin(): boolean { return this.active === null; }
  begin(session: object): boolean {
    if (this.active !== null) return false;
    this.active = session;
    return true;
  }
  settle(session: object | null): boolean {
    if (session === null || this.active !== session) return false;
    this.active = null;
    return true;
  }
  cancel(session: object | null): boolean {
    if (session === null || this.active !== session) return false;
    this.active = null;
    return true;
  }
}
// 星屑クラッシュの墜落点。10%は打ち上げ直後に墜落し、
// 残りは1.06/(1-v) で引く: P(墜落点>m)=0.9 (m<1.06)、
// 0.954/m (m>=1.06)。降りる倍率によらず還元率は
// 94.5%（1.05倍降り）〜95.4%（1.1倍以上）で、
// 92〜97%帯に収まる（2026-12-22是正。旧定数1.2は
// 1.2倍以上で降りると還元率108%になり、賭け続けるほど
// 持ち点が増える形だった）。道具の力は墜落点を少し
// 先へずらすぶんだけ還元率を押し上げる。ずらし幅は
// 1段あたり0.15%まで: 旧0.8%では最強道具（10段）で
// 還元率が約103%になり、賭け続けるほど増える形だった
// （2026-12-22是正。最強でも約96.8%で100%を超えない）。
export function crashPointFor(u: number, power: number): number {
  // No 1.00x instant crash (user 2026-12-23): the rocket
  // always climbs past 1.02x before it can fall, and
  // P(crash > m) = 0.95 / m for every cash-out m >= 1.02,
  // so the return sits at 95% at any cash-out point (the
  // power nudge lifts it to at most ~96.4%). Cashing out
  // below 1.02x is refused in the UI, so there is no
  // guaranteed-win instant exit either.
  const raw = 0.95 / Math.max(0.001, 1 - u);
  return Math.min(100, Math.max(1.02,
    raw * (1 + Math.min(10, Math.max(0, power)) * 0.0015)));
}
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
