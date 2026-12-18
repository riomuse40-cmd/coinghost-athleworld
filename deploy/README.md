# コインゴースト アスレワールド 公開サーバー版（無料）

LINEでURLを送るだけで、開いた人がそのままオンライン決闘・チャット・
ランキング・取引所・レートまで全部使える形にするための置き場所と手順。

ゲーム本体（`client/` と `server/src/actions.ts`）はMuse版とまったく同じ
コードが動く。`deploy/` は、それを外の無料ホスティングで動かすための
受け皿（サーバー、ビルド、設定ファイル）だけ。

## まず結論：2つの道

|  | A. Render + Turso（おすすめ） | B. Oracle Cloud Always Free VM |
|---|---|---|
| 費用 | 無料。カード登録なしで始められる | 無料。ただし登録にクレジット／デビットカード必須（本人確認用） |
| 寝るか | 誰も遊んでいないと15分で寝る。次に開いた人が起きるまで約1分待つ | 寝ない。常時即起動 |
| データ | Turso（無料DB）に残る。サーバーが寝ても消えない | VMのディスクに残る |
| 速さ | サーバーはシンガポール、DBは東京に置ける。決闘の判定は少し遠い | 東京リージョンなら一番近い |
| 手間 | GitHubに置いて2か所に登録するだけ | VM作成・ポート開放・Docker・HTTPS・バックアップまで自分で面倒を見る |
| 向き | 友だちに配って遊ぶ | 常時快適にしたい、運用も楽しめる人 |

どちらも「無料枠を超えたら自動で課金」にはならないようにできる
（下の「お金がかからないための注意」を守ること）。

Koyebは2026年に新規登録が有料プラン＋カード必須になったので候補から外した。

## すでに用意してあるもの（やらなくていいこと）

- `deploy/server.ts` — ゲームページ配信＋全アクション（セーブ、オンライン
  決闘の審判、チャット、ランキング、取引所、レート）を処理するサーバー。
  DBはTurso（環境変数があれば）かローカルSQLiteファイル。
  起動時に `drizzle/` のマイグレーションを自動で適用する。
- `deploy/build.ts` — 公開版クライアントとサーバーのビルド。
- `deploy/Dockerfile` / リポジトリ直下の `render.yaml` — Render用（Blueprint）。
- `deploy/docker-compose.yml` / `deploy/Caddyfile` — VM用（HTTPS自動）。
- セーブはプレイヤーごとに分かれる（公開版で全員が同じセーブを
  上書きし合わない）。Muse版のセーブは今まで通り自分のものだけ。
- 開発者チートは公開版でも有効（設定の開発コードで解錠でき、印も取れる）。
- 無料サーバーの起床待ち（約1分）のあいだ、タイトルに
  「サーバーを起こしているよ…」と出て、共有版に落ちない。
- `deploy/smoke-test.ts` — 公開サーバーの動作確認スクリプト。

## あなたがやること（Aルート）

アカウント登録とトークンの貼り付けは、あなたの名義のものなので
ここだけは自分でやる必要がある。所要15分くらい。

### 1. コードをGitHubに置く（済み）

ゲーム一式はGitHubリポジトリ `riomuse40-cmd/coinghost-athleworld`
（private）に入れてある。`app.db`（Muse版のセーブ入りDB）や
`deploy/.env` は入れていない。今後も入れないこと。
アイコン画像だけはテキスト形式（`deploy/icon.webp.b64`）で入れてあり、
ビルド時に元の画像に戻る。

### 2. Tursoで無料DBを作る

1. https://turso.tech にGitHubアカウントで登録（カード不要）。
2. データベースを1つ作る。場所は東京（nrt）が選べれば東京。
3. そのDBの **URL**（`libsql://...turso.io`）と **auth token** を控える。
   トークンはパスワードと同じ。GitHubやLINEに貼らない。

無料枠は 5GB / 月5億行読み / 月1000万行書き 程度（2026-12-16確認）。
このゲームはオンライン中に位置を送り続けるので書き込みはそれなりに
使うが、数人で遊ぶ分には十分収まる。枠を超えると課金ではなく
その月はDBが止まる（＝ゲームが遊べなくなる）形なので、料金の心配より
「大人数で常時遊ぶと止まる」点だけ覚えておく。

### 3. Renderに置く

1. https://render.com にGitHubアカウントで登録（カード不要）。
2. **New → Blueprint** → リポジトリ `coinghost-athleworld` を選ぶ。
   リポジトリ直下の `render.yaml` が読まれて、無料プラン
   （Free）・Singapore・Docker の設定が自動で入る。
3. 途中で聞かれる2つに、手順2で控えた値を貼る：
   - `TURSO_DATABASE_URL` = 手順2のURL
   - `TURSO_AUTH_TOKEN` = 手順2のトークン
   （`CG_TRUST_PROXY=1` は設定済み。）
4. **Apply**（作成）を押す。数分でビルドが終わり、
   `https://coinghost-athleworld.onrender.com` のようなURLができる
   （名前が取られていたら少し変わる）。
5. そのURLをLINEで送る。開いた人はそのまま全部遊べる。

Blueprintがうまくいかないときは **New → Web Service** で手動でもよい：
Runtime **Docker**、Dockerfile Path `./deploy/Dockerfile`、
Region **Singapore**、Instance Type **Free**、
Health Check Path `/healthz`、環境変数は上の2つ＋`CG_TRUST_PROXY=1`。

以後、GitHubにpushするたびに自動で更新される。DBの形が変わる
更新（マイグレーション追加）も起動時に自動で当たる。

### Aルートの注意（無料枠の制限）

- **15分誰も来ないと寝る。** 次の人は起きるまで約1分待つ
  （タイトルに案内が出る）。遊んでいる間は起きたまま。
  無料枠は月750時間で、寝ている間は消費しないので1台なら足りる。
- **通信量は月5GBまで**（Hobby枠）。ゲーム本体は圧縮して約240KB、
  2回目以降はブラウザのキャッシュが効くので、普通に配る分には
  まず当たらない。超えると、カード未登録なら止まる方向、
  カードを登録していると超過分が課金されうる。**カードは登録しない**
  のが一番安全。
- サーバー自体は 512MB RAM / 小さいCPU。数人の同時プレイ想定。
  決闘の審判はシンガポール経由なので、Muse版より少しだけ反応が遅い。
- Renderの無料Postgresは30日で消えるので使わない（だからDBはTurso）。

## Googleアカウント連携（任意）

公開版で「Googleでログイン」できるようにする設定。やらなくても
今まで通り遊べる（端末ごとの狐）。設定すると、設定画面から
Googleアカウントに狐を紐付けられて、別の端末・ブラウザでも
同じ狐（セーブ・名前・レート・財布・取引）で続きができる。
初めて紐付けるときは、その端末で育てた狐がそのままGoogle
アカウントの狐になる。引き継ぎコードも今まで通り使える。

あなたがやるのはGoogle Cloud Consoleでの発行と、Renderへの
貼り付けだけ（10分くらい）。クライアントシークレットは
パスワードと同じ扱い。チャットやGitHubに貼らないこと。

1. https://console.cloud.google.com/ を開き、プロジェクトを
   1つ作る（名前は coinghost など何でもよい）。
2. 「APIとサービス」→「OAuth同意画面」：User Type は
   **外部**、アプリ名「コインゴースト アスレワールド」、
   サポートメールは自分のアドレス。スコープは既定の
   openid / email / profile のままでよい。公開ステータスは
   「テスト」のままでも、テストユーザーに自分のGoogle
   アカウントを足せば使える（友達にも使わせるなら
   「本番環境に公開」する。審査不要の範囲のスコープだけ
   使っている）。
3. 「APIとサービス」→「認証情報」→「認証情報を作成」→
   「OAuthクライアントID」：アプリケーションの種類は
   **ウェブアプリケーション**。
   - 承認済みのリダイレクトURIに次を1つ追加する：
     `https://coinghost-athleworld.onrender.com/auth/google/callback`
     （公開URLが違う場合はそのドメインに読み替える）
   - 承認済みのJavaScript生成元は空でよい。
4. 発行された **クライアントID** と **クライアント
   シークレット** を、Renderのサービス →
   Environment に貼る：
   - `GOOGLE_CLIENT_ID` = クライアントID
   - `GOOGLE_CLIENT_SECRET` = クライアントシークレット
5. Renderが再起動したら、公開版の設定画面に
   「Googleでログイン」ボタンが出る。

仕組み：Googleの `sub`（アカウント固有ID）を狐のIDに紐付け、
ログインのたびに追加の認証情報を発行する。元の端末の秘密
トークンは上書きしないので、紐付けた端末もそのまま使える。
セーブは紐付け時に端末キーからアカウントキーへコピーされ、
以後はどの端末でも同じスロットが見える。ログアウトしても
その端末の狐は消えない（Googleとの接続だけ切れる）。

## Bルート：Oracle Cloud Always Free VM

寝ない・東京に置ける代わりに、登録と運用の手間がかかる。

1. Oracle Cloudに登録（**カード必須**。本人確認の仮押さえが入る。
   Always Freeの範囲内なら請求は来ないが、プリペイド／バーチャル
   カードは通らないことがある）。ホームリージョンは東京（ap-tokyo-1）
   を選ぶ。後から変えられない。
2. Always FreeのArm VM（VM.Standard.A1.Flex、合計2 OCPU / 12GBまでが
   現在の無料枠。2026年6月に半分になった）を作る。Ubuntu推奨。
   人気リージョンでは「容量がない」と言われて作れないことがある。
   その場合は時間を置いて再試行。
3. セキュリティリスト（またはNSG）で 80 / 443 を開ける。
   VM側のファイアウォール（iptables / ufw）も開ける。
4. VMにDockerを入れ、このリポジトリをcloneする。
5. `cp deploy/.env.example deploy/.env` して `DOMAIN` を決める。
   自分のドメインがなくても、`203-0-113-10.sslip.io` の形
   （VMの公開IPのドットをハイフンに）で無料のHTTPS証明書が取れる。
6. 起動：
   ```
   docker compose -f deploy/docker-compose.yml --env-file deploy/.env up -d --build
   ```
7. `https://（DOMAIN）` をLINEで送る。

注意：

- Always FreeのVMは、7日間ほぼ使われていないと回収されることがある。
  誰も遊ばない週が続くと消える可能性がある（DBも一緒に消えるので、
  `game-data` ボリュームのバックアップを時々取ること）。
- 無料枠の条件は予告なく変わることがある（実際に2026年に半分になった）。
- OSやDockerの更新は自分の仕事。

## 環境変数

| 変数 | 意味 |
|---|---|
| `PORT` | 待ち受けポート（Renderが自動で入れる。既定8080） |
| `TURSO_DATABASE_URL` / `TURSO_AUTH_TOKEN` | あればTursoを使う（Aルート必須） |
| `DATABASE_PATH` | ローカルSQLiteファイルの場所（Bルートはcomposeが設定済み） |
| `CG_TRUST_PROXY` | `1` で `X-Forwarded-For` を訪問者IPとして使う（Render/Caddy経由では必須） |
| `CG_CLAIM_LEGACY_SAVES` | 持ち込んだDBの旧セーブを自分の端末に引き継ぐ1回だけ `1`。終わったら消す。通常は不要 |

## データの扱い

- 公開版のDBは空から始まる。Muse版のセーブ・ランキング・レートは
  引き継がれない（別の世界）。あなたも公開版では新規の狐から。
- 公開版のセーブとアカウントは「その端末のそのブラウザ」に紐づく。
  同じ端末・同じブラウザで開き直せば続きから。ブラウザのデータを
  消したり、別の端末で開いたりすると新しい狐になる
  （セーブ自体はサーバーに残るが、鍵が端末側にあるため）。
  LINEの内蔵ブラウザと通常ブラウザは別扱いになる点に注意。
- 共有版（ファイルで開く版）は今まで通り、オンラインなしで遊べる。

## ローカルで試す

Dockerがあれば：

```
docker build -f deploy/Dockerfile -t coinghost .
docker run --rm -p 8080:8080 -v coinghost-data:/app/data coinghost
```

別のターミナルで動作確認（テスト用の狐がDBに入るので、本番DBには
向けないこと）：

```
bun deploy/smoke-test.ts http://localhost:8080
```

## 困ったとき

- **開いても共有版になる**：サーバーに届いていない。URLが
  `https://...onrender.com` の形か、Renderのログで起動エラー
  （たいていTursoのURL／トークンの貼り間違い）が出ていないか見る。
- **最初だけ1分くらい待つ**：Aルートの仕様（寝ていたサーバーの起床）。
- **更新したのに変わらない**：Renderのデプロイ完了を待つ。
  ブラウザ側は再読み込み。
- **急に遊べなくなった**：TursoかRenderの無料枠上限の可能性。
  両方のダッシュボードで使用量を見る。

## お金がかからないための注意

- RenderにもTursoにも**カードを登録しない**（Aルートは不要）。
  登録しなければ、枠を超えても請求のしようがない。
- プランを有料に上げない。RenderのInstance TypeはFreeのまま。
- Oracle（Bルート）はカード必須なので、Always Freeの範囲
  （A1合計2 OCPU / 12GB、ブロックストレージ200GBまで）を
  超える形で作らない。試用クレジット（$300/30日）で大きく作ると、
  終わったときに止まるか課金対象になる。

## 確認した情報源（2026-12-16）

無料枠の条件は変わるので、登録時に公式ページでも確認すること。

- Render無料枠（15分で寝る・起床約1分・月750時間・ディスクは消える・
  無料Postgresは30日で期限切れ・帯域5GB）:
  https://socketjournal.com/render-free-tier-deploy/
  https://stacksfree.com/blog/railway-vs-render-vs-flyio-free-tier-2026/
- Renderはカード不要でDockerデプロイ可:
  https://render.com/articles/platforms-with-a-real-free-tier-for-developers-in-2026
- Turso無料枠（5GB・月5億行読み・月1000万行書き・カード不要・
  超過時はブロック）:
  https://whichdevtool.com/tools/turso/
- Oracle Always Free（A1は2 OCPU / 12GBに半減・カード必須・
  ホームリージョンのみ・容量不足と回収の注意）:
  https://startupcredits.fyi/blog/oracle-cloud-free-tier/
  https://fastero.com/blog/oracle-cloud-free-tier
- Koyebはカード＋有料化で候補外:
  https://freetier.wiki/services/koyeb/
