import assert from "node:assert/strict";
import test from "node:test";
import type { LearningRuntime } from "../commands.ts";
import { formatLearningStatus } from "../status.ts";
import type { ActiveSession, ExperimentInfo, LearningProgress } from "../types.ts";

const experiment: ExperimentInfo = { id: 1, key: "01-blink", title: "LED 闪烁", directory: "/repo/experiments/01-blink", knowledgePoints: [], missingFiles: [] };
const progress: LearningProgress = {
  schemaVersion: 1,
  updatedAt: "2026-08-01T10:00:00.000Z",
  recentSessions: [],
  experiments: {
    "01-blink": { status: "unassessed", mastery: null, lastStudiedAt: null, sessionCount: 0, build: "unknown", simulation: "not_checked", knowledgePoints: [] },
  },
};

function runtime(active: ActiveSession | null): LearningRuntime {
  return { root: "/repo", experiments: [experiment], progress, active } as LearningRuntime;
}

test("formats active learning status", () => {
  const active = {
    schemaVersion: 1,
    experimentKey: "01-blink",
    startedAt: "2026-08-01T10:00:00.000Z",
    phase: "build",
    notes: [{ kind: "observation", text: "LED 闪烁", createdAt: "2026-08-01T10:05:00Z" }],
    build: { status: "passed", startedAt: "", finishedAt: "", durationMs: 1, exitCode: 0, summary: "SUCCESS" },
    simulation: "not_checked",
    mastery: 3,
    reflection: "",
    quiz: null,
    completion: null,
    gitStart: null,
  } as ActiveSession;
  const text = formatLearningStatus(runtime(active), new Date("2026-08-01T10:30:00.000Z"));
  for (const expected of ["01-blink", "构建", "30 分钟", "通过", "未验证", "笔记：1", "3/5", "继续理解"]) {
    assert.match(text, new RegExp(expected));
  }
});

test("formats inactive overview and recommendation", () => {
  const text = formatLearningStatus(runtime(null), new Date("2026-08-01T10:30:00.000Z"));
  assert.match(text, /已评估：0\/1/);
  assert.match(text, /开始学习 01-blink/);
});
