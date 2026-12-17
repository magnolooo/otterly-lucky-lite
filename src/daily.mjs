#!/usr/bin/env node
/**
 * daily.mjs — 每日确定性打分（纯 JS，无外部依赖）
 *
 * 输入买家档案与目标日期，内部调用 bazi.mjs 排盘，输出星座分、八字分、
 * 综合分、爱情/金钱/工作/健康四项分、幸运物/色/数字，以及日式一句话的
 * 素材骨架（主题 + 句式编号 + 关键词，不写死成句，成句由模型按
 * references/astrology-rules.md 发挥）。
 *
 * 确定性：所有「随机感」都来自对（生日 + 时辰 + 性别 + 目标日期 + 领域）
 * 的 FNV-1a 哈希，不用 Math.random、不读当前时刻（目标日期缺省时才取
 * 今天）。同一买家同一天多次运行结果逐字段一致；小组件离线自算与
 * Agent 生成必须用同一套种子口径。
 *
 * 星座模型（娱乐化简化，不是专业星历）：
 * - 本命太阳黄经由 bazi.mjs 的太阳视黄经算法按出生日期正午估算；
 *   星座按通行日期界线判定，临界 ±1 天标注 cuspNear。
 * - 当日天象：太阳用同一视黄经算法；月亮与水星/金星/火星/木星/土星
 *   用 J2000 平黄经 + 平均日运动推算（忽略轨道偏心与逆行，误差可达
 *   数度）。只用来算与本命太阳的相位（合/六分/刑/拱/冲，容许度
 *   8–10°）和月亮所在星座的元素互动。规则全文见
 *   references/astrology-rules.md，改常量须同步改文档。
 *
 * 八字模型（娱乐化打分约定，不是命理定论）：
 * - 先以原局五行分布估日主强弱：支持度 = 日主五行占比 + 生我五行占比，
 *   月支当令再修正；分偏弱/中和/偏强三档。
 * - 流日天干十神按「类别 × 强弱档」给分（印/比劫/食伤/财/官杀），
 *   具体十神再微调；流日地支藏干十神加权计入，地支与原局的合/冲/害/
 *   三合另计；流月、流年、当前大运天干十神分别以 0.35 / 0.20 / 0.25
 *   权重叠加。原局缺失的五行被流日补上时小幅加分，过旺再来则小幅扣分。
 * - 四项分在综合分上叠加领域修正：爱情看金星相位与配偶星十神
 *   （女命官杀、男命财星，未知性别取两者均值，这是传统取象约定，
 *   解读时可弱化）、金钱看财星与木星相位、工作看官杀/食伤与
 *   水星/土星相位、健康看月亮相位与地支冲克（仅作生活节奏提示，
 *   不是医疗判断）。
 *
 * 分数标尺：原始分以 66–67 为基准，再把偏离基准的部分放大
 * （星座 ×1.7、八字 ×1.45）后钳制在 35–98，避免每天都挤在 70 分上下。
 * 设计目标是均值约 70、标准差约 6–8、多数日子落在 55–88，
 * 极端高低分稀少但真实存在（见 runDistributionCheck）。
 *
 * 用法（CLI）：
 *   node daily.mjs --date 1990-05-12 --time 10:00 --sex female \
 *     --tz Asia/Shanghai --on 2026-12-17
 *   node daily.mjs --self-check        # 分布自检（合成档案，非真实用户）
 * 用法（模块）：
 *   import { computeDaily } from "./daily.mjs";
 *   const today = computeDaily(
 *     { birthDate: "1990-05-12", birthTime: "10:00", sex: "female",
 *       timezone: "Asia/Shanghai" },
 *     "2026-12-17",
 *   );
 * 档案字段别名：date/birthDate、time/birthTime、sex/gender、
 * tzOffsetHours/timezone（数字偏移、数字字符串或 IANA 时区名均可）。
 * 出生时间省略 = 时辰未知（三柱）；性别省略 = 不排大运、配偶星取均值。
 */

import { computeBazi, solarLongitude, STEMS, BRANCHES, HIDDEN } from "./bazi.mjs";
import * as Astronomy from "./vendor/astronomy-engine.min.js";
import { almanacSignals, shenshaSignals } from "./signals.mjs";
// Lite 版不含紫微层（完整版功能）；紫微不影响分数。
const computeZiwei = () => ({ available: false, reason: "lite" });

/* ---------------- 基础工具 ---------------- */

const mod = (n, m) => ((n % m) + m) % m;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const round1 = (v) => Math.round(v * 10) / 10;

/** FNV-1a 哈希 → [0,1) 确定性伪随机。种子不含姓名等可识别信息。 */
function hash01(seed) {
  let h = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  // 再搅一次，避免相邻种子（只差日期尾数）输出过于接近
  h ^= h >>> 13;
  h = Math.imul(h, 0x5bd1e995);
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

function parseDateStrict(s, label) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(typeof s === "string" ? s : "");
  if (!m) throw new Error(`${label} 须为 YYYY-MM-DD，收到: ${s}`);
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d)
    throw new Error(`${label} 不是有效日期: ${s}`);
  return { y, mo, d, str: s };
}

function parseTimeStrict(s) {
  if (s == null || s === "") return null;
  const m = /^(\d{1,2}):(\d{2})$/.exec(typeof s === "string" ? s : "");
  if (!m) throw new Error(`birthTime 须为 HH:MM 或省略，收到: ${s}`);
  const [h, mi] = [Number(m[1]), Number(m[2])];
  if (h > 23 || mi > 59) throw new Error(`birthTime 超出范围: ${s}`);
  return `${String(h).padStart(2, "0")}:${String(mi).padStart(2, "0")}`;
}

/** IANA 时区在某日期的 UTC 偏移（小时，可含半小时）。 */
function tzOffsetHoursAt(timeZone, y, mo, d) {
  let fmt;
  try {
    fmt = new Intl.DateTimeFormat("en-US", {
      timeZone, hourCycle: "h23",
      year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit",
    });
  } catch {
    throw new Error(`timezone 不是有效 IANA 时区名: ${timeZone}`);
  }
  const utcNoon = Date.UTC(y, mo - 1, d, 12);
  const parts = Object.fromEntries(
    fmt.formatToParts(new Date(utcNoon)).map((p) => [p.type, Number(p.value)]),
  );
  const asUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
  return (asUtc - utcNoon) / 3600000;
}

function resolveTimezone(profile, target) {
  const raw = profile.timezone ?? profile.tzOffsetHours ?? profile.tz ?? 8;
  if (typeof raw === "number" || /^-?\d+(\.\d+)?$/.test(String(raw))) {
    const off = Number(raw);
    if (!Number.isFinite(off) || off < -12 || off > 14)
      throw new Error(`timezone 偏移超出范围: ${raw}`);
    return { label: `UTC${off >= 0 ? "+" : ""}${off}`, offsetHours: off };
  }
  const offsetHours = tzOffsetHoursAt(String(raw), target.y, target.mo, target.d);
  return { label: String(raw), offsetHours };
}

function todayInTimezone(profile) {
  const raw = profile.timezone ?? profile.tzOffsetHours ?? profile.tz ?? 8;
  if (typeof raw === "string" && !/^-?\d+(\.\d+)?$/.test(raw)) {
    try {
      const parts = Object.fromEntries(
        new Intl.DateTimeFormat("en-CA", {
          timeZone: raw, year: "numeric", month: "2-digit", day: "2-digit",
        }).formatToParts(new Date()).map((p) => [p.type, p.value]),
      );
      return `${parts.year}-${parts.month}-${parts.day}`;
    } catch {
      throw new Error(`timezone 不是有效 IANA 时区名: ${raw}`);
    }
  }
  const off = Number(raw);
  const local = new Date(Date.now() + off * 3600000);
  return local.toISOString().slice(0, 10);
}

function normalizeProfile(profile, targetDateStr) {
  if (!profile || typeof profile !== "object")
    throw new Error("profile 须为对象，至少含 birthDate");
  const birth = parseDateStrict(profile.birthDate ?? profile.date, "birthDate");
  if (birth.y < 1900 || birth.y > 2100)
    throw new Error(`出生年份超出支持范围 1900–2100: ${birth.y}`);
  const birthTime = parseTimeStrict(profile.birthTime ?? profile.time);
  let sex = profile.sex ?? profile.gender ?? null;
  if (sex === "f" || sex === "女") sex = "female";
  if (sex === "m" || sex === "男") sex = "male";
  if (sex !== null && sex !== "male" && sex !== "female")
    throw new Error(`sex 须为 male|female 或省略，收到: ${sex}`);
  const target = parseDateStrict(targetDateStr ?? todayInTimezone(profile), "targetDate");
  if (target.str < birth.str) throw new Error("targetDate 早于出生日期");
  if (target.y > 2100) throw new Error(`targetDate 超出支持范围（≤2100）: ${target.str}`);
  const tz = resolveTimezone(profile, target);
  return { birth, birthTime, sex, target, tz };
}

/* ---------------- 星座（简化模型，规则见 references/astrology-rules.md） ---------------- */

export const SIGNS = [
  { id: "aries", zh: "白羊座", en: "Aries", ja: "牡羊座", element: "火", modality: "开创", from: [3, 21] },
  { id: "taurus", zh: "金牛座", en: "Taurus", ja: "牡牛座", element: "土", modality: "固定", from: [4, 20] },
  { id: "gemini", zh: "双子座", en: "Gemini", ja: "双子座", element: "风", modality: "变动", from: [5, 21] },
  { id: "cancer", zh: "巨蟹座", en: "Cancer", ja: "蟹座", element: "水", modality: "开创", from: [6, 21] },
  { id: "leo", zh: "狮子座", en: "Leo", ja: "獅子座", element: "火", modality: "固定", from: [7, 23] },
  { id: "virgo", zh: "处女座", en: "Virgo", ja: "乙女座", element: "土", modality: "变动", from: [8, 23] },
  { id: "libra", zh: "天秤座", en: "Libra", ja: "天秤座", element: "风", modality: "开创", from: [9, 23] },
  { id: "scorpio", zh: "天蝎座", en: "Scorpio", ja: "蠍座", element: "水", modality: "固定", from: [10, 23] },
  { id: "sagittarius", zh: "射手座", en: "Sagittarius", ja: "射手座", element: "火", modality: "变动", from: [11, 22] },
  { id: "capricorn", zh: "摩羯座", en: "Capricorn", ja: "山羊座", element: "土", modality: "开创", from: [12, 22] },
  { id: "aquarius", zh: "水瓶座", en: "Aquarius", ja: "水瓶座", element: "风", modality: "固定", from: [1, 20] },
  { id: "pisces", zh: "双鱼座", en: "Pisces", ja: "魚座", element: "水", modality: "变动", from: [2, 19] },
];

/** 由出生月日推星座（通行日期界线）。返回 SIGNS 条目 + 是否临界。 */
export function zodiacSign(month, day) {
  if (!Number.isInteger(month) || month < 1 || month > 12 ||
      !Number.isInteger(day) || day < 1 || day > 31)
    throw new Error(`zodiacSign 参数无效: month=${month}, day=${day}`);
  const md = month * 100 + day;
  // 以摩羯座跨年为起点顺序扫描
  const ordered = [...SIGNS].sort((a, b) => (a.from[0] * 100 + a.from[1]) - (b.from[0] * 100 + b.from[1]));
  let sign = ordered[ordered.length - 1]; // 1/1–1/19 属摩羯
  for (const s of ordered) if (md >= s.from[0] * 100 + s.from[1]) sign = s;
  const cuspNear = ordered.some((s) => {
    const start = Date.UTC(2001, s.from[0] - 1, s.from[1]);
    const cur = Date.UTC(2001, month - 1, day);
    return Math.abs(cur - start) <= 86400000;
  });
  return { ...sign, cuspNear };
}

const signOfLongitude = (lon) => SIGNS[Math.floor(mod(lon, 360) / 30)];

const ASPECTS = [
  { angle: 0, name: "合相", value: 1.0 },
  { angle: 60, name: "六分相", value: 0.7 },
  { angle: 90, name: "刑相", value: -0.9 },
  { angle: 120, name: "拱相", value: 1.0 },
  { angle: 180, name: "冲相", value: -0.8 },
];

function aspectContribution(transitLon, natalLon, orb) {
  let sep = Math.abs(mod(transitLon - natalLon, 360));
  if (sep > 180) sep = 360 - sep;
  let best = null;
  for (const a of ASPECTS) {
    const diff = Math.abs(sep - a.angle);
    if (diff <= orb) {
      const strength = a.value * (1 - diff / orb);
      if (!best || Math.abs(strength) > Math.abs(best.strength))
        best = { name: a.name, strength, separation: round1(sep) };
    }
  }
  return best;
}

const ELEMENT_HARMONY = { 火: "风", 风: "火", 土: "水", 水: "土" };
const ELEMENT_CLASH = { 火: "水", 水: "火", 土: "风", 风: "土" };

function elementInteraction(natalEl, transitEl) {
  if (natalEl === transitEl) return 2.5;
  if (ELEMENT_HARMONY[natalEl] === transitEl) return 2.0;
  if (ELEMENT_CLASH[natalEl] === transitEl) return -2.0;
  return 0.5;
}

// 精确星历：Astronomy Engine（MIT, Don Cross）vendored min 文件，
// 日月行星黄经精度约 ±1 角分。逆行以黄经日差分判定，换座以
// 与昨日正午所在星座比较判定。规则见 references/astrology-rules.md。
const SKY_BODIES = [
  { id: "sun", zh: "太阳", body: "Sun", weight: 1.0, orb: 10 },
  { id: "moon", zh: "月亮", body: "Moon", weight: 1.2, orb: 10 },
  { id: "mercury", zh: "水星", body: "Mercury", weight: 0.6, orb: 8 },
  { id: "venus", zh: "金星", body: "Venus", weight: 0.8, orb: 8 },
  { id: "mars", zh: "火星", body: "Mars", weight: 0.7, orb: 8 },
  { id: "jupiter", zh: "木星", body: "Jupiter", weight: 0.5, orb: 8 },
  { id: "saturn", zh: "土星", body: "Saturn", weight: 0.5, orb: 8 },
];

function bodyLongitude(body, date) {
  if (body === "Sun") return Astronomy.SunPosition(date).elon;
  if (body === "Moon") return Astronomy.EclipticGeoMoon(date).lon;
  return Astronomy.EclipticLongitude(body, date);
}

const MOON_PHASES = [
  [22.5, "新月"], [67.5, "娥眉月"], [112.5, "上弦月"], [157.5, "盈凸月"],
  [202.5, "满月"], [247.5, "亏凸月"], [292.5, "下弦月"], [337.5, "残月"],
  [360, "新月"],
];

function computeSky(natalSunLon, target, tzOffsetHours) {
  // 目标日当地正午的天象（避免午夜边界歧义）
  const noonUtcMs = Date.UTC(target.y, target.mo - 1, target.d, 12) - tzOffsetHours * 3600000;
  const noon = new Date(noonUtcMs);
  const prevNoon = new Date(noonUtcMs - 86400000);
  const nextNoon = new Date(noonUtcMs + 86400000);
  const events = [];
  const bodies = SKY_BODIES.map((b) => {
    const lon = mod(bodyLongitude(b.body, noon), 360);
    const prevLon = mod(bodyLongitude(b.body, prevNoon), 360);
    const nextLon = mod(bodyLongitude(b.body, nextNoon), 360);
    const dailyMotion = ((nextLon - prevLon + 540) % 360) - 180;
    const retrograde = b.id !== "sun" && b.id !== "moon" && dailyMotion < 0;
    const sign = signOfLongitude(lon);
    const prevSign = signOfLongitude(prevLon);
    if (prevSign.id !== sign.id && b.id !== "moon")
      events.push({ type: "ingress", body: b.id, zh: b.zh, from: prevSign.zh, to: sign.zh,
        note: `${b.zh}今日进入${sign.zh}` });
    if (retrograde && b.id === "mercury")
      events.push({ type: "retrograde", body: b.id, zh: b.zh, note: "水星逆行中，沟通与行程多留备份" });
    const aspect = aspectContribution(lon, natalSunLon, b.orb);
    return {
      id: b.id, zh: b.zh,
      longitude: round1(lon),
      sign: sign.zh, signId: sign.id, element: sign.element,
      retrograde,
      aspectToNatalSun: aspect ? aspect.name : null,
      contribution: aspect ? round1(b.weight * aspect.strength * 3) : 0,
    };
  });
  const phaseAngle = Astronomy.MoonPhase(noon);
  const moonPhase = {
    angle: round1(phaseAngle),
    nameZh: MOON_PHASES.find(([limit]) => phaseAngle < limit)[1],
    illuminationPct: Math.round((1 - Math.cos(phaseAngle * Math.PI / 180)) / 2 * 100),
  };
  if (moonPhase.nameZh === "满月" || moonPhase.nameZh === "新月")
    events.push({ type: "moonPhase", zh: moonPhase.nameZh, note: `今日${moonPhase.nameZh}前后，情绪与睡眠多照顾` });
  return { bodies, moonPhase, events };
}

/* ---------------- 八字打分 ---------------- */

const STEM_ELEMENT = ["木", "木", "火", "火", "土", "土", "金", "金", "水", "水"];
const BRANCH_ELEMENT = ["水", "土", "木", "木", "土", "火", "火", "土", "金", "金", "土", "水"];
const SHENG = { 木: "火", 火: "土", 土: "金", 金: "水", 水: "木" }; // 我生
const KE = { 木: "土", 土: "水", 水: "火", 火: "金", 金: "木" };     // 我克
const GENERATED_BY = Object.fromEntries(Object.entries(SHENG).map(([k, v]) => [v, k])); // 生我

const TEN_GOD_CATEGORY = {
  正印: "resource", 偏印: "resource",
  比肩: "peer", 劫财: "peer",
  食神: "output", 伤官: "output",
  正财: "wealth", 偏财: "wealth",
  正官: "officer", 七杀: "officer",
};
const CATEGORY_ZH = { resource: "印", peer: "比劫", output: "食伤", wealth: "财", officer: "官杀" };
// 类别基础分 × 日主强弱档（娱乐化约定）：偏弱喜生扶、偏强喜泄耗克、中和皆可
const CATEGORY_SCORE = {
  weak:     { resource: 7, peer: 6, output: -1, wealth: -4, officer: -5 },
  balanced: { resource: 4, peer: 3, output: 5, wealth: 5, officer: 4 },
  strong:   { resource: -2, peer: -3, output: 7, wealth: 6, officer: 5 },
};
// 具体十神微调（正偏之别）
const TEN_GOD_TWEAK = {
  正印: 1, 偏印: -1, 比肩: 1, 劫财: -2, 食神: 1,
  伤官: -1, 正财: 1, 偏财: 0, 正官: 1, 七杀: -2,
};

function tenGodScore(tenGod, strengthClass) {
  const cat = TEN_GOD_CATEGORY[tenGod];
  if (!cat) return 0;
  return CATEGORY_SCORE[strengthClass][cat] + (TEN_GOD_TWEAK[tenGod] ?? 0);
}

const LIU_HE = { 子: "丑", 丑: "子", 寅: "亥", 亥: "寅", 卯: "戌", 戌: "卯", 辰: "酉", 酉: "辰", 巳: "申", 申: "巳", 午: "未", 未: "午" };
const LIU_HAI = { 子: "未", 未: "子", 丑: "午", 午: "丑", 寅: "巳", 巳: "寅", 卯: "辰", 辰: "卯", 申: "亥", 亥: "申", 酉: "戌", 戌: "酉" };
const SAN_HE = [["申", "子", "辰"], ["亥", "卯", "未"], ["寅", "午", "戌"], ["巳", "酉", "丑"]];

/** 流日地支与原局地支关系分（日支权重最高）。 */
function branchRelationScore(flowBranch, natalPillars) {
  let score = 0;
  const notes = [];
  natalPillars.forEach((p) => {
    const isDay = p.label === "日柱";
    const w = isDay ? 1 : 0.4;
    if (LIU_HE[flowBranch] === p.branch) { score += 3 * w; notes.push(`流日${flowBranch}与${p.label}${p.branch}六合`); }
    else if (Math.abs(BRANCHES.indexOf(flowBranch) - BRANCHES.indexOf(p.branch)) === 6) {
      score -= 4 * w; notes.push(`流日${flowBranch}冲${p.label}${p.branch}`);
    } else if (LIU_HAI[flowBranch] === p.branch) { score -= 2 * w; notes.push(`流日${flowBranch}与${p.label}${p.branch}相害`); }
  });
  const natalBranches = natalPillars.map((p) => p.branch);
  for (const triad of SAN_HE) {
    if (triad.includes(flowBranch) && triad.every((b) => b === flowBranch || natalBranches.includes(b))) {
      score += 3; notes.push(`流日${flowBranch}与原局成三合${triad.join("")}局`);
    }
  }
  return { score: round1(score), notes };
}

function dayMasterStrength(chart) {
  const dmEl = chart.dayMaster.element;
  const pct = Object.fromEntries(chart.elements.map((e) => [e.element, e.percent]));
  let support = (pct[dmEl] ?? 0) + (pct[GENERATED_BY[dmEl]] ?? 0);
  // 月令修正：月支本气生扶日主则更强，克泄则更弱
  const monthBranchEl = chart.pillars[1].branchElement;
  if (monthBranchEl === dmEl || SHENG[monthBranchEl] === dmEl) support += 6;
  else if (KE[monthBranchEl] === dmEl) support -= 6;
  const cls = support < 36 ? "weak" : support > 50 ? "strong" : "balanced";
  return { support: Math.round(support), class: cls, classZh: { weak: "偏弱", balanced: "中和", strong: "偏强" }[cls], percents: pct };
}

/* ---------------- 幸运物 / 一句话骨架 ---------------- */

// 幸运色按「喜用方向」五行分池（自写日常色名）
const LUCKY_COLORS = {
  木: ["嫩芽绿", "薄荷青", "松针绿", "青柠黄绿"],
  火: ["珊瑚粉", "暖橘", "砖红", "蜜桃粉"],
  土: ["奶茶棕", "燕麦米", "焦糖色", "陶土黄"],
  金: ["珍珠白", "香槟金", "雾银灰", "奶油黄"],
  水: ["雾霾蓝", "深海蓝", "冰川青", "墨蓝"],
};
const LUCKY_DIRECTION = { 木: "东", 火: "南", 土: "中宫（桌面中央）", 金: "西", 水: "北" };

// 幸运物池：日常小物，自写清单；按主题分池，主题由当日格局决定
const LUCKY_ITEMS = {
  rest: ["温水杯", "柔软毛巾", "蒸汽眼罩", "小靠枕", "无香护手霜", "棉质袜子"],
  learn: ["便签本", "圆珠笔", "书签", "荧光笔", "小笔记本", "词卡"],
  connect: ["明信片", "贴纸", "小糖果", "发圈", "钥匙扣", "手写便条"],
  express: ["彩色铅笔", "拍立得相纸", "耳机", "小画本", "口红", "帆布袋"],
  practical: ["零钱包", "购物袋", "水杯", "雨伞", "纸巾包", "手机支架"],
  organize: ["文件夹", "回形针", "桌面收纳盒", "日程本", "标签贴", "充电线"],
  love: ["小花束", "香氛卡", "丝巾", "草莓糖", "心形贴纸", "暖手宝"],
  money: ["硬币包", "记账本", "金色书签", "小算盘挂件", "存钱罐贴纸", "发票夹"],
  work: ["钢笔", "鼠标垫", "便利贴", "保温杯", "工牌挂绳", "蓝光眼镜"],
  health: ["弹力带", "水壶", "苹果", "薄荷糖", "计步手环", "瑜伽垫巾"],
};
const THEME_ZH = {
  rest: "休整充电", learn: "学习吸收", connect: "人际连接", express: "表达创作",
  practical: "务实推进", organize: "整理秩序", love: "情感温度",
  money: "财务手感", work: "工作节奏", health: "身体照顾",
};
const CATEGORY_THEME = { resource: "learn", peer: "connect", output: "express", wealth: "practical", officer: "organize" };

/* ---------------- 主入口 ---------------- */

/**
 * computeDaily(profile, targetDate?)
 * profile: { birthDate, birthTime?, sex?, timezone? }（别名见文件头）
 * targetDate: "YYYY-MM-DD"，省略 = 档案时区的今天。
 */
export function computeDaily(profile, targetDate, options = {}) {
  const { birth, birthTime, sex, target, tz } = normalizeProfile(profile, targetDate);
  const seedBase = `${birth.str}|${birthTime ?? "unknown"}|${sex ?? "unknown"}|${target.str}`;
  const jitter = (domain, amp) => (hash01(`${seedBase}|${domain}`) * 2 - 1) * amp;

  const chart = computeBazi({
    date: birth.str,
    time: birthTime ?? undefined,
    sex: sex ?? undefined,
    tzOffsetHours: tz.offsetHours,
    on: target.str,
  });

  /* --- 星座分 --- */
  const sign = zodiacSign(birth.mo, birth.d);
  const natalSunLon = solarLongitude(
    new Date(Date.UTC(birth.y, birth.mo - 1, birth.d, 12) - tz.offsetHours * 3600000),
  );
  const skyData = computeSky(natalSunLon, target, tz.offsetHours);
  const sky = skyData.bodies;
  const byId = Object.fromEntries(sky.map((b) => [b.id, b]));
  const aspectSum = sky.reduce((a, b) => a + b.contribution, 0);
  const moonElementScore = elementInteraction(sign.element, byId.moon.element);
  const sunElementScore = elementInteraction(sign.element, byId.sun.element) * 0.6;
  // 生日季：流年太阳回到本命位置附近（±6°）小幅加分
  let sunReturn = Math.abs(mod(byId.sun.longitude - natalSunLon, 360));
  if (sunReturn > 180) sunReturn = 360 - sunReturn;
  const birthdayBonus = sunReturn <= 6 ? 3 : 0;
  const zodiacRaw = 67 + aspectSum + moonElementScore + sunElementScore + birthdayBonus + jitter("zodiac", 4);
  const zodiacScore = Math.round(clamp(66 + (zodiacRaw - 67) * 1.7, 35, 98));

  /* --- 八字分 --- */
  const strength = dayMasterStrength(chart);
  const flow = chart.flow;
  const flowDayStem = flow.day.ganzhi[0];
  const flowDayBranch = flow.day.ganzhi[1];
  const dayStemPart = tenGodScore(flow.day.stemTenGod, strength.class);
  const hiddenWeights = [0.6, 0.3, 0.1];
  const dayBranchPart = (HIDDEN[flowDayBranch] ?? []).reduce((sum, h, i) => {
    const stemIdx = STEMS.indexOf(h);
    const dmIdx = STEMS.indexOf(chart.dayMaster.stem);
    // 十神由 bazi.mjs 的口径复算：同五行/生克 + 阴阳
    const dmEl = STEM_ELEMENT[dmIdx], el = STEM_ELEMENT[stemIdx];
    const same = dmIdx % 2 === stemIdx % 2;
    const god = el === dmEl ? (same ? "比肩" : "劫财")
      : SHENG[dmEl] === el ? (same ? "食神" : "伤官")
      : KE[dmEl] === el ? (same ? "偏财" : "正财")
      : KE[el] === dmEl ? (same ? "七杀" : "正官")
      : (same ? "偏印" : "正印");
    return sum + tenGodScore(god, strength.class) * (hiddenWeights[i] ?? 0.1);
  }, 0) * 0.55;
  const monthPart = tenGodScore(flow.month.stemTenGod, strength.class) * 0.35;
  const yearPart = tenGodScore(flow.year.stemTenGod, strength.class) * 0.2;
  const dayunPart = flow.currentDayun
    ? tenGodScore(flow.currentDayun.stemTenGod, strength.class) * 0.25 : 0;
  const relation = branchRelationScore(flowDayBranch, chart.pillars);
  // 五行补缺/过旺：流日干支五行在原局占比
  let elementBalancePart = 0;
  for (const el of [STEM_ELEMENT[STEMS.indexOf(flowDayStem)], BRANCH_ELEMENT[BRANCHES.indexOf(flowDayBranch)]]) {
    const pct = strength.percents[el] ?? 0;
    if (pct <= 10) elementBalancePart += 1.5;
    else if (pct >= 32) elementBalancePart -= 1.5;
  }
  const baziRaw = 66 + dayStemPart + dayBranchPart + monthPart + yearPart + dayunPart
    + relation.score + elementBalancePart + jitter("bazi", 3);
  const baziScore = Math.round(clamp(62.5 + (baziRaw - 66) * 1.45, 35, 98));

  const combinedScore = Math.round(clamp(zodiacScore * 0.45 + baziScore * 0.55, 35, 98));

  /* --- 四项分 --- */
  const cat = (tg) => TEN_GOD_CATEGORY[tg];
  const flowCats = [cat(flow.day.stemTenGod), cat(flow.month.stemTenGod)];
  const catBonus = (c, pts) => (flowCats[0] === c ? pts : flowCats[1] === c ? pts * 0.5 : 0);
  const partnerCat = sex === "female" ? "officer" : sex === "male" ? "wealth" : null;
  const loveBazi = partnerCat
    ? catBonus(partnerCat, 5)
    : (catBonus("officer", 5) + catBonus("wealth", 5)) / 2;
  const domainRaw = {
    love: combinedScore + byId.venus.contribution * 1.6 + loveBazi + jitter("love", 6),
    money: combinedScore + byId.jupiter.contribution * 1.6 + catBonus("wealth", 6) + jitter("money", 6),
    work: combinedScore + (byId.mercury.contribution + byId.saturn.contribution) * 1.2
      + catBonus("officer", 5) + catBonus("output", 4) + jitter("work", 6),
    health: combinedScore + byId.moon.contribution * 1.4
      + (relation.score < 0 ? relation.score * 0.8 : relation.score * 0.3)
      + catBonus("resource", 4) + jitter("health", 6),
  };
  const domains = Object.fromEntries(
    Object.entries(domainRaw).map(([k, v]) => [k, Math.round(clamp(v, 35, 98))]),
  );

  /* --- 主题、幸运物、一句话骨架 --- */
  const domainEntries = Object.entries(domains);
  const weakest = domainEntries.reduce((a, b) => (b[1] < a[1] ? b : a));
  const strongest = domainEntries.reduce((a, b) => (b[1] > a[1] ? b : a));
  let theme;
  if (weakest[1] < 55) theme = weakest[0] === "health" ? "health" : "rest";
  else if (strongest[1] >= 82) theme = strongest[0];
  else theme = CATEGORY_THEME[cat(flow.day.stemTenGod)] ?? "practical";

  // 喜用方向五行：偏弱取生我、偏强取我生、中和取原局最缺
  const dmEl = chart.dayMaster.element;
  const favoredElement = strength.class === "weak" ? GENERATED_BY[dmEl]
    : strength.class === "strong" ? SHENG[dmEl]
    : Object.entries(strength.percents).sort((a, b) => a[1] - b[1])[0][0];
  const pick = (pool, domain) => pool[Math.floor(hash01(`${seedBase}|${domain}`) * pool.length) % pool.length];
  const lucky = {
    item: pick(LUCKY_ITEMS[theme], "luckyItem"),
    color: pick(LUCKY_COLORS[favoredElement], "luckyColor"),
    number: 1 + Math.floor(hash01(`${seedBase}|luckyNumber`) * 99),
    direction: LUCKY_DIRECTION[favoredElement],
    favoredElement,
  };

  const oneLiner = {
    theme,
    themeZh: THEME_ZH[theme],
    patternId: 1 + Math.floor(hash01(`${seedBase}|pattern`) * 12),
    tone: combinedScore >= 80 ? "bright" : combinedScore >= 65 ? "steady" : "gentle",
    keywords: [
      THEME_ZH[theme],
      `${byId.moon.sign}月亮的${byId.moon.element}元素`,
      `流日${flow.day.ganzhi}·${flow.day.stemTenGod}`,
    ],
    slots: {
      timing: pick(["morning", "afternoon", "evening"], "timing"),
      object: lucky.item,
      color: lucky.color,
    },
    instruction:
      "按 references/astrology-rules.md 中 patternId 对应句式骨架写一句日式提醒" +
      "（可选日语+译文），填入 slots，不照抄外部运势文案，不作绝对化断言。",
  };

  const almanac = almanacSignals(flow.month.ganzhi, flow.day.ganzhi);
  const ziwei = options.ziwei === false
    ? { available: false, reason: "本次计算跳过紫微层" }
    : computeZiwei({ birthDate: birth.str, birthTime, sex }, target.str);
  const shensha = shenshaSignals(chart.pillars, flow.day.ganzhi);
  const content = null; // Lite 版不含深读内容骨架（完整版功能）

  return {
    date: target.str,
    timezone: tz.label,
    zodiac: {
      sign: sign.zh, signId: sign.id, signEn: sign.en, signJa: sign.ja,
      element: sign.element, modality: sign.modality,
      cuspNear: sign.cuspNear,
      ...(sign.cuspNear ? { cuspNote: "生日临近星座交界，不同历法界线可能差一天，本产品按固定日期界线判定" } : {}),
      score: zodiacScore,
    },
    sky: {
      model: "天文模型现算黄经（约±1角分）；相位与打分口径为娱乐化约定",
      bodies: sky,
      moonPhase: skyData.moonPhase,
      events: skyData.events,
    },
    almanac,
    shensha,
    ziwei,
    content,
    bazi: {
      score: baziScore,
      pillars: chart.pillars.map((p) => p.ganzhi),
      pillarCount: chart.pillarCount,
      ...(chart.note ? { note: chart.note } : {}),
      dayMaster: chart.dayMaster,
      strength: { class: strength.class, classZh: strength.classZh, support: strength.support },
      elements: chart.elements,
      flow: {
        year: flow.year, month: flow.month, day: flow.day,
        currentDayun: flow.currentDayun,
      },
      scoreParts: {
        dayStem: round1(dayStemPart),
        dayBranchHidden: round1(dayBranchPart),
        monthStem: round1(monthPart),
        yearStem: round1(yearPart),
        dayunStem: round1(dayunPart),
        branchRelations: relation.score,
        elementBalance: round1(elementBalancePart),
      },
      relationNotes: relation.notes,
    },
    scores: { zodiac: zodiacScore, bazi: baziScore, combined: combinedScore, ...domains },
    lucky,
    oneLiner,
    disclaimer: "分数与解读为娱乐与自我反思用途的简化模型，不是专业命理/星历结论，不作医疗、法律或投资建议。",
  };
}

/* ---------------- 分布自检 ---------------- */

/**
 * 合成档案分布自检：网格化出生日期（覆盖十二星座与不同日主）× 全年抽样日期，
 * 统计综合分均值/标准差/分位数/极端占比。档案为合成数据，非真实用户。
 */
export function runDistributionCheck({ profileCount = 96, dayCount = 52 } = {}) {
  const scores = [];
  const zodiacScores = [];
  const baziScores = [];
  for (let i = 0; i < profileCount; i++) {
    const birthYear = 1965 + (i % 45);
    const birthMonth = 1 + (i % 12);
    const birthDay = 1 + ((i * 7) % 28);
    const profile = {
      birthDate: `${birthYear}-${String(birthMonth).padStart(2, "0")}-${String(birthDay).padStart(2, "0")}`,
      birthTime: i % 4 === 0 ? undefined : `${String((i * 5) % 24).padStart(2, "0")}:00`,
      sex: i % 2 === 0 ? "female" : "male",
      timezone: "Asia/Shanghai",
    };
    for (let j = 0; j < dayCount; j++) {
      const date = new Date(Date.UTC(2026, 0, 1) + j * 7 * 86400000);
      const r = computeDaily(profile, date.toISOString().slice(0, 10), { ziwei: false });
      scores.push(r.scores.combined);
      zodiacScores.push(r.scores.zodiac);
      baziScores.push(r.scores.bazi);
    }
  }
  const stats = (arr) => {
    const sorted = [...arr].sort((a, b) => a - b);
    const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
    const sd = Math.sqrt(arr.reduce((a, b) => a + (b - mean) ** 2, 0) / arr.length);
    const pct = (p) => sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))];
    return {
      n: arr.length,
      mean: round1(mean), sd: round1(sd),
      min: sorted[0], max: sorted[sorted.length - 1],
      p5: pct(0.05), p25: pct(0.25), median: pct(0.5), p75: pct(0.75), p95: pct(0.95),
      below50Pct: round1((arr.filter((v) => v < 50).length / arr.length) * 100),
      above90Pct: round1((arr.filter((v) => v > 90).length / arr.length) * 100),
    };
  };
  return { combined: stats(scores), zodiac: stats(zodiacScores), bazi: stats(baziScores) };
}

/* ---------------- CLI ---------------- */

function main(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--self-check") args.selfCheck = true;
    else if (a.startsWith("--")) args[a.slice(2)] = argv[++i];
  }
  if (args.selfCheck) {
    console.log(JSON.stringify(runDistributionCheck(), null, 2));
    return;
  }
  if (!args.date) {
    console.error("用法: node daily.mjs --date YYYY-MM-DD [--time HH:MM] [--sex male|female] [--tz Asia/Shanghai|8] [--on YYYY-MM-DD]");
    console.error("     node daily.mjs --self-check");
    process.exit(2);
  }
  const result = computeDaily(
    { birthDate: args.date, birthTime: args.time, sex: args.sex, timezone: args.tz },
    args.on,
  );
  console.log(JSON.stringify(result, null, 2));
}

if (import.meta.url === `file://${process.argv[1]}`) main(process.argv.slice(2));
