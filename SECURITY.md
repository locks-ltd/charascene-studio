# CharaScene Studio のセキュリティ

`locks-ltd/charascene-studio` は公開用のソースと配布ZIPから新しい履歴を開始しました。旧リポジトリのブランチ、タグ、開発プロンプトや認証設定を持ち込まないでください。公開Issueにキーや個人情報を投稿しないでください。

## 旧環境で別途必要な対応

リポジトリを削除しても資格情報は失効しません。Firebase Console で旧 App Check デバッグトークンを失効させ、Google API キーの API・リファラー制限と Firestore / Storage Rules を確認し、不要なキーを無効化してください。GitHub のキャッシュや第三者のクローンには過去の情報が残る可能性があります。必要に応じて GitHub Support に削除を依頼してください。

コミット前に Git の author と committer の両方が本人の GitHub noreply であることを確認してください。メールアドレスは Gitleaks の検査とは別に、ソース、ZIP内部、コミットと注釈付きタグのメタデータ・本文を検査してください。

## 現在のソースとZIPの検査

Gitleaks 8.30.1以降をインストールした環境で実行します。

```sh
npm run scan:secrets
```

Git追跡ファイルと、ignore対象でない新規ファイルを一時ディレクトリへコピーして検査します。配布ZIPの内部も検査します。標準ルールに加え、App Checkデバッグトークンと開発プロンプト履歴の再追加を検出します。

## Git履歴の検査

```sh
gitleaks git --redact --config .gitleaks.toml --log-opts="--all" .
```

新しくcloneしたリポジトリでも検査してください。通常のcloneにGitHub内部のPR参照・キャッシュは含まれません。検出をallowlistで隠して公開判定を通さないでください。自動検査で未検出でも、すべての機密情報がないことを保証するものではありません。

`.gitignore` は再追加の防止であり、履歴削除の手段ではありません。配信ディレクトリには `dist/` または公開用ZIPの展開内容だけを配置してください。
