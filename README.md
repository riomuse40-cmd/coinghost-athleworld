# コインゴースト アスレワールド

塔を登ってコインを稼ぐアスレ×放置ゲーム。工房のブロックを頭突きして
強化し、影狐に周回させ、技を覚えて上の階へ。オンライン決闘・チャット・
ランキング・取引所・レートマッチあり。

## 遊び方（3つの版）

- **Muse版**：いつもの版。セーブはサーバーに残り、オンライン全部入り。
- **公開サーバー版**：無料ホスティングに置いてURLをLINEで送れば、
  開いた人がそのままオンライン決闘・チャット・ランキング・取引所・
  レートまで全部使える。置き方と手順は
  [deploy/README.md](deploy/README.md)（おすすめはRender無料＋Turso無料、
  カード不要。15分で寝て、起きるまで約1分）。
- **共有版**：単体ファイルで開く版。塔・工房・転生・ショップ・
  試し跳びの庭・CPU決闘は全部遊べるが、オンラインはない。
  セーブはその端末のブラウザの中だけ。

## 公開サーバー版の構成

- `deploy/server.ts` — ゲームページ配信＋全アクション処理（Bun）。
  ゲーム本体のコード（`client/`、`server/src/actions.ts`）はMuse版と
  共通で、SDK importだけ `deploy/sdk-*.ts` のシムに差し替えて動かす。
- `deploy/Dockerfile` / ルートの `render.yaml` — Render用（Blueprint）。
- `deploy/docker-compose.yml` / `deploy/Caddyfile` — VM（Oracle Always
  Free等）用。HTTPSはCaddyが自動取得。
- DBはTurso/libSQL（`TURSO_DATABASE_URL` / `TURSO_AUTH_TOKEN`）か
  ローカルSQLite（`DATABASE_PATH`）。マイグレーションは起動時に自動適用。
- セーブはプレイヤーごとに分離。開発者チートは公開版では無効。
- 動作確認：`bun deploy/smoke-test.ts http://localhost:8080`
  （テスト用の狐がDBに入るので本番DBには向けない）。
