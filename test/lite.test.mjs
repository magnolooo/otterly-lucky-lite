// Lite engine tests: determinism, score parity anchors, almanac, no-ziwei.
import assert from "node:assert";
import { computeDaily } from "../src/daily.mjs";
import { computeBazi } from "../src/bazi.mjs";

const profile = { birthDate: "1995-04-18", birthTime: "09:30", sex: "female", timezone: "Asia/Shanghai" };
const a = computeDaily(profile, "2026-12-18");
const b = computeDaily(profile, "2026-12-18");
assert.deepStrictEqual(a.scores, b.scores, "deterministic same day");
// Anchor values shared with the full version (same engine口径）
assert.deepStrictEqual(a.scores, { zodiac: 77, bazi: 73, combined: 75, love: 72, money: 71, work: 75, health: 80 });
assert.strictEqual(a.lucky.item, "书签");
assert.ok(a.almanac.yi.length > 0 && a.almanac.ji.length > 0, "almanac yi/ji present");
assert.strictEqual(a.ziwei.available, false, "lite has no ziwei layer");
assert.strictEqual(a.content, null, "lite has no deep-reading skeleton");
// Unknown birth time still works (three pillars, no invented hour)
const noTime = computeDaily({ birthDate: "1998-05-20", sex: "female", timezone: "Asia/Shanghai" }, "2026-12-18");
assert.ok(noTime.scores.combined >= 35 && noTime.scores.combined <= 98);
assert.strictEqual(noTime.bazi.pillarCount, 3);
// Chart sanity
const chart = computeBazi({ date: "1995-04-18", time: "09:30", sex: "female", on: "2026-12-18" });
assert.strictEqual(chart.pillars.length, 4);
console.log("lite tests passed");
