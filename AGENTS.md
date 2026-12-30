# ポンのやらかし

子どもが、まちがえるポンに教える側になる学習ゲーム。Android のタブレットのブラウザで遊ぶ。

## コマンド

- `npm run check` … lint・型・テスト・組み立てを全部流す。**終わったと言う前に必ず通す**
- `npx vitest run --project <名前>` … 一部だけ流す。`logic`（画面なし）、`parts`（部品の見本）、`screens`（遊ぶ画面の形）、`e2e`（公開する物を組み立てて触る）
- `npm run safety` … 使っている部品に、知られた弱点やすり替えが無いか調べる。push のたびと、毎週 GitHub が流す
- `npm run lock` … `check` の最初に流れる。Mac で部品を足すと、npm が Linux 用の部品の行を `package-lock.json` から消すことがあり、GitHub で入らなくなる。落ちたら `git diff package-lock.json` を見て、消えた行を戻す
- `npm run lint` … 書き方と、公開してはいけない物が履歴に無いかを調べる。一度流すと、その端末では push の直前にも自動で調べる（`.git/hooks/` に写しが入る）。**clone したら、コミットを作る前に1度流す**。本名などの止めたい言葉は、公開されない `.git/info/private-words` に1行ずつ書く
- `npm run fix` … 書き方を自動で直す
- `npm run fonts` … 使う字だけの字のファイルを作り直す。新しい漢字を使うと `test/fonts.test.ts` が落ちるので、その時に流す
- `main` に push すると、GitHub Actions が `npm run check` を流し、通った時だけ公開版（Cloudflare）が入れ替わる。出した後に本物を触って確かめ、だめなら前の版に戻る。手で戻す時は、GitHub の Actions の「前の版に戻す」を押す
- ほかのブランチは、検査と、触って確かめる URL（確認用の別の Worker と DB）だけ
- `npm run build` … 公開する物を組み立てる。`npx vite preview` で、受け口と手元の DB ごと動く
- `PON_DB_ID=<DB の番号> npm run log -- 7` … 7日前からのログを、出た問題つきで起きた順に読む。問題は種から作り直すので、直した後の問題は、ログの「開いた（版 …）」の版で読む
- `PON_DB_ID=<DB の番号> npm run log:unclear -- 7` … 子どもが「わかりにくい」を押した問題だけを、中身の全部と一緒に出す。調べ方は `docs/unclear.md`
- `PON_DB_ID=<DB の番号> npm run discord` … 宿題の紙を送る Discord の URL（ウェブフック）を登録する。URL はコマンドに書かず、聞かれてから貼る
- `PON_DB_ID=<DB の番号> PON_DOMAIN=<ドメイン> npm run invite -- <端末の名前>` … 端末を1台招待するリンクを作る。招待していない端末は、アプリを開けない（確認用の URL も同じ）。やめさせる時は `--stop` を付ける
- `npm run storybook` … 部品の見本。`http://localhost:6006/mcp` で、AI が部品の一覧と使い方を読める

## どこに何を書くか

| 場所           | 中身                                                                                                                                                                                                                                  | 読んでよい相手                      |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| `src/lessons/` | 教科ごとの問題とわけ。約束の型は `types.ts`                                                                                                                                                                                           | なし（`sound/` の読みはテストだけ） |
| `src/game/`    | 進行（`game.ts`）、育ち方、保存、せりふ。画面も音も知らず、外への頼みごとは `Stage` で受け取る                                                                                                                                        | `lessons`                           |
| `src/sound/`   | 声の読みと効果音                                                                                                                                                                                                                      | なし                                |
| `src/design/`  | 値の正本は `theme.css`。ほかの css は、`theme.css` の名前だけを使う                                                                                                                                                                   | －                                  |
| `src/parts/`   | 画面の部品。1つにつき見本（`.stories.tsx`）を1つ置く                                                                                                                                                                                  | `design` `lessons` の型             |
| `src/record/`  | 遊びのログ。形と検査（`log.ts`）、ためて送る箱（`box.ts`）、読める文に直す係（`read.ts`）、翌朝に Discord でほめる文（`cheer.ts`）                                                                                                    | `lessons` `game`                    |
| `src/morning/` | 朝のお知らせ。予約を預け、文を端末に置く。受け取る側は `public/morning.js`（`sw.js` が読み込む）                                                                                                                                      | `game` `record` `lessons` の型      |
| `src/family/`  | 招待を受けた端末かどうか。招待を受け、宿題の紙を受け口に送る                                                                                                                                                                          | なし                                |
| `src/scenes/`  | 画面。部品を並べる                                                                                                                                                                                                                    | 全部                                |
| `worker/`      | 記録の受け口、朝7時に合図を送る係と、遊んだ子を Discord でほめる係（`cheer.ts`）、招待した端末の紙を Discord に送る係、招待していない端末にはアプリを返さない鍵。Cloudflare で動く。設定は `cloudflare.config.ts`、表は `migrations/` | `src/record/log.ts` `cheer.ts`      |
| `moving/`      | 前の URL に置く、ひっこしの お知らせ                                                                                                                                                                                                  | `src`                               |
| `e2e/`         | 公開するのと同じ物を、子どもと同じように触るテスト。触り方は `child.ts`                                                                                                                                                               | －                                  |
| `old/`         | 作り直す前の版。照らす相手。直さない                                                                                                                                                                                                  | －                                  |

## 決まり

機械が止めるもの（破ると `npm run check` が落ちる。止まること自体も `test/guards.test.ts` で確かめている）:
どの問題でも枠からはみ出さず、押せて、字が重ならないこと（`src/scenes/play/layout.test.parts.tsx` が全種類を5つの大きさの画面で測る）、
表紙・図鑑・おわりなども同じ（`e2e/screens.test.ts`）、1問を教えて記録が残ること、紙を作り忘れた次の日に前の日の紙が出ること、前の版の記録の続き、電波なし（`e2e/play.test.ts`）、
「やめて」を選んだ端末からは遊びのログを何も送らないことと、受け口が決めた形のほかを断ること（`e2e/log.test.ts`）、
朝のお知らせが、遊んだ翌朝にだけ1通届くこと（`test/morning.test.ts`、`e2e/morning.test.ts`）、招待した端末だけが宿題の紙を Discord に送れること（`test/family.test.ts`、`e2e/family.test.ts`）、鍵を渡す場所、
外との通信、HTML やプログラムの差し込み、鍵・メールアドレス・手元の置き場所の混入（ファイルに加えて、コミットの名義・文・履歴も。`scripts/private.ts`）、固定していない GitHub Actions の部品、
色や大きさの直書き、`theme.css` に無い名前、`style` の直書き、HTML の直接の差し込み、読んではいけない相手の読み込み、押せない・読みにくい部品。

新しい決まりを作る時は、まず機械で止められないかを考える。止める仕組みを足したら、わざと破って落ちることを確かめる。

機械が止められないもの:

- クラス名は `className` か、`classNames` という名前の変数にだけ書く。ほかの名前だと検査が見つけられない
- 新しい部品を作る前に、見本の一覧から使えるものを探す
- 新しい値が要る時は、`theme.css` に名前をつけて足し、`DESIGN.md` に使い分けを1行書く
- ポンの考えを足す時は、数のつながりに矢印の印を付ける（`src/lessons/marked.ts`）
- 教えることの `id`、`localStorage` の名前 `pon` と中身の形は変えない。遊んでいる子の記録が消える
- `vite.config.ts` の manifest の `id` と `start_url` は変えない。ホーム画面に入れてあるアプリが別のアプリになる
- 遊びのログ（`GameNote`）に、自由に書ける文を足さない。受け口は誰でも叩け、記録は AI も読むので、文を通すと AI への指示を混ぜられる。送る物を増やしたら、おうちの方への画面（`src/scenes/parents/`）の「送る物」も直す
- `migrations/` は足すだけにする。前の版に戻しても動くように、列を消したり名前を変えたりしない。出したファイルは直さない。確認用の DB には自動では入らないので、手元から `npx cf d1 migrations apply <確認用の DB の番号>` で入れる
- 本番の DB の番号と鍵は、このリポジトリに書かない。GitHub の `production` にだけ置く
- 問題の答えは、作る計算と別の方法で解いて確かめる。習っていない漢字、声が読めない字、枠に入らない長さは `test/rules.ts` を使って止める
- 実在のキャラクターの名前と絵、個人が分かる情報を入れない（このリポジトリは公開されている）

見た目の考え方は `DESIGN.md`、決めたことと理由は `docs/decisions/`。
