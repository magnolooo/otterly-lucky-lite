# Otterly Lucky Lite 🦦 拓麻歌子风每日运势

**一只小水獭住进你的主屏幕，每天用八字 × 星座 × 紫微算你的今日运势——分数不是随机数。**

### 👉 [点开就用：在线体验](https://magnolooo.github.io/otterly-lucky-lite/)

不用注册、不用安装，填昵称和出生日期就能看今天。

[在线体验](https://magnolooo.github.io/otterly-lucky-lite/) · [Capafy 完整版](https://capafy.ai/zh/agent/%E6%AF%8F%E6%97%A5%E8%BF%90%E5%8A%BF-otterly-lucky/2994429779/open) · [Threads @sunlitday5](https://www.threads.com/@sunlitday5)（每天挖一个有意思的开源 skill）

<p align="center"><img src="docs/screenshot-en.png" alt="Otterly Lucky in English: daily score, morning radio and today's reading" width="300"></p>

演示页默认英文，顶部可切换中文 / English / 日本語 / 한국어，界面文案、描述与预览截图都会跟着语言一起换。四语截图：[English](docs/screenshot-en.png) · [中文](docs/screenshot-zh.png) · [日本語](docs/screenshot-ja.png) · [한국어](docs/screenshot-ko.png)

**iPhone 小组件免费开放**：今日分数直接住在主屏幕上，点开就进页面。

Otterly Lucky 把三套传统体系放在一起看：**西方星座、八字、紫微斗数**，
再加上黄历看今天这天本身。同一个人、同一天，结果永远一致：每个分数
都由真实的节气时刻和行星位置确定性算出，全部在你的浏览器里完成。
出生资料不出你的设备，没有服务器，不上传任何东西。

![Otterly Lucky Lite today page in English](docs/screenshot-en.png)

<p>
  <img src="docs/screenshot-zh.png" alt="Otterly Lucky 中文界面" width="200">
  <img src="docs/screenshot-ja.png" alt="Otterly Lucky 日本語画面" width="200">
  <img src="docs/screenshot-ko.png" alt="Otterly Lucky 한국어 화면" width="200">
</p>

## 每天早上你能看到什么

- **今日总分**，以及背后的星座分和八字分（总分 = 星座 45% + 八字 55%）。
  点分数旁边的小 ⓘ，它会用大白话告诉你今天为什么是这个分。
- **爱情 / 事业 / 财运 / 健康**，每项一个分数加一句具体的话——不是
  「今日爱情运不错」，而是今天是哪种日子、适合怎么过。
- **今日解读**：把信号串起来讲——什么在帮你、什么要收着点、黄历说
  今天宜什么、忌什么。
- **幸运色、幸运物、财神方位**，从当天命盘里算出来，不是轮播表。
- **晨间电台**：约一分钟试听版语音简报（完整版约五分钟），用你设备的系统声音朗读，你的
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

👉 **完整版在 Capafy：** [每日运势 Otterly Lucky](https://capafy.ai/zh/agent/%E6%AF%8F%E6%97%A5%E8%BF%90%E5%8A%BF-otterly-lucky/2994429779/open)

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

## 开发者

引擎是零依赖的 ES 模块：`src/bazi.mjs`（四柱/三柱排盘）、`src/daily.mjs`（每日分数与信号）、`src/signals.mjs`（黄历与神煞）；`index.html` 是内嵌引擎的完整页面，可直接用 `file://` 打开；`assets/scriptable-widget.js` 是 iPhone 小组件模板。

```sh
node test/lite.test.mjs
```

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

## 姊妹项目

- **Otterly Daily（波可日程）**：一张日程表管你和 AI 两条线，你出门它给 AI 排班。免费版即将发布，完整版在 Capafy。
- 完整版 Otterly Lucky（深读、命盘、抽牌组合解读、多档案）：[Capafy](https://capafy.ai/zh/agent/%E6%AF%8F%E6%97%A5%E8%BF%90%E5%8A%BF-otterly-lucky/2994429779/open)

## English

A little otter lives in a Tamagotchi egg and tells you how today looks — scored from your own birth chart, not a random number generator. Otterly Lucky combines Western zodiac, BaZi (八字), and Zi Wei Dou Shu (紫微斗数) with the Chinese almanac, computed deterministically in your browser from real solar-term moments and planetary longitudes. No account, no server; your birth data never leaves your device. **The iPhone home-screen widget is free** — today's score lives on your home screen, tap to open the full page.

**Free in this repo:** daily total/zodiac/BaZi scores with a plain-language ⓘ explanation, love/career/money/health with one concrete sentence each, today's reading, lucky color/item and wealth direction, almanac do's and don'ts, a ~1-minute morning radio preview (full version ~5 minutes) in your language (manual play only, device voice), Lenormand (36) and Tarot (78) draws with short meanings and one-tap copy-to-your-agent, and a free iPhone Scriptable home-screen widget.

**[Full version on Capafy](https://capafy.ai/zh/agent/%E6%AF%8F%E6%97%A5%E8%BF%90%E5%8A%BF-otterly-lucky/2994429779/open)**: deep reading, full chart, combination card readings tied to your question, and extra profiles — shown here as blurred previews of the real content.

**Quick start:** open `index.html` in any modern browser, or run `npx serve .` Choose your own nickname and birth date; birth time and birthplace help but are optional — unknown time uses a three-pillar chart, unknown place uses your device timezone, with no missing-data warnings.

Total = zodiac × 45% + BaZi × 55%, on a deliberately mild scale. Built-in languages: 中文 / English / 日本語 / 한국어. MIT license; see `LICENSE` and `THIRD_PARTY_NOTICES.md`. For entertainment and self-reflection only.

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

🦦 Sister project: [Otterly Health Lite](https://github.com/magnolooo/otterly-health-lite) — an otter body diary: HRV state, sleep score, mood calendar, period countdown.
