import assert from "node:assert/strict";
import test from "node:test";
import type { ActiveSession, ExperimentInfo, LearningProgress } from "../types.ts";
import { completeProgress } from "../markdown.ts";

const experiment: ExperimentInfo = { id: 1, key: "01-blink", title: "LED 闪烁", directory: "/repo/experiments/01-blink", knowledgePoints: [], missingFiles: [] };
function progress(): LearningProgress {
  return {
    schemaVersion: 1,
    updatedAt: "2026-08-01T09:00:00.000Z",
    recentSessions: Array.from({ length: 20 }, (_, index) => ({ finishedAt: `2026-07-${String(index + 1).padStart(2, "0")}T00:00:00Z`, experimentKey: "old", title: "旧记录", mastery: 3 })),
    experiments: {
      "01-blink": { status: "learning", mastery: null, lastStudiedAt: null, sessionCount: 0, build: "unknown", simulation: "not_checked", knowledgePoints: [] },
    },
  };
}
function session(): ActiveSession {
  return {
    schemaVersion: 1,
    experimentKey: "01-blink",
    startedAt: "2026-08-01T10:00:00.000Z",
    phase: "finishing",
    notes: [],
    build: { status: "passed", startedAt: "", finishedAt: "", durationMs: 1, exitCode: 0, summary: "SUCCESS" },
    simulation: "passed",
    mastery: 3,
    reflection: "",
    quiz: null,
    completion: { summary: "理解 GPIO", knowledgePoints: ["GPIO 输出"], pitfalls: [], nextStep: "学习按键" },
    gitStart: null,
  };
}

test("completes progress immutably and keeps twenty recent sessions", () => {
  const original = progress();
  const result = completeProgress(original, experiment, session(), "2026-08-01T10:30:00.000Z");
  assert.equal(original.experiments["01-blink"].status, "learning");
  assert.equal(result.experiments["01-blink"].status, "completed");
  assert.equal(result.experiments["01-blink"].sessionCount, 1);
  assert.equal(result.experiments["01-blink"].mastery, 3);
  assert.equal(result.experiments["01-blink"].build, "passed");
  assert.equal(result.recentSessions.length, 20);
  assert.equal(result.recentSessions[0].experimentKey, "01-blink");
});

test("rejects incomplete completion state", () => {
  assert.throws(() => completeProgress(progress(), experiment, { ...session(), completion: null }, "2026-08-01T10:30:00Z"), /completion/);
  assert.throws(() => completeProgress(progress(), experiment, { ...session(), mastery: null }, "2026-08-01T10:30:00Z"), /mastery/);
});
