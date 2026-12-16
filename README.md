# CharaScene Studio

キャラクター画像をもとに、写実的な画像や2.5Dイラストを生成するブラウザアプリです。背景・ポーズ・衣装の指定、画像解析、AI編集、マスク生成に対応します。

Yonkoma Makerと同じく、利用者自身のGemini APIキーで動く静的配布版です。アプリ独自のサーバー、Googleログイン、Firebaseの設定は不要です。

## 起動方法を選ぶ

| 目的 | 方法 |
| --- | --- |
| ビルド済みのファイルを使う | [ZIP配布版](#zip配布版) |
| 自分のPCでコンテナを起動する | [Docker Compose](#docker-compose) |
| HTTPSのURLで共有する | [Google Cloud Run](#google-cloud-run) |
| コードを変更して動かす | [開発・検証・配布ビルド](#開発検証配布ビルド) |

どの方法でも、利用者がブラウザで自分のGemini APIキーを入力します。配信元のURL（ホスト名やポートなど）が変わると、以前の履歴は引き継がれません。

## ZIP配布版

1. [Releases](https://github.com/locks-ltd/charascene-studio/releases) の **Assets** から `charascene-studio-web.zip` をダウンロードして展開します。初回リリース前は[リポジトリ同梱版](downloads/charascene-studio-web.zip?raw=true)を使えます。GitHubが自動生成する「Source code (zip)」にはビルドが必要です。
2. Python 3がある場合、展開したフォルダで次のコマンドを実行します。

   ```sh
   python3 -m http.server 8000 --bind 127.0.0.1
   ```

3. <http://127.0.0.1:8000/> を開き、自分のGemini APIキーを入力します。[APIキーの取得](https://aistudio.google.com/apikey)
4. 画像をアップロードし、設定を選んで生成します。

`index.html` のダブルクリックではなく、HTTPサーバー経由で利用してください。生成にはGoogleのAPIに接続できるインターネット環境と、対象モデルを利用できるGoogleプロジェクトが必要です。

## Docker Compose

Docker Compose v2が使える環境で実行します。ホストへのNode.jsのインストールは不要です。

```sh
git clone https://github.com/locks-ltd/charascene-studio.git
cd charascene-studio
docker compose up -d --build
```

<http://127.0.0.1:8080/> を開きます。接続はこのPC内に限定しています。ポートが使用中の場合は `HOST_PORT=8088 docker compose up -d --build` で変更できます。停止とコンテナの削除には `docker compose down` を使います。

## Google Cloud Run

Docker Composeと同じDockerfileを使い、非特権ユーザーのNginxが `dist/` だけを配信します。待受ポートはCloud Runが渡す `PORT` に従います。

課金が有効なGoogle Cloudプロジェクトとデプロイ権限が必要です。Cloud Run、Cloud Build、Artifact Registryの利用料が発生する場合があります。以下のボタンからリポジトリの既定ブランチをデプロイできます。公開範囲と対象プロジェクトを確認して進めてください。

[![Run on Google Cloud](https://deploy.cloud.run/button.svg)](https://deploy.cloud.run/?git_repo=https://github.com/locks-ltd/charascene-studio.git)

Google Cloud CLIを使う場合は、ログインして対象プロジェクトを選び、リポジトリ直下で実行します。以下は東京リージョンに**誰でもアクセスできるサービス**を作成する例です。アクセスを制限する場合は `--no-allow-unauthenticated` を指定し、閲覧者の権限を設定してください。

```sh
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com
gcloud run deploy charascene-studio \
  --source . --region asia-northeast1 --allow-unauthenticated
```

出力されたサービスURLを開きます。詳細は[ソースからのデプロイと必要な権限](https://cloud.google.com/run/docs/deploying-source-code)を参照してください。ビルド入力を増やす際は `.gcloudignore` と `.dockerignore` の両方を更新してください。

## 静的サイトとして一般公開する

ZIPを展開した内容、または `npm run build` で生成した `dist/` の内容だけを、HTTPS対応の静的ホストに配置します。相対アセットパスを使用しており、ドメイン直下・サブディレクトリの両方に対応します。ホスト側の閲覧制限を外すと、訪問者が自分のAPIキーで利用できます。

公開サーバーに運営者のAPIキーを設定する必要はありません。ビルド時の `GEMINI_API_KEY` や `API_KEY` は使用しません。

`downloads/charascene-studio-web.zip` は配布用ファイルだけを含みます。リポジトリ全体やソースZIPを配信ディレクトリに置かないでください。公開前の確認事項は [SECURITY.md](SECURITY.md) を参照してください。

## APIキー・料金・データ

- アプリ本体は無料ですが、利用モデルやGoogleプロジェクトの設定に応じて、キー所有者にAPI利用料金が発生します。[API料金](https://ai.google.dev/gemini-api/docs/pricing)
- キーはページのメモリにだけ保持し、localStorage・sessionStorage・IndexedDBには保存しません。再読み込み、タブ終了、または「キーを消去・変更」で消去します。
- 生成・解析・AI編集・AIマスク生成時に、入力画像や指示をブラウザからGoogleのAPIへ直接送信します。キーは認証ヘッダーに使用します。
- 生成画像と設定は、このブラウザのIndexedDBに保存します。生成設定はlocalStorageにも保存します。元の参考画像は履歴に保存しません。Firebaseへの送信やアクセス解析は行いません。
- 履歴は同じ端末・ブラウザ・オリジンでのみ利用できます。共有端末では利用後に削除してください。ブラウザのデータ削除や容量制限に備え、必要な画像はダウンロードしてください。
- 旧Firebaseのクラウド履歴は自動移行しません。旧版で必要な画像をダウンロードしてください。

## 開発・検証・配布ビルド

Node.js 22.12以降とnpmが必要です。

```sh
npm ci
npm run dev
```

<http://localhost:3000/> を開きます。

```sh
npm run lint
npm run build
npx playwright install chromium
npm test
npm run package
```

`npm run package` は `dist/` を再生成し、`downloads/charascene-studio-web.zip` を作成します。`npm run preview` でビルド結果を確認できます。

ブラウザテストはGoogle APIをモックし、キーの保持・消去、画像生成・解析・AI編集・マスクへのキー引き渡し、履歴の保存・削除、サブディレクトリ配置を確認します。実APIのモデル利用可否や課金は検証しません。既存Chromiumを使う場合は `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/path/to/chromium npm test` を指定できます。

## GitHub ReleasesへのZIP公開（メンテナー向け）

[GitHub Actions](.github/workflows/release.yml) がPRで型チェック、ビルド、ブラウザテスト、ZIPの内容確認、Gitleaks検査、コンテナの起動確認を行います。PRやmainへのマージだけでは公開されません。

リリース時は、検証済みのmainのコミットに未使用の `v数字.数字.数字` 形式のタグを付けてpushします。以下は `v1.0.0` の例です。

```sh
git fetch origin main
git tag v1.0.0 origin/main
git push origin refs/tags/v1.0.0
```

新規タグでの検証がすべて成功すると、そのタグのソースから生成した `charascene-studio-web.zip` を添付してReleaseを公開します。リポジトリ同梱版は更新しません。公開ジョブだけが `contents: write` を使用します。初回公開後は[最新版の固定ダウンロードURL](https://github.com/locks-ltd/charascene-studio/releases/latest/download/charascene-studio-web.zip)を利用できます。

## ソース自体の公開と機密情報の検査

[機密情報の管理と残る対応](SECURITY.md)を参照してください。現在のソースと配布ZIPは `npm run scan:secrets` で検査できます。開発には [CharaScene Studio](https://github.com/locks-ltd/charascene-studio) を新しくcloneしてください。
