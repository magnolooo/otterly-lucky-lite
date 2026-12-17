#!/usr/bin/env node
/**
 * bazi.mjs — 通用八字排盘（纯 JS，无外部依赖，买家 Agent 本地可跑）
 *
 * 口径（固定，建档时向用户明示）：
 * 1. 年柱以立春交节时刻为界，月柱以十二「节」交节时刻为界（寅月起于立春，
 *    卯月起于惊蛰，余类推；小寒起丑月）。不是元旦、不是农历正月初一。
 * 2. 子时口径：23:00 子初换日。23:00–23:59 出生，日柱按次日、时柱为次日子时
 *    （时干由次日日干五鼠遁）。与「晚子时日柱不变、时干另起」的口径不同：
 *    该口径下 23 点多出生的人日柱比本脚本早一天、时干也不同。两种口径都有
 *    流派使用，本产品固定用子初换日，解读时不得混用。
 * 3. 节气时刻由太阳视黄经天文算法现算（见 solarLongitude），不查表。
 *    算法为 Paul Schlyter《How to compute planetary positions》的太阳轨道根数
 *    低精度模型；与天文台公布时刻对照误差在数分钟量级
 *    （测试中以 2024/2025 立春公布时刻验证，容差 10 分钟）。出生时刻距交节
 *    不足约 15 分钟时，年/月柱存在口径风险，输出会给出 nearTermBoundary 标记。
 *    适用年份：1900–2100（超出范围抛错，避免给未经核对的答案）。
 * 4. 真太阳时默认关。开启时按出生地经度与时区中央经线差（每度 4 分钟）
 *    加均时差近似修正出生钟表时间，再排盘；修正量在输出中明示。
 *    均时差用 NOAA 近似公式，误差约 ±1 分钟量级。
 * 5. 大运：阳年男、阴年女顺排；阴年男、阳年女逆排。自月柱起顺/逆行。
 *    起运年龄 = 出生时刻到下一個（顺）或上一個（逆）「节」的天数 ÷ 3
 *    （三天折一年）。各流派在余数折月、按时辰折算上有差异，起运年龄是
 *    近似值（±数月），输出标注 uncertainty。无出生时辰时以正午估算。
 * 6. 五行分布权重：天干各 1，地支藏干本气 1、中气 0.5、余气 0.3。
 *    这是展示用约定权重，不是命理定论。
 *
 * 用法（CLI）：
 *   node bazi.mjs --date 1990-05-12 --time 10:00 --sex female --tz 8 --on 2026-12-17
 *   --time 可省略（未知时辰→三柱）；--sex male|female（省略则不排大运）；
 *   --tz 时区偏移小时数（默认 8）；--longitude 出生地经度（给了才启用真太阳时，
 *   或加 --true-solar 并给经度）；--on 指定日期看流年/流月/流日（默认今天）。
 * 输出 JSON 到 stdout。
 *
 * 用法（模块）：
 *   import { computeBazi } from "./bazi.mjs";
 *   const chart = computeBazi({ date:"1990-05-12", time:"10:00", sex:"female",
 *                               tzOffsetHours:8, on:"2026-12-17" });
 */

export const STEMS = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"];
export const BRANCHES = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"];
const STEM_ELEMENT = ["木", "木", "火", "火", "土", "土", "金", "金", "水", "水"];
const BRANCH_ELEMENT = ["水", "土", "木", "木", "土", "火", "火", "土", "金", "金", "土", "水"];
// 地支藏干（本气在前）
export const HIDDEN = {
  子: ["癸"], 丑: ["己", "癸", "辛"], 寅: ["甲", "丙", "戊"], 卯: ["乙"],
  辰: ["戊", "乙", "癸"], 巳: ["丙", "戊", "庚"], 午: ["丁", "己"], 未: ["己", "丁", "乙"],
  申: ["庚", "壬", "戊"], 酉: ["辛"], 戌: ["戊", "辛", "丁"], 亥: ["壬", "甲"],
};
const ELEMENTS = ["木", "火", "土", "金", "水"];
const SHENG = { 木: "火", 火: "土", 土: "金", 金: "水", 水: "木" }; // 我生
const KE = { 木: "土", 土: "水", 水: "火", 火: "金", 金: "木" };     // 我克

const mod = (n, m) => ((n % m) + m) % m;
const rad = (deg) => (deg * Math.PI) / 180;
const deg = (r) => (r * 180) / Math.PI;
const norm360 = (d) => mod(d, 360);

/* ---------------- 天文：太阳视黄经与节气时刻 ---------------- */

/**
 * 太阳视黄经（度）。Schlyter 低精度太阳模型：
 * 轨道根数（w 近日点黄经、e 离心率、M 平近点角）随日数 d 线性变化，
 * 解偏近点角得真近点角，真黄经 = 真近点角 + w；再按 Meeus《天文算法》
 * 第 25 章近似式修正为视黄经：λ = 真黄经 − 0.00569° − 0.00478°·sin(125.04°
 * − 1934.136°·T)，T 为距 J2000 的儒略世纪数。d 为距 2000-01-00.0
 * （即 1999-12-31 00:00 UTC）的天数。与 2023–2026 年公布节气时刻对照，
 * 该模型交节时刻误差在约 ±10 分钟内（见 bazi.test.mjs）。
 */
export function solarLongitude(dateUtc) {
  const d = dateUtc.getTime() / 86400000 - 10956; // 1999-12-31T00:00Z 的 epoch 天数 = 10956（2000-01-01 为 10957）
  const w = 282.9404 + 4.70935e-5 * d;
  const e = 0.016709 - 1.151e-9 * d;
  const M = norm360(356.047 + 0.9856002585 * d);
  const Mr = rad(M);
  // 偏近点角（Schlyter 近似式，度）
  const E = M + deg(e * Math.sin(Mr) * (1 + e * Math.cos(Mr)));
  const Er = rad(E);
  const xv = Math.cos(Er) - e;
  const yv = Math.sin(Er) * Math.sqrt(1 - e * e);
  const v = deg(Math.atan2(yv, xv));
  const T = (d - 1.5) / 36525; // 距 J2000.0（2000-01-01 12:00 UTC）的儒略世纪
  return norm360(v + w - 0.00569 - 0.00478 * Math.sin(rad(125.04 - 1934.136 * T)));
}

// 二十四节气：名称、太阳视黄经、近似公历日期（仅作求解初值）
export const SOLAR_TERMS = [
  { name: "小寒", lon: 285, month: 1, day: 6, jie: true, monthBranch: "丑" },
  { name: "大寒", lon: 300, month: 1, day: 20, jie: false },
  { name: "立春", lon: 315, month: 2, day: 4, jie: true, monthBranch: "寅" },
  { name: "雨水", lon: 330, month: 2, day: 19, jie: false },
  { name: "惊蛰", lon: 345, month: 3, day: 6, jie: true, monthBranch: "卯" },
  { name: "春分", lon: 0, month: 3, day: 20, jie: false },
  { name: "清明", lon: 15, month: 4, day: 5, jie: true, monthBranch: "辰" },
  { name: "谷雨", lon: 30, month: 4, day: 20, jie: false },
  { name: "立夏", lon: 45, month: 5, day: 6, jie: true, monthBranch: "巳" },
  { name: "小满", lon: 60, month: 5, day: 21, jie: false },
  { name: "芒种", lon: 75, month: 6, day: 6, jie: true, monthBranch: "午" },
  { name: "夏至", lon: 90, month: 6, day: 21, jie: false },
  { name: "小暑", lon: 105, month: 7, day: 7, jie: true, monthBranch: "未" },
  { name: "大暑", lon: 120, month: 7, day: 23, jie: false },
  { name: "立秋", lon: 135, month: 8, day: 8, jie: true, monthBranch: "申" },
  { name: "处暑", lon: 150, month: 8, day: 23, jie: false },
  { name: "白露", lon: 165, month: 9, day: 8, jie: true, monthBranch: "酉" },
  { name: "秋分", lon: 180, month: 9, day: 23, jie: false },
  { name: "寒露", lon: 195, month: 10, day: 8, jie: true, monthBranch: "戌" },
  { name: "霜降", lon: 210, month: 10, day: 23, jie: false },
  { name: "立冬", lon: 225, month: 11, day: 7, jie: true, monthBranch: "亥" },
  { name: "小雪", lon: 240, month: 11, day: 22, jie: false },
  { name: "大雪", lon: 255, month: 12, day: 7, jie: true, monthBranch: "子" },
  { name: "冬至", lon: 270, month: 12, day: 22, jie: false },
];

/** 某年某节气的交节时刻（UTC Date）。二分求解太阳视黄经 = 目标黄经。 */
export function solarTermInstant(year, termName) {
  const term = SOLAR_TERMS.find((t) => t.name === termName);
  if (!term) throw new Error(`未知节气: ${termName}`);
  let lo = Date.UTC(year, term.month - 1, term.day) - 3 * 86400000;
  let hi = Date.UTC(year, term.month - 1, term.day) + 3 * 86400000;
  const diff = (ms) => {
    let x = solarLongitude(new Date(ms)) - term.lon;
    if (x > 180) x -= 360;
    if (x < -180) x += 360;
    return x;
  };
  // 黄经随时间单调增，diff(lo) < 0 < diff(hi)
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (diff(mid) < 0) lo = mid; else hi = mid;
  }
  return new Date((lo + hi) / 2);
}

/** 均时差近似（分钟，NOAA 公式）：真太阳时 = 平太阳时 + 均时差。 */
export function equationOfTimeMinutes(dateUtc) {
  const start = Date.UTC(dateUtc.getUTCFullYear(), 0, 0);
  const doy = Math.floor((dateUtc.getTime() - start) / 86400000);
  const hour = dateUtc.getUTCHours() + dateUtc.getUTCMinutes() / 60;
  const gamma = ((2 * Math.PI) / 365) * (doy - 1 + (hour - 12) / 24);
  return 229.18 * (
    0.000075 + 0.001868 * Math.cos(gamma) - 0.032077 * Math.sin(gamma)
    - 0.014615 * Math.cos(2 * gamma) - 0.040849 * Math.sin(2 * gamma)
  );
}

/* ---------------- 干支基础 ---------------- */

function jdn(y, m, d) {
  const a = Math.floor((14 - m) / 12);
  const y2 = y + 4800 - a;
  const m2 = m + 12 * a - 3;
  return d + Math.floor((153 * m2 + 2) / 5) + 365 * y2
    + Math.floor(y2 / 4) - Math.floor(y2 / 100) + Math.floor(y2 / 400) - 32045;
}

/** 日干支（公历日期，子初换日由调用方先调整日期）。锚点：1949-10-01 为甲子日。 */
export function dayGanzhi(y, m, d) {
  const idx = mod(jdn(y, m, d) + 49, 60);
  return { stemIdx: idx % 10, branchIdx: idx % 12, ganzhi: STEMS[idx % 10] + BRANCHES[idx % 12] };
}

export function yearGanzhi(flowYear) {
  const idx = mod(flowYear - 4, 60);
  return { stemIdx: idx % 10, branchIdx: idx % 12, ganzhi: STEMS[idx % 10] + BRANCHES[idx % 12] };
}

/** 十神：以日主天干为基准看目标天干。 */
export function tenGod(dayStemIdx, targetStemIdx) {
  const dayEl = STEM_ELEMENT[dayStemIdx];
  const tgtEl = STEM_ELEMENT[targetStemIdx];
  const samePolarity = dayStemIdx % 2 === targetStemIdx % 2;
  if (tgtEl === dayEl) return samePolarity ? "比肩" : "劫财";
  if (SHENG[dayEl] === tgtEl) return samePolarity ? "食神" : "伤官";
  if (KE[dayEl] === tgtEl) return samePolarity ? "偏财" : "正财";
  if (KE[tgtEl] === dayEl) return samePolarity ? "七杀" : "正官";
  return samePolarity ? "偏印" : "正印"; // SHENG[tgtEl] === dayEl
}

/* ---------------- 排盘 ---------------- */

function parseDate(s, label) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s ?? "");
  if (!m) throw new Error(`${label} 须为 YYYY-MM-DD，收到: ${s}`);
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d)
    throw new Error(`${label} 不是有效日期: ${s}`);
  return { y, mo, d };
}

function parseTime(s) {
  if (s == null || s === "") return null;
  const m = /^(\d{1,2}):(\d{2})$/.exec(s);
  if (!m) throw new Error(`time 须为 HH:MM，收到: ${s}`);
  const [h, mi] = [Number(m[1]), Number(m[2])];
  if (h > 23 || mi > 59) throw new Error(`time 超出范围: ${s}`);
  return { h, mi };
}

/** 十二「节」序列（带所属流年）：小寒在公历年初，属上一流年的丑月。 */
function jieSequence(centerYear) {
  const out = [];
  for (let y = centerYear - 1; y <= centerYear + 1; y++) {
    for (const t of SOLAR_TERMS.filter((x) => x.jie)) {
      out.push({
        name: t.name,
        monthBranch: t.monthBranch,
        instant: solarTermInstant(y, t.name),
        flowYear: t.name === "小寒" ? y - 1 : y,
      });
    }
  }
  return out.sort((a, b) => a.instant - b.instant);
}

/** 给定时刻（UTC ms）的流年与流月柱。 */
function flowYearMonthAt(ms) {
  const approxYear = new Date(ms).getUTCFullYear();
  const seq = jieSequence(approxYear);
  let cur = null;
  for (const j of seq) if (j.instant.getTime() <= ms) cur = j;
  if (!cur) throw new Error("时刻超出可计算范围");
  const yg = yearGanzhi(cur.flowYear);
  // 五虎遁：甲己丙寅首、乙庚戊寅首、丙辛庚寅首、丁壬壬寅首、戊癸甲寅首
  const yinStemIdx = [2, 4, 6, 8, 0][yg.stemIdx % 5];
  const monthBranchIdx = BRANCHES.indexOf(cur.monthBranch);
  const offset = mod(monthBranchIdx - 2, 12); // 寅=2
  const monthStemIdx = mod(yinStemIdx + offset, 10);
  return {
    flowYear: cur.flowYear,
    year: { ...yg, stem: STEMS[yg.stemIdx], branch: BRANCHES[yg.branchIdx] },
    month: {
      stemIdx: monthStemIdx, branchIdx: monthBranchIdx,
      stem: STEMS[monthStemIdx], branch: cur.monthBranch,
      ganzhi: STEMS[monthStemIdx] + cur.monthBranch,
    },
    currentJie: cur,
    jieSeq: seq,
  };
}

function pillarDetail(label, stemIdx, branchIdx, dayStemIdx) {
  const branch = BRANCHES[branchIdx];
  return {
    label,
    stem: STEMS[stemIdx],
    branch,
    ganzhi: STEMS[stemIdx] + branch,
    stemElement: STEM_ELEMENT[stemIdx],
    branchElement: BRANCH_ELEMENT[branchIdx],
    stemTenGod: label === "日柱" ? "日主" : tenGod(dayStemIdx, stemIdx),
    hidden: (HIDDEN[branch] ?? []).map((h) => ({
      stem: h, element: STEM_ELEMENT[STEMS.indexOf(h)], tenGod: tenGod(dayStemIdx, STEMS.indexOf(h)),
    })),
  };
}

/**
 * 主入口。
 * input: { date, time?, sex?, tzOffsetHours?=8, longitude?, trueSolarTime?=false, on?, onTime? }
 * - time 省略/为空 = 时辰未知，出三柱并标注；此时年/月柱按正午判定，节气当天有风险标记。
 * - longitude 给了且 trueSolarTime=true 才启用真太阳时（默认关）。
 * - on: 看流年/流月/流日的日期，默认今天（本地）；onTime 默认 12:00 避免边界歧义。
 */
export function computeBazi(input) {
  const { y, mo, d } = parseDate(input.date, "date");
  if (y < 1900 || y > 2100) throw new Error(`出生年份超出支持范围 1900–2100: ${y}`);
  const time = parseTime(input.time);
  const tz = input.tzOffsetHours ?? 8;
  if (typeof tz !== "number" || tz < -12 || tz > 14) throw new Error(`tzOffsetHours 超出范围: ${tz}`);
  const sex = input.sex ?? null;
  if (sex !== null && sex !== "male" && sex !== "female") throw new Error(`sex 须为 male|female，收到: ${sex}`);

  // 出生时刻（UTC ms）。无时辰以当地正午估算年/月柱。
  const localMinutes = time ? time.h * 60 + time.mi : 12 * 60;
  let birthMs = Date.UTC(y, mo - 1, d) + (localMinutes - tz * 60) * 60000;

  // 真太阳时（默认关）
  let trueSolar = { enabled: false, correctionMinutes: 0 };
  if (input.trueSolarTime) {
    if (typeof input.longitude !== "number") throw new Error("启用真太阳时须提供 longitude（出生地经度，东经为正）");
    const meridian = tz * 15;
    const correction = (input.longitude - meridian) * 4 + equationOfTimeMinutes(new Date(birthMs));
    birthMs += correction * 60000;
    trueSolar = { enabled: true, longitude: input.longitude, correctionMinutes: Math.round(correction * 10) / 10 };
  }
  // 修正后（或原始）的当地钟表时间，用于日/时柱
  const localMs = birthMs + tz * 3600000;
  const local = new Date(localMs);
  const ly = local.getUTCFullYear(), lmo = local.getUTCMonth() + 1, ld = local.getUTCDate();
  const lh = local.getUTCHours(), lmi = local.getUTCMinutes();

  const { flowYear, year, month, currentJie, jieSeq } = flowYearMonthAt(birthMs);

  // 日柱：23:00 子初换日
  let dayDate = { y: ly, mo: lmo, d: ld };
  if (time && lh >= 23) {
    const next = new Date(Date.UTC(ly, lmo - 1, ld) + 86400000);
    dayDate = { y: next.getUTCFullYear(), mo: next.getUTCMonth() + 1, d: next.getUTCDate() };
  }
  const day = dayGanzhi(dayDate.y, dayDate.mo, dayDate.d);
  const dayStemIdx = day.stemIdx;

  // 时柱：五鼠遁（甲己甲子首、乙庚丙子首、丙辛戊子首、丁壬庚子首、戊癸壬子首）
  let hour = null;
  if (time) {
    const hourBranchIdx = Math.floor(((lh + 1) % 24) / 2);
    const ziStemIdx = (dayStemIdx % 5) * 2;
    const hourStemIdx = mod(ziStemIdx + hourBranchIdx, 10);
    hour = { stemIdx: hourStemIdx, branchIdx: hourBranchIdx };
  }

  const pillars = [
    pillarDetail("年柱", year.stemIdx, year.branchIdx, dayStemIdx),
    pillarDetail("月柱", month.stemIdx, month.branchIdx, dayStemIdx),
    pillarDetail("日柱", day.stemIdx, day.branchIdx, dayStemIdx),
    ...(hour ? [pillarDetail("时柱", hour.stemIdx, hour.branchIdx, dayStemIdx)] : []),
  ];

  // 五行分布（约定权重：天干 1；藏干本气 1、中气 0.5、余气 0.3）
  const counts = Object.fromEntries(ELEMENTS.map((e) => [e, 0]));
  for (const p of pillars) {
    counts[p.stemElement] += 1;
    p.hidden.forEach((h, i) => { counts[h.element] += [1, 0.5, 0.3][i] ?? 0.3; });
  }
  const totalW = Object.values(counts).reduce((a, b) => a + b, 0);
  const elements = ELEMENTS.map((e) => ({
    element: e,
    weight: Math.round(counts[e] * 10) / 10,
    percent: Math.round((counts[e] / totalW) * 100),
  }));

  // 交节边界风险：出生距最近的「节」不足 15 分钟（算法误差量级），或无时辰且出生日在节气当天
  const nearestJie = jieSeq.reduce((best, j) =>
    Math.abs(j.instant.getTime() - birthMs) < Math.abs(best.instant.getTime() - birthMs) ? j : best);
  const minutesToNearestJie = Math.round(Math.abs(nearestJie.instant.getTime() - birthMs) / 60000);
  const nearTermBoundary = minutesToNearestJie <= 15 || (!time && minutesToNearestJie <= 12 * 60);

  // 大运
  let dayun = null;
  if (sex) {
    const yearStemYang = year.stemIdx % 2 === 0;
    const forward = (yearStemYang && sex === "male") || (!yearStemYang && sex === "female");
    const boundaryJie = forward
      ? jieSeq.find((j) => j.instant.getTime() > birthMs)
      : [...jieSeq].reverse().find((j) => j.instant.getTime() <= birthMs);
    const diffDays = Math.abs(boundaryJie.instant.getTime() - birthMs) / 86400000;
    const startAgeYears = diffDays / 3; // 三天折一年
    const monthSexagenary = (() => {
      for (let i = 0; i < 60; i++) if (i % 10 === month.stemIdx && i % 12 === month.branchIdx) return i;
      return 0;
    })();
    const steps = Array.from({ length: 8 }, (_, i) => {
      const idx = mod(monthSexagenary + (forward ? 1 : -1) * (i + 1), 60);
      const stemIdx = idx % 10, branchIdx = idx % 12;
      const ageStart = startAgeYears + i * 10;
      return {
        ganzhi: STEMS[stemIdx] + BRANCHES[branchIdx],
        stem: STEMS[stemIdx], branch: BRANCHES[branchIdx],
        stemTenGod: tenGod(dayStemIdx, stemIdx),
        ageStart: Math.round(ageStart * 10) / 10,
        ageEnd: Math.round((ageStart + 10) * 10) / 10,
        yearStartApprox: Math.floor(y + ageStart),
      };
    });
    dayun = {
      direction: forward ? "顺排" : "逆排",
      basis: `${year.stem}年为${yearStemYang ? "阳" : "阴"}年，${sex === "male" ? "男命" : "女命"}${forward ? "顺" : "逆"}排`,
      startAgeYears: Math.round(startAgeYears * 100) / 100,
      startAgeText: `约 ${Math.floor(startAgeYears)} 岁 ${Math.round((startAgeYears % 1) * 12)} 个月起运（近似）`,
      boundaryJie: boundaryJie.name,
      daysToBoundaryJie: Math.round(diffDays * 10) / 10,
      uncertainty: "起运按三天折一年折算，各流派余数处理不同，误差可达数月；无时辰时以正午估算，误差更大",
      steps,
    };
  }

  // 流年/流月/流日（指定日期，默认今天当地正午）
  const onParsed = input.on ? parseDate(input.on, "on") : null;
  const nowLocal = new Date(Date.now() + tz * 3600000);
  const onDate = onParsed ?? { y: nowLocal.getUTCFullYear(), mo: nowLocal.getUTCMonth() + 1, d: nowLocal.getUTCDate() };
  const onTime = parseTime(input.onTime) ?? { h: 12, mi: 0 };
  const onMs = Date.UTC(onDate.y, onDate.mo - 1, onDate.d) + (onTime.h * 60 + onTime.mi - tz * 60) * 60000;
  const flow = flowYearMonthAt(onMs);
  let flowDayDate = { ...onDate };
  if (onTime.h >= 23) {
    const next = new Date(Date.UTC(onDate.y, onDate.mo - 1, onDate.d) + 86400000);
    flowDayDate = { y: next.getUTCFullYear(), mo: next.getUTCMonth() + 1, d: next.getUTCDate() };
  }
  const flowDay = dayGanzhi(flowDayDate.y, flowDayDate.mo, flowDayDate.d);
  const ageAtOn = (onMs - birthMs) / (365.2425 * 86400000);
  const currentDayunStep = dayun
    ? dayun.steps.find((s) => ageAtOn >= s.ageStart && ageAtOn < s.ageEnd) ?? null
    : null;

  return {
    input: {
      date: input.date, time: input.time ?? null, sex, tzOffsetHours: tz,
      trueSolarTime: trueSolar.enabled,
    },
    conventions: {
      yearBoundary: "立春交节时刻",
      monthBoundary: "十二节交节时刻",
      dayBoundary: "23:00 子初换日（晚子时日柱按次日）",
      solarTermAlgorithm: "太阳视黄经天文算法现算，误差数分钟量级",
    },
    pillars,
    pillarCount: pillars.length,
    ...(time ? {} : { note: "出生时辰未知：三柱版，年/月柱按正午判定，解读精度较粗" }),
    dayMaster: { stem: STEMS[dayStemIdx], element: STEM_ELEMENT[dayStemIdx], polarity: dayStemIdx % 2 === 0 ? "阳" : "阴" },
    elements,
    dayun,
    flow: {
      date: `${onDate.y}-${String(onDate.mo).padStart(2, "0")}-${String(onDate.d).padStart(2, "0")}`,
      year: { ganzhi: flow.year.ganzhi, stemTenGod: tenGod(dayStemIdx, flow.year.stemIdx) },
      month: { ganzhi: flow.month.ganzhi, stemTenGod: tenGod(dayStemIdx, flow.month.stemIdx) },
      day: { ganzhi: flowDay.ganzhi, stemTenGod: tenGod(dayStemIdx, flowDay.stemIdx) },
      currentDayun: currentDayunStep
        ? { ganzhi: currentDayunStep.ganzhi, stemTenGod: currentDayunStep.stemTenGod, ageRange: `${currentDayunStep.ageStart}–${currentDayunStep.ageEnd}岁` }
        : null,
    },
    diagnostics: {
      currentJieAtBirth: currentJie.name,
      nearestJie: nearestJie.name,
      minutesToNearestJie,
      nearTermBoundary,
      ...(nearTermBoundary
        ? { warning: "出生时刻接近交节，年/月柱可能因算法误差或口径不同而差一柱，解读时应向用户说明" }
        : {}),
      trueSolar,
      localBirthTimeUsed: `${ly}-${String(lmo).padStart(2, "0")}-${String(ld).padStart(2, "0")} ${String(lh).padStart(2, "0")}:${String(lmi).padStart(2, "0")}`,
    },
  };
}

/* ---------------- CLI ---------------- */

function main(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--true-solar") args.trueSolarTime = true;
    else if (a.startsWith("--")) args[a.slice(2)] = argv[++i];
  }
  if (!args.date) {
    console.error("用法: node bazi.mjs --date YYYY-MM-DD [--time HH:MM] [--sex male|female] [--tz 8] [--longitude 121.5 --true-solar] [--on YYYY-MM-DD]");
    process.exit(2);
  }
  const result = computeBazi({
    date: args.date,
    time: args.time,
    sex: args.sex,
    tzOffsetHours: args.tz != null ? Number(args.tz) : undefined,
    longitude: args.longitude != null ? Number(args.longitude) : undefined,
    trueSolarTime: args.trueSolarTime ?? (args.longitude != null),
    on: args.on,
    onTime: args["on-time"],
  });
  console.log(JSON.stringify(result, null, 2));
}

if (import.meta.url === `file://${process.argv[1]}`) main(process.argv.slice(2));
