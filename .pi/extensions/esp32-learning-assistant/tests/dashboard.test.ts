import assert from "node:assert/strict";
import test from "node:test";
import type { LearningRuntime } from "../commands.ts";
import { createDashboardModel, renderDashboardText, renderWidgetLines } from "../dashboard.ts";
import type { ActiveSession, ExperimentInfo, LearningProgress } from "../types.ts";

const experiments: ExperimentInfo[] = [1, 2].map((id) => ({ id, key: `0${id}-exp`, title: `实验 ${id}`, directory: `/repo/experiments/0${id}-exp`, knowledgePoints: [], missingFiles: [] }));
const progress: LearningProgress = {
  schemaVersion: 1,
  updatedAt: "2026-08-01T10:00:00Z",
  recentSessions: [{ finishedAt: "2026-08-01T09:00:00Z", experimentKey: "01-exp", title: "实验 1", mastery: 3 }],
  experiments: {
    "01-exp": { status: "completed", mastery: 3, lastStudiedAt: "2026-08-01T09:00:00Z", sessionCount: 1, build: "passed", simulation: "passed", knowledgePoints: [] },
    "02-exp": { status: "unassessed", mastery: null, lastStudiedAt: null, sessionCount: 0, build: "unknown", simulation: "not_checked", knowledgePoints: [] },
  },
};

function runtime(active: ActiveSession | null = null): LearningRuntime {
  return {
    root: "/repo", experiments, progress, active,
    profile: { schemaVersion: 1, goal: "学习 FreeRTOS", focusTags: ["freertos"], updatedAt: "" },
    roadmap: { schemaVersion: 1, baseVersion: 1, goal: "", nodes: [] },
    roadmapView: [{ id: "new", title: "新章节", phase: "concurrency", prerequisites: [], concepts: [], tags: ["freertos"], experimentKey: null, source: "ai", state: "planned", unmetPrerequisites: [] }],
    chapterDraft: null,
  } as LearningRuntime;
}

test("creates ordered dashboard rows and counts", () => {
  const model = createDashboardModel(runtime());
  assert.equal(model.total, 2);
  assert.equal(model.assessed, 1);
  assert.equal(model.completed, 1);
  assert.deepEqual(model.rows.map((row) => row.key), ["01-exp", "02-exp"]);
  assert.equal(model.rows[0].status, "已完成");
  assert.equal(model.rows[1].status, "未评估");
  assert.equal(model.recentSessions[0].experimentKey, "01-exp");
  assert.equal(model.routePlanned, 1);
  assert.equal(model.goal, "学习 FreeRTOS");
});

test("renders bounded text and three-line active widget", () => {
  const text = renderDashboardText(createDashboardModel(runtime()), 50);
  assert.ok(text.split("\n").every((line) => line.length <= 50));
  assert.match(text, /推荐/);
  assert.match(text, /路线/);
  assert.match(text, /待创建/);

  const active = {
    schemaVersion: 1,
    experimentKey: "02-exp",
    startedAt: "2026-08-01T10:00:00Z",
    phase: "exploration",
    notes: [],
    build: null,
    simulation: "not_checked",
    mastery: null,
    reflection: "",
    quiz: null,
    completion: null,
    gitStart: null,
  } as ActiveSession;
  const lines = renderWidgetLines(runtime(active), new Date("2026-08-01T10:10:00Z"));
  assert.equal(lines.length, 3);
  assert.match(lines.join("\n"), /02-exp/);
  assert.match(lines.join("\n"), /10 分钟/);
});
