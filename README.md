<img src="public/icon.svg" width="89" alt="">

# hidori

候補の日を送って、みんなの都合を集め、集まる日を決める Web アプリ。<https://hidori.brightbroom.dpdns.org>

- ログインはいりません。日程の中身は端末で暗号化して預けるので、運営者にも読めません。
- 鍵はリンクの `#` より後ろにだけあります。リンクを知っている人は中身を読めます。
- 画面と考え方は [WARICA](https://github.com/bright-broom/warica) にそろえています。
- 紹介ページは <https://hidori.brightbroom.dpdns.org/about>。文は `src/i18n/about.ts` にあります。

## 動かす

Node 22 以上と pnpm が必要です。

```sh
pnpm install
pnpm build
pnpm start   # http://127.0.0.1:3200（データはこの PC の .wrangler/ に入ります）
```

## 確かめる

```sh
pnpm check      # 書式・型・デザインの決まり・使っていないコード・単体テスト・ビルド
pnpm test:e2e   # 画面を通しで動かす。Chrome と、Safari と同じ WebKit を使う（`pnpm exec playwright install webkit`）。手元の Chrome を使うときは CHROME_PATH を指定
```

## 公開先に反映する

```sh
pnpm release    # 検査とビルドのあと、データベースの変更と画面を Cloudflare へ反映する
```

公開先は `wrangler.jsonc` の `env.preview` です。名前は preview ですが、いま使われている日程もここに入っています。

## アプリを組み立てる

iPhone（`ios/`）と Android（`android/`）は、同じ画面を Capacitor で包む。`pnpm app:sync` で Web の画面を取り込む。Windows は GitHub Actions の **Windows** で作る。ストアに出す手順は [docs/STORES.md](docs/STORES.md)。

## 場所

| 場所                             | 中身                                               |
| -------------------------------- | -------------------------------------------------- |
| `src/screens/` `src/components/` | 画面と部品                                         |
| `src/lib/`                       | 暗号・集計・日時・端末の保存・サーバーとのやり取り |
| `src/i18n/messages/`             | 文章。日本語が原本                                 |
| `src/design/theme.ts`            | 色。ここ以外に色を書かない                         |
| `worker/` `migrations/`          | Cloudflare Workers の API と D1 の表               |

設計の理由は [docs/design.md](docs/design.md) にあります。
