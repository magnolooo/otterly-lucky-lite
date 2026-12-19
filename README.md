# Otterly Lucky Lite 🦦 A Tamagotchi-style daily fortune

**[English](README.md)** | [中文](README.zh-CN.md) | [日本語](README.ja.md) | [한국어](README.ko.md)

**A little otter moves into your home screen and reads your day through BaZi × zodiac × Zi Wei Dou Shu — the score is not a random number.**

### 👉 [Try it now: live demo](https://magnolooo.github.io/otterly-lucky-lite/)

No sign-up, no install. Just a nickname and your birth date, and you can see today.

[Live demo](https://magnolooo.github.io/otterly-lucky-lite/) · [Full version on Capafy](https://capafy.ai/zh/agent/%E6%AF%8F%E6%97%A5%E8%BF%90%E5%8A%BF-otterly-lucky/2994429779/open) · [Threads @sunlitday5](https://www.threads.com/@sunlitday5) (one interesting open-source skill, dug up daily)

**Install the skill** for Claude Code, Codex, and other agent clients:

```sh
npx skills add magnolooo/otterly-lucky-lite
```

<p align="center"><img src="docs/screenshot-en.png" alt="Otterly Lucky in English: daily score, morning radio and today's reading" width="300"></p>

The demo opens in English; switch between 中文 / English / 日本語 / 한국어 at the top and the interface, readings and preview screenshots follow your language. Screenshots in all four languages: [English](docs/screenshot-en.png) · [中文](docs/screenshot-zh.png) · [日本語](docs/screenshot-ja.png) · [한국어](docs/screenshot-ko.png)

**The iPhone home-screen widget is free**: today's score lives right on your home screen — tap it to open the full page.

Otterly Lucky looks at three traditional systems together — **Western zodiac, BaZi (八字, the Four Pillars), and Zi Wei Dou Shu (紫微斗数)** — plus the Chinese almanac (黄历) for the day itself. Same person, same day, same result, every time: each score is computed deterministically from real solar-term moments and planetary positions, entirely in your browser. Your birth details never leave your device. No server, nothing uploaded.

<p>
  <img src="docs/screenshot-zh.png" alt="Otterly Lucky 中文界面" width="200">
  <img src="docs/screenshot-ja.png" alt="Otterly Lucky 日本語画面" width="200">
  <img src="docs/screenshot-ko.png" alt="Otterly Lucky 한국어 화면" width="200">
</p>

## What you see each morning

- **Today's total score**, with the zodiac and BaZi scores behind it (total = zodiac 45% + BaZi 55%). Tap the little ⓘ next to the score and it explains, in plain words, why today got this number.
- **Love / career / money / health** — one score and one concrete sentence each. Not "your love luck looks good today", but what kind of day this actually is and how to move through it.
- **Today's reading**: the signals woven together — what's supporting you, what to keep in check, and what the almanac says today is good for (宜) and better avoided (忌).
- **Lucky color, lucky item, and the wealth direction (财神方位)**, worked out from the day's chart, not rotated from a list.
- **Morning radio**: a roughly one-minute preview voice briefing (about five minutes in the full version), read aloud in your language by your device's own voice. It only speaks when you press play, keeps going when you switch tabs, and never autoplays.
- **Card draws** for when you have a specific question: Lenormand (36 cards) and Tarot (78, upright and reversed), in 1/3/5-card spreads. Pick your cards and they flip automatically, each with a short meaning; one tap copies the whole spread as structured text you can paste to your agent (ChatGPT, Claude, …) for a deeper reading.
- **iPhone home-screen widget**, free: the page generates a Scriptable script from your profile — paste it in and today's score lives on your home screen, computed offline.

## Quick start

Open `index.html` in any modern browser, or start a local server:

```sh
npx serve .
```

On first open it asks for a nickname you choose, your birth date, and — if you know them — your exact birth time and birthplace. Time and place genuinely help (the birth hour sets the hour pillar 时柱, the place sets the timezone), but neither is required:

- **Don't know your birth time?** Leave it blank. The chart is cast with three pillars and everything works as usual; if you find it later, add it in your profile settings and the chart re-casts itself.
- **Don't know your birthplace?** Leave it blank. Your device timezone is used, with no "missing data" warnings.

Scores are deterministic: refresh, reopen, come back tomorrow — today always computes to the same number, and tomorrow's number really does change, because the sky and the calendar have moved.

## Free Lite vs. the full version

This repo is the free Lite edition. It's the same page as the full version, with just four features shown as blurred previews — underneath is real content generated from your chart; you can see the shape of it, just not read it all:

| Feature | Lite (this repo) | Otterly Lucky full version |
|---|---|---|
| Tamagotchi page, daily score, four fortune areas | ✅ | ✅ |
| Today's reading, lucky color/item, almanac do's & don'ts | ✅ | ✅ |
| Morning radio (manual play, device voice) | ✅ | ✅ |
| Edit your own profile | ✅ | ✅ |
| iPhone home-screen widget | ✅ | ✅ |
| Lenormand / Tarot draws + short card meanings | ✅ | ✅ |
| One-tap copy to your agent for a reading | ✅ | ✅ |
| **Deep reading** — full daily in-depth analysis | Blurred preview | ✅ |
| **Birth chart** — Four Pillars, Five Elements, luck cycles (大运), Zi Wei | Blurred preview | ✅ |
| **Combination card reading** — read against your question | Blurred preview | ✅ |
| **Extra profiles** — family and friends too | Blurred preview | ✅ |

👉 **Full version on Capafy (US$4.99, one-time):** [每日运势 Otterly Lucky](https://capafy.ai/zh/agent/%E6%AF%8F%E6%97%A5%E8%BF%90%E5%8A%BF-otterly-lucky/2994429779/open)

## How the score is calculated

No mystique, no dice. Each system contributes signals under fixed, stated rules:

- **BaZi (八字).** Your birth moment becomes four pairs of Heavenly Stems and Earthly Branches (干支): year, month, day, hour. The year pillar turns at the exact moment of Lichun (立春, Start of Spring), and the month pillar at the twelve solar-term boundaries — by the Sun's real position, precise to the minute. The day pillar rolls over at 23:00. Each day, the year's, month's and day's pillars meet your natal chart: supporting, restraining, combining (合), clashing (冲). That meeting decides most of the BaZi score, which is why no two people's "today" is ever the same.
- **Zodiac.** Your natal Sun sign against the actual positions of the Sun, Moon and planets today: conjunctions, trines, squares, oppositions, plus element interactions. Precise ecliptic longitudes, not a newspaper column.
- **Almanac (黄历).** The date itself, the same for everyone: what's suitable (宜), what to avoid (忌), which of the Twelve Day Officers (建除十二神) is on duty, and where the wealth direction points. The almanac doesn't change the score — it steers the advice.
- **Spirit stars (神煞).** Special markers in the chart — Noble Helper (天乙贵人), Peach Blossom (桃花), Travelling Horse (驿马), Literary Star (文昌) and more — checked both in your natal chart and for whether today triggers them. When one fires, the day gets a specific flavor: good for reaching out, good for going out and getting things done, or good for closing the door and recharging.
- **Zi Wei Dou Shu (紫微斗数)** (full version): a third chart — twelve palaces, major stars, the day's Four Transformations (四化) — mapped to love, money, career and health. It sets the emphasis of the reading rather than moving the total score directly.

Total = zodiac × 45% + BaZi × 55%, on a deliberately gentle scale: most days land in the 60s–70s, extremes are rare, and a low day reads as "take it steady", not an alarm. This is for entertainment and self-observation, not a verdict on your life.

## Privacy

Everything runs locally. Your nickname, birth date, time and place live only in your own device's browser storage; the widget computes offline. No account, no analytics, no server to send anything to. Clear your browser data and it's all gone — that is the entire data policy.

## Languages

Built-in 中文 / English / 日本語 / 한국어 — interface, readings, card meanings and the morning-radio script all follow the language you pick, and the daily line is generated in your language, never forced into Japanese. The radio uses your device's system voice; on iPhone, downloading a high-quality voice under Settings → Accessibility → Spoken Content → Voices makes a real difference.

## For developers

The engine is dependency-free ES modules: `src/bazi.mjs` (four-/three-pillar chart casting), `src/daily.mjs` (daily scores and signals), `src/signals.mjs` (almanac and spirit stars); `index.html` is the complete page with the engine embedded, openable straight from `file://`; `assets/scriptable-widget.js` is the iPhone widget template.

```sh
node test/lite.test.mjs
```

## FAQ

**Is this just a random number in a cute shell?**
No. Refresh as much as you like — the same birth details always give the same score today, and the ⓘ next to the score shows the zodiac/BaZi breakdown. Change the birth date by one day and the whole chart and score change with it.

**I don't know my exact birth time. Is it still worth using?**
Yes. A three-pillar chart is still a real chart with a real score, just less fine-grained. If you find the time later, add it and the chart re-casts itself; nothing else needs redoing.

**Why is part of the page blurred?**
Those four areas — deep reading, birth chart, combination card reading, extra profiles — are the paid full-version features. The blur is honest: underneath is content generated from your chart, so you can see exactly what you'd get.

**Will the radio ever start on its own?**
No. In every version it only speaks when you press play.

**Does it work on Android?**
The page works in any modern browser and can be added to the home screen as a shortcut. The widget is iPhone/Scriptable; the page itself is the full experience on other platforms.

**Can I use it in my own project?**
Yes, under the MIT license. Just keep the license and third-party notices.

## License

MIT, see `LICENSE`. Third-party assets and card artwork are credited in `THIRD_PARTY_NOTICES.md`. For entertainment and self-reflection only.

---

## Sister projects

- **Otterly Daily**: one schedule for two lines — yours and your AI's; you head out, it rosters the AI. Free Lite: [otterly-daily-lite](https://github.com/magnolooo/otterly-daily-lite); full version on Capafy.
- **Otterly Health Lite**: [otterly-health-lite](https://github.com/magnolooo/otterly-health-lite) — an otter body diary: HRV state, sleep score, mood calendar, period countdown.
- Full Otterly Lucky (deep reading, birth chart, combination card readings, multiple profiles), US$4.99 one-time: [Capafy](https://capafy.ai/zh/agent/%E6%AF%8F%E6%97%A5%E8%BF%90%E5%8A%BF-otterly-lucky/2994429779/open)
