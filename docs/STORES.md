# ストアに出す

載せる文は `src/i18n/store.ts`、画像は `pnpm images:store`（macOS で `pnpm build && pnpm start` を動かしたまま）で `artifacts/store/<言語>/` に出る。長さの上限は `pnpm test` が見る。

| ストア          | 出すもの        | ID                                                | 費用                         |
| --------------- | --------------- | ------------------------------------------------- | ---------------------------- |
| App Store       | `ios/`          | `app.hidori`                                      | Apple Developer Program 年額 |
| Microsoft Store | Web を包む MSIX | `ToshikiSakuta.hidori`（ストアID `9P0ZNRJ51C8N`） | 個人は無料                   |
| Google Play     | `android/`      | `app.hidori`                                      | 登録時に25ドル               |

`app.hidori` は、一度公開すると変えられない。

## 共通の設定

- 価格：無料。広告・アプリ内課金なし
- カテゴリ：App Store は仕事効率化（第2：ユーティリティ）、Microsoft Store と Google Play は仕事効率化
- プライバシーポリシー：`https://hidori.bright-broom.com/privacy`
- サポート：`https://hidori.bright-broom.com/privacy#contact`
- 紹介：`https://hidori.bright-broom.com/about`
- データの扱い：イベント名・候補・名前・回答・コメントは端末で暗号化し、鍵はサーバーに届かない。サーバーが読めるのは、期限、締め切ったか、回答の数、作成・更新の日時だけ。IP アドレスは連続操作を止めるために短く使う。広告・解析・外部の SDK はない
- 年齢の質問：暴力・性・賭け事などはなし。利用者どうしのやり取りは「リンクを知る人だけが見る、名前・都合・コメント」がある。公開の投稿、検索、チャット、知らない人との接触はない

## App Store

1. アプリと Bundle ID（Associated Domains 有効）は 2026-12-28 に作成済み（Apple ID `6852963594`、SKU `hidori`）
2. 組み立てて送る

   ```bash
   LANG=en_US.UTF-8 pnpm app:sync
   cd ios/App
   xcodebuild -workspace App.xcworkspace -scheme App -configuration Release \
     -destination 'generic/platform=iOS' -archivePath ~/Desktop/hidori.xcarchive \
     DEVELOPMENT_TEAM=4B3XTBAKXR CODE_SIGNING_ALLOWED=NO archive
   codesign -f -s - --entitlements App/App.entitlements \
     ~/Desktop/hidori.xcarchive/Products/Applications/App.app
   xcodebuild -exportArchive -archivePath ~/Desktop/hidori.xcarchive \
     -exportOptionsPlist ExportOptions.plist -exportPath ~/Desktop/hidori-export \
     -allowProvisioningUpdates
   ```

   `codesign` の行は、署名なしの組み立てで落ちる権限（Associated Domains）を戻すため。次に送るときは `CURRENT_PROJECT_VERSION` を上げる

3. TestFlight で実機に入れ、次を見る：受け取ったリンクがアプリで開く／共有／カレンダーに追加／アプリを閉じても一覧が残る
4. 実機の操作を録画する（起動 → 作る → 送る → 答える → 決める → 消す）。WARICA は最初の審査でこれを求められた（Guideline 2.1）
5. 画像は `iphone-6.3` と `ipad-13` の各5枚。ほかの大きさには、これが自動で使われる。録画と下のメモを付けて提出する

### 審査メモ

```
PURPOSE
hidori helps a group find a date to meet. The organizer picks dates and sends a private link. Invited people tap yes, maybe or no. The app ranks the dates, and the organizer chooses one. It is for friends, families, clubs and small teams.

HOW TO TEST (no login, sample files or special hardware needed)
1. Launch the app. Enter any event name and tap two or more dates.
2. Tap "Send the link". The schedule is created and the results screen opens.
3. Tap "Send" to see the share sheet. You can open the link in Safari on any device, enter a name and answer.
4. Or tap the row for answering yourself, enter a name, choose answers and send them.
5. Choose the best date and confirm. Tap "This device" to add it to the calendar.
6. Open the settings of the schedule and delete it to remove it from our server at once.
The app follows the device language (Japanese or English).

NATIVE FEATURES
System share sheet, the system calendar editor (EventKit UI), haptics, universal links, and a copy of the list of schedules in UserDefaults.

SHARED CONTENT
There is no public feed, search, profile, chat or contact with strangers. Only people who receive the private link can see a schedule. The organizer can remove any answer or delete the whole schedule at any time. Contact: https://hidori.bright-broom.com/privacy#contact

PRIVACY AND ENCRYPTION
Names, options, answers and comments are encrypted on the device with AES-GCM before they are sent. The key exists only in the link and never reaches our server, so we cannot read them. For this reason we answer "Data Not Collected". The server can read only the deadline, whether answers are closed, the number of answers and timestamps. IP addresses are used briefly for rate limiting. The app uses only the encryption built into iOS (Web Crypto in WebKit, and HTTPS).
Schedules are deleted when the organizer deletes them, or after one year without changes.

EXTERNAL SERVICES
Our own small service on Cloudflare stores the encrypted schedules. There is no analytics, advertising, AI service, payment or third-party login.

REGIONAL DIFFERENCES
None. The app works the same in every region.

REGULATED INDUSTRY
The app is not in a regulated industry and contains no protected third-party material.
```

### 1.1 で変えるもの

- 名前・サブタイトル・キーワード・説明・画像（`src/i18n/store.ts`、`pnpm images:store`）。2026-12-30 に検索結果を見て、「日程調整」から始まる名前にした。「幹事」だけの検索は漢字のアプリに読み替えられるので、名前には入れずキーワードに回した
- 新機能の文：

  ```
  ・画面を新しくしました。大事なボタンは、いつも親指の届く所にあります
  ・カレンダーを横になぞって、続けて日を選べます
  ・行ける日だけ押して、残りは×で送れます
  ・終わりの時刻を入れたり、何日か決めたり、回答を幹事だけに見せたりできます
  ・候補の日を、回答を残したまま動かせます
  ・締め切りの前日に、幹事へお知らせできるようになりました
  ・まだの人への催促の文を、アプリが用意します
  ・答えてもらう人数を入れると、あと何人か分かります
  ・同じ内容で、次の日程を作れます
  ・カレンダーに祝日を出し、日を選びやすくしました
  ```

- 締め切りのお知らせは端末の中だけで予約し、サーバーに宛先を預けない。「データの収集なし」のまま変わらない
- 審査メモの NATIVE FEATURES に `Local notifications (the day before answers close, only if the organizer turns them on)` と `the system rating prompt` を足す。課金がないことも1行書く
- 公開されたら、`src/lib/site.ts` の `APP_STORE_ID` に `6852963594` を入れて Web を公開する。紹介ページのリンクと、iPhone の Safari の案内が出る

## Microsoft Store

1. 名前は 2026-12-28 に予約済み。3か月以内に申請しないと無効になる。`.github/workflows/windows.yml` の Name と Publisher は「製品 ID」の値と一致している
2. GitHub Actions の **Windows** を実行する。組み立てたあと、Windows に入れて起動するところまで確かめる
3. 成果物 `hidori-msix` の `hidori.msixbundle` をアップロードする。画像は `windows-*.jpg`
4. `runFullTrust` の理由：

   ```
   This is a hosted PWA that runs in Microsoft Edge. runFullTrust is required for Edge to host the installed app. The app itself does not access files, settings or other apps.
   ```

5. 認定用のメモは、上の審査メモの PURPOSE、HOW TO TEST、PRIVACY を使う（Windows では「This device」の代わりに予定ファイルが保存される）

公開後、Web を直せば Windows 版にもそのまま反映される。`manifest.ts` の `id` を変えると起動できなくなるので変えない。

## Google Play

1. Play Console に登録する。2023年11月13日より後に作った個人の登録では、公開の前に **12人以上に14日間続けて**試してもらう必要がある
2. アップロード鍵を作る。パスワードは本人が決めて保管し、このリポジトリには入れない

   ```bash
   keytool -genkeypair -v -keystore ~/hidori-upload.jks -alias hidori -keyalg RSA -keysize 4096 -validity 10000
   ```

3. 署名付きで組み立てる

   ```bash
   pnpm app:sync && cd android
   HIDORI_KEYSTORE=~/hidori-upload.jks HIDORI_KEYSTORE_PASSWORD=… ./gradlew bundleRelease
   ```

4. Play Console の「アプリの完全性」に出る**アプリ署名鍵**の SHA-256 を `public/.well-known/assetlinks.json` に入れて公開する。これで、受け取ったリンクがアプリで開く
5. データセーフティ：データの収集なし。暗号化したまま預かり運営者も読めないものは、申告の対象に含まれない
6. 画像は `android-*.jpg`、バナーは `play-feature.jpg`、アイコンは `public/icons/any-512.png`

試すだけなら、GitHub Actions の **Android** の成果物に APK がある。
