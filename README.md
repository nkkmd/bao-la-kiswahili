# Bao la Kiswahili

Bao la Kiswahili は、ローカル2人対戦とコンピューター対戦ができるブラウザーゲームです。ゲーム本体はビルド不要の静的ファイルで動作します。

公式公開サイト：[bao-la-kiswahili.cultivationdata.net](https://bao-la-kiswahili.cultivationdata.net/)

## 主な機能

- ローカル2人対戦と4段階のコンピューター対戦
- namua、mtaji、nyumba、捕獲、連続種まき、takasia、勝敗判定
- 日本語・英語の表示、図解ルール、詳細ルールガイド
- 棋譜の保存・再生、AI診断情報の端末内保存
- 完成したコンピューター対局の任意棋譜提供（1局ごとの明示同意）
- PWAによるオフライン利用（棋譜提供にはオンライン接続が必要）

## 採用ルールとAI

採用ルールは日本語完全ガイド v0.2.0 に基づく `BAO-RULES-V0.2.0-TAKASIA-001` です。旧棋譜は旧R-002エンジンで再生します。公開AIは `AI-GEN4-RELEASE-001`、対応改訂は `AI-GEN4-TAKASIA-001` です。

| 難易度 | 概要 |
| --- | --- |
| やさしい | 合法手からランダムに選択 |
| ふつう | 1手先を評価し、上位の手から選択 |
| むずかしい | ミニマックス法・アルファベータ枝刈りと論理ゲート型評価器 |
| ビングワ | 端末性能に応じて長く探索 |

## ローカルで遊ぶ

リポジトリのルートから次を実行し、ブラウザーで http://localhost:8000/index.html を開きます。

```sh
python3 -m http.server 8000 --directory public
```

簡易HTTPサーバーは拡張子なしURLの解決に対応しないため、ルール・プライバシーのページ遷移とService Workerを含む完全な配信動作は、[配信・運用手順](doc/DEPLOYMENT.md)に示すURL解決に対応した環境で確認してください。

## 文書

- [採用ルール基準](doc/RULES_BASELINE.md)
- [公開AIの概要](doc/AI_OVERVIEW.md)
- [配信・運用手順](doc/DEPLOYMENT.md)
- [棋譜受信Worker](cloudflare/game-record-ingest/README.md)
- [図解ルール](public/rules.html)・[詳細ルールガイド](public/rules/complete.html)
- [プライバシーポリシー](public/privacy.html)

## ライセンス

プログラムコードは [MIT License](LICENSE) です。ルールの説明本文・図版は CC BY-SA 4.0 です。適用範囲と帰属表示は[ライセンス案内](LICENSES/README.md)を参照してください。
