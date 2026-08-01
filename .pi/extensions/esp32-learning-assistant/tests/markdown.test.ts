import assert from "node:assert/strict";
import test from "node:test";
import type { ActiveSession, ExperimentInfo, LearningProgress } from "../types.ts";
import {
  appendDailyEntry,
  renderDailyEntry,
  renderExperimentReview,
  renderLearningReadme,
  type CompletedSessionView,
} from "../markdown.ts";

const experiment: ExperimentInfo = {
  id: 21,
  key: "21-pwm-breathing-led",
  title: "PWM 呼吸灯",
  directory: "/repo/experiments/21-pwm-breathing-led",
  knowledgePoints: ["PWM"],
  missingFiles: [],
};

const session: ActiveSession = {
  schemaVersion: 1,
  experimentKey: experiment.key,
  startedAt: "2026-08-01T10:00:00.000Z",
  phase: "finishing",
  notes: [{ kind: "observation", text: "亮度逐渐变化", createdAt: "2026-08-01T10:05:00.000Z" }],
  build: {
    status: "passed",
    startedAt: "2026-08-01T10:10:00.000Z",
    finishedAt: "2026-08-01T10:10:10.000Z",
    durationMs: 10000,
    exitCode: 0,
    summary: "SUCCESS",
  },
  simulation: "passed",
  mastery: 3,
  reflection: "理解了占空比",
  quiz: { score: 3, total: 4, strengths: ["占空比"], gaps: ["频率"], recordedAt: "2026-08-01T10:20:00.000Z" },
  completion: {
    summary: "PWM 通过占空比改变平均功率。",
    knowledgePoints: ["PWM 占空比", "millis 非阻塞"],
    pitfalls: ["引脚与电路必须一致"],
    nextStep: "尝试调整渐变步长",
  },
  gitStart: null,
};

const view: CompletedSessionView = {
  experiment,
  session,
  finishedAt: "2026-08-01T10:30:00.000Z",
  durationMs: 30 * 60 * 1000,
  gitChanges: ["experiments/21-pwm-breathing-led/src/main.cpp"],
};

test("renders a complete daily learning entry", () => {
  const text = renderDailyEntry(view);
  for (const expected of [
    "PWM 呼吸灯",
    "30 分钟",
    "构建：通过",
    "仿真：通过",
    "掌握度：3/5",
    "PWM 通过占空比改变平均功率",
    "亮度逐渐变化",
    "PWM 占空比",
    "引脚与电路必须一致",
    "尝试调整渐变步长",
  ]) assert.match(text, new RegExp(expected));
});

test("appends multiple entries under one daily heading", () => {
  const first = appendDailyEntry("", "2026-08-01", "## 10:30 第一项\n");
  const second = appendDailyEntry(first, "2026-08-01", "## 11:30 第二项\n");
  assert.equal((second.match(/^# 2026-08-01$/gm) ?? []).length, 1);
  assert.match(second, /第一项/);
  assert.match(second, /第二项/);
});

test("renders latest experiment review with retained unique history", () => {
  const previous = "# 实验 21：PWM 呼吸灯\n\n## 历史踩坑\n\n- 电阻不可省略\n";
  const text = renderExperimentReview(view, previous);
  assert.match(text, /PWM 通过占空比改变平均功率/);
  assert.match(text, /电阻不可省略/);
  assert.match(text, /引脚与电路必须一致/);
});

test("renders ordered learning overview and escapes table cells", () => {
  const experiments = [
    { ...experiment, id: 1, key: "01-a", title: "A | B" },
    { ...experiment, id: 2, key: "02-b", title: "第二项" },
  ];
  const progress: LearningProgress = {
    schemaVersion: 1,
    updatedAt: "2026-08-01T10:30:00.000Z",
    recentSessions: [],
    experiments: {
      "01-a": { status: "completed", mastery: 3, lastStudiedAt: "2026-08-01T10:30:00.000Z", sessionCount: 1, build: "passed", simulation: "passed", knowledgePoints: [] },
      "02-b": { status: "unassessed", mastery: null, lastStudiedAt: null, sessionCount: 0, build: "unknown", simulation: "not_checked", knowledgePoints: [] },
    },
  };
  const text = renderLearningReadme(experiments, progress, []);
  assert.ok(text.indexOf("01-a") < text.indexOf("02-b"));
  assert.match(text, /A \\| B/);
  assert.match(text, /已完成/);
  assert.match(text, /未评估/);
});
