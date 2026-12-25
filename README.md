# WebProfiles

iOS用 汎用マルチプロファイルWebアプリ
- プロファイルごとにCookie・localStorage・IndexedDBを完全分離（WKWebsiteDataStore）
- プロファイルはアプリ内で追加・編集・削除・並べ替え可能
- 開始URL、色、同梱スクリプト、カスタムスクリプトをプロファイルごとに設定
- アドレスバー・タブバーなし。右下の色ドットをタップで切替
- `webprofiles://profile/<名前>` でそのプロファイルを直接開ける（ホーム画面ショートカット用）
- 初期プリセットはMuse 4アカウント＋フォルダ拡張入り。全部編集可能
- PWA対応: manifest取り込み（名前・アイコン・テーマ色）、同一ホスト内スコープ制限切替あり
- ホーム画面個別アイコン: ショートカットで `webprofiles://profile/<名前>` を開くアイコンをプロファイルごとに置ける
- 通知: Web PushはWKWebView不可のため2経路で代替
  - アプリ内: サイトのNotification APIをネイティブ通知へ橋渡し
  - アプリ外: Bark（無料）経由の即時プッシュ。`tools/notify.py` がプロファイル別グループ＋タップでそのプロファイルを開くURL付きで送る。送信側はPC・各AI・cron等どこからでもよい

## ビルド（Mac不要）
1. このフォルダをGitHubの公開リポジトリへpush
2. Actionsタブで build-ipa が自動実行される
3. 完了後、Artifactsから WebProfiles.ipa をダウンロード
4. AltStore / SideStore でiPhoneへ入れる（無料Apple ID、7日ごとに再署名）

