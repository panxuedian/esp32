import assert from "node:assert/strict";
import test from "node:test";
import { canCreateChapter, formatRoadmapText, formatRoadmapRecommendation } from "../roadmap-commands.ts";
import type { LearnerProfile, RoadmapViewNode } from "../types.ts";

const profile: LearnerProfile = { schemaVersion: 1, goal: "学习 FreeRTOS", focusTags: ["freertos"], updatedAt: "" };
const nodes: RoadmapViewNode[] = [
  { id: "tasks", title: "多任务", phase: "concurrency", prerequisites: [], concepts: [], tags: ["freertos"], experimentKey: "10-tasks", source: "core", state: "completed", unmetPrerequisites: [] },
  { id: "priority", title: "优先级", phase: "concurrency", prerequisites: ["tasks"], concepts: [], tags: ["freertos"], experimentKey: null, source: "ai", state: "planned", unmetPrerequisites: [] },
];

test("formats roadmap and create recommendation", () => {
  const text = formatRoadmapText(profile, nodes, { kind: "create", nodeId: "priority", text: "创建学习章节：优先级" }, false);
  assert.match(text, /学习 FreeRTOS/);
  assert.match(text, /已完成/);
  assert.match(text, /待创建/);
  assert.match(formatRoadmapRecommendation({ kind: "create", nodeId: "priority", text: "创建学习章节：优先级" }), /learn-create priority/);
});

test("blocks chapter creation for active sessions or existing drafts", () => {
  assert.match(canCreateChapter({} as never, null)!, /完成当前学习/);
  assert.match(canCreateChapter(null, {} as never)!, /已有章节提案/);
  assert.equal(canCreateChapter(null, null), null);
});
