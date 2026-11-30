# 配信・運用手順

## 静的ゲーム

`public/` の全内容を静的ホスティングへ配置する。ビルドは不要で、公開ルートに `index.html` が存在する構成にする。MIT全文とCC BY-SAの帰属表示を含む `LICENSE.txt` も配信対象とし、第三者がファイルを再配布する際に利用条件を確認できるようにする。Workerのソースやリポジトリ全体を静的配信しない。

HTTPSと次の拡張子なしURLの解決を提供する。

| URL | 実体 |
| --- | --- |
| / | index.html |
| /rules | rules.html |
| /rules/complete | rules/complete.html |
| /privacy | privacy.html |

Service Workerは上記URLを含むファイルを事前キャッシュするため、単純なHTTPサーバーだけでは完全なPWA検証にならない。更新時は使用済みと重複しないキャッシュ識別子を設定する。アプリのバージョン `v0.6.1` に対応するキャッシュ識別子は `bao-la-kiswahili-v61` である。

リリース時はアプリのバージョン表記、キャッシュ識別子、README、回帰試験を同期する。検証済みのコミットから `public/` を配信し、本番動作確認後に同じコミットを対象としてリリースタグを作成する。

公式サイト向けの正規URL（canonical URL）、サイトマップ、棋譜収集先は現行運用を維持する。別のサイトへ配備する場合はURL・プライバシー表示・受信先・Turnstile hostname・Origin設定をそのサイトに合わせて確認する。

## 任意棋譜提供Worker

[受信Workerの説明](../cloudflare/game-record-ingest/README.md)を参照する。相対importのため、`cloudflare/game-record-ingest/` と `public/` の位置関係を保持する。受信側は旧v1・新v2を別ルール版として検証する。

Worker名、カスタムドメイン、非公開R2バケット、Turnstile、許可Origin、Fetch Metadata制限、日次受理上限、90日間の保存・自動削除設定を確認する。認証情報はCloudflareのsecretとして管理し、Gitや配布ファイルに含めない。

配備先を確認した上で、必要な場合にのみ次を実行する。

```sh
cd cloudflare/game-record-ingest
npx wrangler@4.149.0 deploy
```

設定上の既定値 `COLLECTION_ENABLED=false` は、安全側で収集を停止するため維持する。通常のdeployでは収集が停止する。既存の本番Workerと同じ名前・ドメインを指定しているため、試験目的でこのコマンドをそのまま実行しない。別環境へ配備する場合は名前・ドメイン・バケット・認証設定を分離する。運用上の確認を経て収集を有効化する場合に限り、明示的に `--var COLLECTION_ENABLED:true` を指定する。既存本番の更新は別途判断する。

## 配信前後の確認

配信前に、リポジトリのルートで `node --test test/*.test.js test/*.test.mjs` を実行する（Node.js 22、追加パッケージ不要）。この試験とCIは実サービスに送信せず、ブラウザー・実機での回帰確認とは区別する。

受信側に変更がある場合は先に受信側を更新・検証する。新旧棋譜の再生、通常対局、4難易度、日英の図解・詳細ルール、診断保存、オフライン動作を確認する。任意送信は明示同意した管理下の対局だけで検証し、重複排除、上限、保存項目と期限を確認する。

不具合時は収集停止と既存配備への切戻しを優先し、新v2クライアントを旧v1専用受信側と組み合わせない。
