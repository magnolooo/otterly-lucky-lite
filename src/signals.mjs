#!/usr/bin/env node
/**
 * signals.mjs — 信号层：黄历 + 神煞（Lite 版）
 *
 * 黄历数据：vendor/almanac-data.mjs，由 lunar-javascript（MIT，
 * Copyright (c) 2018 6tail）公开 API 预生成，许可证见
 * THIRD_PARTY_NOTICES.md。
 * 神煞判定：查法为传统公版规则（《渊海子平》《三命通会》所载
 * 天乙贵人/桃花/驿马/文昌/华盖/红鸾/天喜/羊刃/空亡查表），
 * 实现参考 mystilight-8char（ISC，Copyright (c) 2024 Mystilight）
 * 的神煞体系划分，判定表按古籍口径自写，未复制其代码。
 * 解读句式全部自写，规则见 references/content-rules.md。
 */

import {
  ALMANAC_YI, ALMANAC_JI, ALMANAC_JISHEN, ALMANAC_XIONGSHA, ALMANAC_POSITIONS,
} from "./vendor/almanac-data.mjs";

const STEMS = "甲乙丙丁戊己庚辛壬癸";
const BRANCHES = "子丑寅卯辰巳午未申酉戌亥";
const jiaZiIndex = (gz) => {
  for (let i = 0; i < 60; i++) if (STEMS[i % 10] + BRANCHES[i % 12] === gz) return i;
  return -1;
};
const decode = (table, mapIndex) =>
  table.patterns[table.map[mapIndex]].map((i) => table.vocab[i]);

const JIAN_CHU = ["建", "除", "满", "平", "定", "执", "破", "危", "成", "收", "开", "闭"];
const JIAN_CHU_THEME = {
  建: "起步开局", 除: "清理旧事", 满: "收获满足", 平: "平稳推进",
  定: "定下来", 执: "坚持执行", 破: "破旧立新", 危: "谨慎行事",
  成: "成事收尾", 收: "收纳整理", 开: "开启新事", 闭: "闭门休整",
};
const SHA_DIRECTION = { 子: "南", 丑: "东", 寅: "北", 卯: "西", 辰: "南", 巳: "东", 午: "北", 未: "西", 申: "南", 酉: "东", 戌: "北", 亥: "西" };
const ZODIAC_ANIMAL = { 子: "鼠", 丑: "牛", 寅: "虎", 卯: "兔", 辰: "龙", 巳: "蛇", 午: "马", 未: "羊", 申: "猴", 酉: "鸡", 戌: "狗", 亥: "猪" };

/**
 * 黄历信号：宜/忌、吉神/凶煞、财神等方位、建除值星、冲煞。
 * flowMonth/flowDay 为干支字符串（如 "戊子"/"庚申"）。
 */
export function almanacSignals(flowMonth, flowDay) {
  const mi = jiaZiIndex(flowMonth), di = jiaZiIndex(flowDay);
  if (mi < 0 || di < 0) throw new Error(`干支无效: ${flowMonth} ${flowDay}`);
  const monthBranchIdx = BRANCHES.indexOf(flowMonth[1]);
  const dayBranch = flowDay[1];
  const dayBranchIdx = BRANCHES.indexOf(dayBranch);
  const jianChu = JIAN_CHU[((dayBranchIdx - monthBranchIdx) % 12 + 12) % 12];
  const chongBranch = BRANCHES[(dayBranchIdx + 6) % 12];
  return {
    source: "传统黄历规则（流月干支 × 流日干支查定）",
    yi: decode(ALMANAC_YI, mi * 60 + di),
    ji: decode(ALMANAC_JI, mi * 60 + di),
    // 数据表按 lunar getDayJiShen(monthZhiIndex=1..12) 生成，月支序子=0 须换算
    jiShen: decode(ALMANAC_JISHEN, ((monthBranchIdx + 11) % 12) * 60 + di),
    xiongSha: decode(ALMANAC_XIONGSHA, ((monthBranchIdx + 11) % 12) * 60 + di),
    positions: ALMANAC_POSITIONS[flowDay[0]],
    jianChu,
    jianChuTheme: JIAN_CHU_THEME[jianChu],
    chong: `冲${ZODIAC_ANIMAL[chongBranch]}（${chongBranch}）`,
    sha: `煞${SHA_DIRECTION[dayBranch]}`,
  };
}

/* ---------------- 神煞（公版古籍查法，自写实现） ---------------- */

const TIAN_YI = { 甲: "丑未", 戊: "丑未", 庚: "丑未", 乙: "子申", 己: "子申", 丙: "亥酉", 丁: "亥酉", 壬: "卯巳", 癸: "卯巳", 辛: "寅午" };
const WEN_CHANG = { 甲: "巳", 乙: "午", 丙: "申", 丁: "酉", 戊: "申", 己: "酉", 庚: "亥", 辛: "子", 壬: "寅", 癸: "卯" };
const YANG_REN = { 甲: "卯", 乙: "辰", 丙: "午", 丁: "未", 戊: "午", 己: "未", 庚: "酉", 辛: "戌", 壬: "子", 癸: "丑" };
// 三合局类神煞：以年支/日支所属三合局查目标支
const TRIAD_TARGET = {
  taoHua: { 申子辰: "酉", 寅午戌: "卯", 巳酉丑: "午", 亥卯未: "子" },
  yiMa: { 申子辰: "寅", 寅午戌: "申", 巳酉丑: "亥", 亥卯未: "巳" },
  huaGai: { 申子辰: "辰", 寅午戌: "戌", 巳酉丑: "丑", 亥卯未: "未" },
};
function triadTarget(table, branch) {
  for (const [triad, target] of Object.entries(table))
    if (triad.includes(branch)) return target;
  return null;
}
// 红鸾：子卯为轴逆行（年支查）；天喜为红鸾对宫
const HONG_LUAN = { 子: "卯", 丑: "寅", 寅: "丑", 卯: "子", 辰: "亥", 巳: "戌", 午: "酉", 未: "申", 申: "未", 酉: "午", 戌: "巳", 亥: "辰" };

export const SHENSHA_META = {
  tianYiGuiRen: { zh: "天乙贵人", domain: "work", tone: "support" },
  taoHua: { zh: "桃花", domain: "love", tone: "spark" },
  hongLuan: { zh: "红鸾", domain: "love", tone: "spark" },
  tianXi: { zh: "天喜", domain: "love", tone: "joy" },
  yiMa: { zh: "驿马", domain: "work", tone: "move" },
  wenChang: { zh: "文昌", domain: "work", tone: "learn" },
  huaGai: { zh: "华盖", domain: "health", tone: "solo" },
  yangRen: { zh: "羊刃", domain: "health", tone: "sharp" },
  kongWang: { zh: "空亡", domain: "money", tone: "empty" },
};

/**
 * 神煞信号：原局命带（natal）与流日触发（today，流日支等于目标支）。
 * pillars: [{label, ganzhi}]；flowDayGanzhi: 流日干支。
 */
export function shenshaSignals(pillars, flowDayGanzhi) {
  const dayPillar = pillars.find((p) => p.label === "日柱") ?? pillars[2];
  const yearPillar = pillars[0];
  const dayStem = dayPillar.ganzhi[0];
  const dayBranch = dayPillar.ganzhi[1];
  const yearBranch = yearPillar.ganzhi[1];
  const flowBranch = flowDayGanzhi[1];
  const natalBranches = pillars.map((p) => p.ganzhi[1]);

  const targets = {
    tianYiGuiRen: [...(TIAN_YI[dayStem] ?? "")],
    taoHua: [triadTarget(TRIAD_TARGET.taoHua, yearBranch), triadTarget(TRIAD_TARGET.taoHua, dayBranch)],
    hongLuan: [HONG_LUAN[yearBranch]],
    tianXi: [BRANCHES[(BRANCHES.indexOf(HONG_LUAN[yearBranch]) + 6) % 12]],
    yiMa: [triadTarget(TRIAD_TARGET.yiMa, yearBranch), triadTarget(TRIAD_TARGET.yiMa, dayBranch)],
    wenChang: [WEN_CHANG[dayStem]],
    huaGai: [triadTarget(TRIAD_TARGET.huaGai, yearBranch), triadTarget(TRIAD_TARGET.huaGai, dayBranch)],
    yangRen: [YANG_REN[dayStem]],
    kongWang: (() => {
      const idx = jiaZiIndex(dayPillar.ganzhi);
      const xunStart = idx - (idx % 10);
      const covered = new Set();
      for (let i = 0; i < 10; i++) covered.add(BRANCHES[(xunStart + i) % 12]);
      return [...BRANCHES].filter((b) => !covered.has(b));
    })(),
  };

  const signals = [];
  for (const [id, list] of Object.entries(targets)) {
    const uniq = [...new Set(list.filter(Boolean))];
    const today = uniq.includes(flowBranch);
    const natal = uniq.some((b) => natalBranches.includes(b));
    if (today || natal) {
      signals.push({
        id, zh: SHENSHA_META[id].zh, domain: SHENSHA_META[id].domain,
        tone: SHENSHA_META[id].tone, targetBranches: uniq,
        natal, today,
        basis: today
          ? `流日支${flowBranch}逢${SHENSHA_META[id].zh}`
          : `原局带${SHENSHA_META[id].zh}（${uniq.join("/")}）`,
      });
    }
  }
  // 今日触发优先，其次原局
  signals.sort((a, b) => Number(b.today) - Number(a.today));
  return signals;
}

