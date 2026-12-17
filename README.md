# Otterly Lucky Lite 🦦

A little otter lives in a Tamagotchi egg on your phone and tells you how
today looks — scored from your own birth chart, not from a random number
generator.

Otterly Lucky reads three traditional systems together: **Western zodiac,
BaZi （八字， the Chinese four-pillars chart), and Zi Wei Dou Shu （紫微斗数）**,
plus the Chinese almanac for the day itself. Same person, same day, same
result — every score is computed deterministically from real solar-term
moments and real planetary longitudes, right in your browser. No account,
no server, no uploads. Your birth data never leaves your device.

![Otterly Lucky Lite — today page](docs/demo.png)

<p>
  <img src="docs/deep.png" alt="Deep reading — blurred preview, full version on Capafy" width="240">
  <img src="docs/draw.png" alt="Lenormand card draw with combination-reading preview" width="240">
  <img src="docs/records.png" alt="Records — profile management and free iPhone widget" width="240">
</p>

## What you get every morning

- **One total score for today**, with the zodiac and BaZi scores behind it
  (total = zodiac 45% + BaZi 55%). Tap the small ⓘ next to the score and it
  tells you, in plain words, why today landed where it did.
- **Love / career / money / health**, each with its own score and one
  concrete sentence — not "good luck in love today", but what kind of day
  it is and what to do with it.
- **A short reading of the day** that ties the signals together: what is
  helping you, what to go easy on, what the almanac says the day is good
  for （宜） and what to skip （忌）.
- **Lucky color, lucky item, wealth direction （财神方位）** — small things,
  chosen from the day's chart, not from a rotating list.
- **Morning radio**: a roughly five-minute spoken briefing in your
  language, read aloud by your device's own voice. It only starts when
  you press play, and switching tabs doesn't cut it off.
- **Card draws** when you have an actual question: Lenormand (36 cards)
  and Tarot (78, upright and reversed), 1/3/5-card spreads. Pick your
  cards, they flip on their own, each card shows its short meaning — and
  one button copies the whole spread as a structured text you can paste
  into your own agent (ChatGPT, Claude, anything) for a deeper reading.
- **iPhone home-screen widget**, free: the page generates a Scriptable
  script for your profile; paste it into Scriptable and today's score
  sits on your home screen, computed offline.

## Quick start

Open `index.html` in any modern browser — that's it. Or serve the folder:

```sh
npx serve .
```

First open asks for the basics: a nickname you choose yourself, your
birth date, and — if you know them — your exact birth time and birthplace.
Time and place genuinely help (the birth hour sets one of the four
pillars; the birthplace sets the timezone), but neither is required:

- **Don't know your birth time?** Leave it blank. The chart is cast with
  three pillars instead of four, and everything still works. Add the time
  later in profile settings and it re-casts.
- **Don't know your birthplace?** Leave it blank. Your device timezone is
  used and nothing looks missing.

Scores are deterministic: refresh, reopen, come back tomorrow — today
always computes to the same numbers for the same person, and tomorrow's
are genuinely different because the sky and the calendar moved.

## Free vs. full version

This repo is the free Lite version. It is the same page as the full
version, with four features shown as blurred previews — you can see the
real content underneath, just not read it:

| Feature | Lite (this repo) | Otterly Lucky (full) |
|---|---|---|
| Tamagotchi page, daily scores, four domains | ✅ | ✅ |
| Today's reading, lucky color/item, almanac | ✅ | ✅ |
| Morning radio (manual play, device voice) | ✅ | ✅ |
| Edit your own profile | ✅ | ✅ |
| iPhone home-screen widget | ✅ | ✅ |
| Lenormand / Tarot draws + short meanings | ✅ | ✅ |
| Copy-to-agent card reading | ✅ | ✅ |
| **Deep reading** — full-length daily analysis | blurred preview | ✅ |
| **Full chart** — four pillars, five elements, luck pillars, Zi Wei | blurred preview | ✅ |
| **Combination card readings** tied to your question | blurred preview | ✅ |
| **Extra profiles** for family and friends | blurred preview | ✅ |

👉 **Full version on Capafy:** <!-- TODO: replace with listing URL after launch --> coming soon

## How the scores are calculated

No mystique, no dice. Each system contributes signals, and the rules are
fixed and written down:

- **BaZi.** Your birth moment becomes four stem-branch pairs (year, month,
  day, hour). The year pillar turns at the exact moment of Lichun （立春）,
  the month pillar at the twelve solar-term boundaries — computed from
  the Sun's actual position, to the minute. The day pillar rolls over at
  23:00. Each day, the flowing year/month/day pillars meet your chart:
  support, pressure, combinations, clashes. That meeting is most of your
  BaZi score, which is why two people never get the same "today".
- **Zodiac.** Your natal Sun sign, against where the Sun, Moon and planets
  actually are today — conjunctions, trines, squares, oppositions, plus
  element interactions. Precise longitudes, not a horoscope column.
- **Almanac （黄历）.** The day itself, same for everyone: what's suitable
  （宜）, what to avoid （忌）, which of the twelve day-officers is on duty,
  and where the wealth direction points. The almanac doesn't move your
  score; it shapes the advice.
- **Special markers （神煞）.** Traditional chart markers — benefactor,
  peach blossom, travel horse, literary star and friends — checked both
  in your natal chart and against today's branch. When one triggers, the
  day gets a specific flavor: good for reaching out, good for going out,
  good for closing the door and recharging.
- **Zi Wei Dou Shu** (full version) adds a third chart: twelve palaces,
  major stars, and the day's transformations, mapped onto love, money,
  career and health. It steers the interpretation rather than the total.

The total is zodiac × 45% + BaZi × 55%, kept on a mild scale on purpose:
most days land in the 60s and 70s, extremes are rare, and a low day reads
as "go steady" rather than a warning siren. This is entertainment and
self-reflection, not a verdict on your life.

## Privacy

Everything runs locally. Your nickname, birth date, time and place are
stored only in your browser's local storage on your own device; the
widget computes offline. There is no account, no analytics, no server to
send anything to. Clear your browser data and it's gone — that's the
whole data policy.

## Languages

中文 / English / 日本語 / 한국어 are built in — interface, readings, card
meanings and the morning radio script all follow the language you pick,
and the daily line is written in your language, not forced into Japanese.
The radio uses your device's system voice; on iPhone, downloading a
higher-quality voice for your language (Settings → Accessibility → Spoken
Content → Voices) makes a real difference.

## For developers

The engine is plain ES modules with zero dependencies:

- `src/bazi.mjs` — four/three-pillar charting, ten gods, hidden stems,
  luck pillars.
- `src/daily.mjs` — `computeDaily(profile, date)`: deterministic daily
  scores and signals.
- `src/signals.mjs` — almanac and special-marker signals.
- `index.html` — the whole page, engine embedded, opens from `file://`.
- `assets/scriptable-widget.js` — the iPhone widget template.

```sh
node test/lite.test.mjs
```

## FAQ

**Is this just random numbers with cute packaging?**
No. Refresh as often as you like — today always computes to the same
score for the same birth data, and the ⓘ next to the score shows the
zodiac/BaZi split behind it. Change the birth date by one day and the
whole chart, and the scores, change with it.

**I don't know my exact birth time. Is it still worth it?**
Yes. Three pillars still give you a real chart and real daily scores; it
is simply less specific. If you find the time later, add it and the chart
re-casts — nothing else to redo.

**Why is part of the page blurred?**
Those four features — deep reading, full chart, combination card
readings, extra profiles — are the paid full version. The blur is honest:
the real content is underneath, generated from your chart, so you can see
exactly what you'd be getting.

**Does the radio start by itself?**
Never. It plays only when you press play, in every version.

**Android?**
The page works in any modern browser and can be added to the home screen
as a shortcut. The widget is iPhone/Scriptable; the page itself is the
full experience everywhere else.

**Can I use this in my own project?**
Yes — MIT license. Keep the license and third-party notices, and you're
good.

## License

MIT — see `LICENSE`. Third-party material and card artwork credits: see
`THIRD_PARTY_NOTICES.md`. For entertainment and self-reflection only.

---

# Otterly Lucky Lite 中文版 🦦

一只小水獭住在拓麻歌子蛋形小屋里，每天早上告诉你今天过得怎么样——
分数从你自己的命盘算出来，不是随机数。

Otterly Lucky 把三套传统体系放在一起看：**西方星座、八字、紫微斗数**，
再加上黄历看今天这天本身。同一个人、同一天，结果永远一致：每个分数
都由真实的节气时刻和行星位置确定性算出，全部在你的浏览器里完成。
不用注册，没有服务器，不上传任何东西。出生资料不出你的设备。

## 每天早上你能看到什么

- **今日总分**，以及背后的星座分和八字分（总分 = 星座 45% + 八字 55%）。
  点分数旁边的小 ⓘ，它会用大白话告诉你今天为什么是这个分。
- **爱情 / 事业 / 财运 / 健康**，每项一个分数加一句具体的话——不是
  「今日爱情运不错」，而是今天是哪种日子、适合怎么过。
- **今日解读**：把信号串起来讲——什么在帮你、什么要收着点、黄历说
  今天宜什么、忌什么。
- **幸运色、幸运物、财神方位**，从当天命盘里算出来，不是轮播表。
- **晨间电台**：约五分钟的语音简报，用你设备的系统声音朗读，你的
  语言。手动点播放才出声，切 tab 不中断，绝不自动播放。
- **抽牌**：有具体问题时抽——雷诺曼 36 张、塔罗 78 张（正逆位），
  1/3/5 张牌阵。选满自动翻牌，牌面带短义；一键复制整副牌的结构化
  文本，粘贴给你的 Agent（ChatGPT、Claude 都行）做更细的解读。
- **iPhone 桌面小组件**，免费：页面按你的档案生成 Scriptable 脚本，
  粘贴进去，今天的分数就住在桌面上，离线计算。

## 快速开始

用任意现代浏览器打开 `index.html` 就行，或者起个本地服务：

```sh
npx serve .
```

第一次打开会让你填：自己选的昵称、出生日期，以及知道的话——准确
出生时间和出生地点。时间和地点确实有用（时辰决定时柱，地点决定
时区），但都不是必填：

- **不知道出生时间？** 留空。用三柱排盘，一切照常；以后知道了，
  在档案设置里补上，自动重新排盘。
- **不知道出生地点？** 留空。用设备时区，不会出现「缺失」提示。

分数是确定性的：刷新、重开、明天再来——今天永远算出同一个数，
明天的数真的会变，因为天象和历法都动了。

## 免费版与完整版

这个仓库是免费 Lite 版。它和完整版是同一个页面，只有四处功能做成
模糊预览——底下是按你命盘真生成的内容，能看到轮廓，读不了全文：

| 功能 | Lite（本仓库） | Otterly Lucky 完整版 |
|---|---|---|
| 拓麻歌子页面、每日分数、四项运势 | ✅ | ✅ |
| 今日解读、幸运色/物、黄历宜忌 | ✅ | ✅ |
| 晨间电台（手动播放、系统声音） | ✅ | ✅ |
| 编辑自己的档案 | ✅ | ✅ |
| iPhone 桌面小组件 | ✅ | ✅ |
| 雷诺曼 / 塔罗抽牌 + 牌面短义 | ✅ | ✅ |
| 一键复制给 Agent 解牌 | ✅ | ✅ |
| **深读**——完整版每日深度分析 | 模糊预览 | ✅ |
| **命盘**——四柱、五行、大运、紫微 | 模糊预览 | ✅ |
| **抽牌组合解读**——结合你的问题讲 | 模糊预览 | ✅ |
| **新增档案**——家人朋友一起看 | 模糊预览 | ✅ |

👉 **完整版在 Capafy：** <!-- TODO: 上架后替换为商品链接 --> 即将上架

## 分数是怎么算的

不故弄玄虚，也不掷骰子。每套体系贡献信号，规则固定且写明：

- **八字。** 出生时刻换算成四组干支（年、月、日、时）。年柱以立春
  交节的准确时刻为界，月柱以十二个节的交节时刻为界——按太阳的实际
  位置算，精确到分钟。日柱 23 点换日。每天，流年、流月、流日与你的
  命局相遇：生扶、克制、合、冲。这场相遇决定了八字分的大部分，
  所以两个人的「今天」永远不一样。
- **星座。** 你的本命太阳星座，对照今天太阳、月亮和行星的实际位置：
  合相、拱相、刑相、冲相，加上元素互动。是精确黄经，不是报纸专栏。
- **黄历。** 只看日期本身，对所有人相同：宜什么、忌什么、建除十二神
  谁值日、财神方位朝哪。黄历不改变分数，它决定建议的方向。
- **神煞。** 命盘里的特殊标记——天乙贵人、桃花、驿马、文昌等——
  原局有没有、今天触不触发，都查。触发了，今天就有具体的味道：
  适合主动打招呼、适合出门办事、还是适合关门充电。
- **紫微斗数**（完整版）：第三套命盘，十二宫、主星、流日四化，
  对应爱情、财运、事业、健康。它决定解读的重点，不直接改总分。

总分 = 星座 × 45% + 八字 × 55%，刻意做得温和：大多数日子落在
60–70 多分，极端分数很少，低分日读起来是「稳着点」，不是警报。
这是娱乐和自我观察，不是人生判决。

## 隐私

全部本地运行。昵称、出生日期、时间、地点只存在你自己设备的浏览器
本地存储里；小组件离线计算。没有账号，没有统计，没有服务器可发。
清掉浏览器数据就全没了——这就是全部数据政策。

## 语言

内置中文 / English / 日本語 / 한국어——界面、解读、牌义、晨间电台
稿都跟随你选的语言，每日一句话按你的语言生成，不强行日语。电台用
设备系统声音；iPhone 上去「设置 → 辅助功能 → 朗读内容 → 声音」下载
一个高质量语音，听感差别很明显。

## 常见问题

**这是不是套了可爱壳的随机数？**
不是。随便刷新，同一份出生资料今天永远同一个分，分数旁的 ⓘ 还能
看到星座/八字的构成。出生日期改一天，整个命盘和分数都跟着变。

**不知道准确出生时间，还值得用吗？**
值得。三柱一样是真命盘、真分数，只是没那么细。以后查到了补上，
自动重新排盘，其他不用重做。

**为什么页面有一部分是模糊的？**
那四处——深读、命盘、抽牌组合解读、新增档案——是付费完整版功能。
模糊是诚实的：底下就是按你命盘生成的内容，你能看清自己会得到什么。

**电台会自己响吗？**
不会。所有版本都只在你点播放时出声。

**安卓能用吗？**
页面在任何现代浏览器都能用，可以添加到桌面当快捷方式。小组件是
iPhone/Scriptable 的；页面本身在其他平台是完整体验。

**能用在自己的项目里吗？**
可以，MIT 协议。保留许可证和第三方声明即可。

## 许可证

MIT，见 `LICENSE`。第三方素材与牌面图署名见 `THIRD_PARTY_NOTICES.md`。
仅供娱乐与自我观察。

---

## 日本語要点

たまごっちの卵のおうちに住むカワウソが、毎朝「今日はどんな日か」を
教えてくれます。スコアは乱数ではなく、あなたの命盤から計算されます。

星座・八字（四柱推命）・紫微斗数の三体系＋黄暦を組み合わせ、実際の
節気時刻と惑星位置から決定論的に算出。すべてブラウザ内計算で、
出生データは端末の外に出ません。アカウント不要、サーバーなし。

無料版（このリポジトリ）は完全版と同じページで、深読み・命盤・
カード組み合わせ解釈・プロフィール追加の4つだけがぼかしプレビュー
です。今日のスコア、四項目の運勢、ラッキーカラー/アイテム、黄暦、
朝のラジオ（手動再生のみ）、ルノルマン/タロット、Agent用コピー、
iPhoneウィジェットは無料で使えます。出生時刻が分からなくても
三柱でそのまま使えます。

## 한국어要点

다마고치 알 집에 사는 수달이 매일 아침 오늘 하루를 알려줍니다.
점수는 난수가 아니라 당신의 명반에서 계산됩니다.

별자리·사주(팔자)·자미두수 세 체계와 황력을 함께 보고, 실제 절기
시각과 행성 위치로 결정적으로 계산합니다. 전부 브라우저 안에서
돌아가고, 생년월일 정보는 기기를 떠나지 않습니다. 계정도 서버도
없습니다.

무료판(이 저장소)은 완전판과 같은 페이지이며, 심층 해석·명반·
카드 조합 해석·프로필 추가 네 가지만 흐림 미리보기입니다. 오늘의
점수, 네 가지 운세, 행운의 색/물건, 황력, 아침 라디오(수동 재생만),
레노먼드/타로, Agent용 복사, iPhone 위젯은 무료입니다. 태어난
시간을 몰라도 삼주로 그대로 쓸 수 있습니다.
