import assert from "node:assert/strict";
import test from "node:test";
import type { ActiveSession } from "../types.ts";
import { applyLearningRecord } from "../record.ts";

function session(): ActiveSession {
  return {
    schemaVersion: 1,
    experimentKey: "01-blink",
    startedAt: "2026-08-01T10:00:00.000Z",
    phase: "exploration",
    notes: [],
    build: null,
    simulation: "not_checked",
    mastery: null,
    reflection: "",
    quiz: null,
    completion: null,
    gitStart: null,
  };
}

test("applies notes and concepts immutably", () => {
  const original = session();
  const noted = applyLearningRecord(original, { action: "note", kind: "pitfall", text: "引脚不一致" }, "2026-08-01T10:01:00.000Z");
  assert.equal(original.notes.length, 0);
  assert.deepEqual(noted.notes[0], { kind: "pitfall", text: "引脚不一致", createdAt: "2026-08-01T10:01:00.000Z" });
  const concept = applyLearningRecord(noted, { action: "concept", text: "GPIO 输出控制电平" }, "2026-08-01T10:02:00.000Z");
  assert.equal(concept.notes[1].kind, "insight");
});

test("validates and records quiz results", () => {
  const result = applyLearningRecord(session(), {
    action: "quiz",
    score: 3,
    total: 4,
    strengths: ["GPIO"],
    gaps: ["上拉"],
  }, "2026-08-01T10:05:00.000Z");
  assert.equal(result.quiz?.score, 3);
  assert.equal(result.phase, "quiz");
  assert.throws(() => applyLearningRecord(session(), {
    action: "quiz",
    score: 5,
    total: 4,
    strengths: [],
    gaps: [],
  }, "2026-08-01T10:05:00.000Z"), /score/);
});

test("records a completion draft and rejects blank text", () => {
  const completed = applyLearningRecord(session(), {
    action: "completion",
    summary: "理解 GPIO 输出",
    knowledgePoints: ["pinMode", "digitalWrite"],
    pitfalls: [],
    nextStep: "尝试非阻塞闪烁",
  }, "2026-08-01T10:10:00.000Z");
  assert.equal(completed.phase, "finishing");
  assert.equal(completed.completion?.knowledgePoints.length, 2);
  assert.throws(() => applyLearningRecord(session(), { action: "concept", text: "  " }, "2026-08-01T10:00:00Z"), /blank/);
});
