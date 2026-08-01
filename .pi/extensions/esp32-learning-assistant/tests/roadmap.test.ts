import assert from "node:assert/strict";
import test from "node:test";
import type { ExperimentInfo, LearningProgress, LearningRoadmap } from "../types.ts";
import { deriveRoadmap, mergeRoadmap, validateRoadmap } from "../roadmap.ts";

const roadmap: LearningRoadmap = {
  schemaVersion: 1,
  baseVersion: 1,
  goal: "FreeRTOS",
  nodes: [
    { id: "gpio", title: "GPIO", phase: "foundations", prerequisites: [], concepts: ["GPIO"], tags: ["gpio"], experimentKey: "01-gpio", source: "core" },
    { id: "tasks", title: "Tasks", phase: "concurrency", prerequisites: ["gpio"], concepts: ["任务"], tags: ["freertos"], experimentKey: "10-tasks", source: "core" },
    { id: "priority", title: "Priority", phase: "concurrency", prerequisites: ["tasks"], concepts: ["优先级"], tags: ["freertos"], experimentKey: null, source: "ai" },
  ],
};
const experiments: ExperimentInfo[] = [
  { id: 1, key: "01-gpio", title: "GPIO", directory: "/01", knowledgePoints: [], missingFiles: [] },
  { id: 10, key: "10-tasks", title: "Tasks", directory: "/10", knowledgePoints: [], missingFiles: [] },
];
function progress(): LearningProgress {
  return {
    schemaVersion: 1, updatedAt: "", recentSessions: [], experiments: {
      "01-gpio": { status: "completed", mastery: 3, lastStudiedAt: "", sessionCount: 1, build: "passed", simulation: "passed", knowledgePoints: [] },
      "10-tasks": { status: "unassessed", mastery: null, lastStudiedAt: null, sessionCount: 0, build: "unknown", simulation: "not_checked", knowledgePoints: [] },
    },
  };
}

test("validates and derives roadmap states", () => {
  assert.deepEqual(validateRoadmap(roadmap), []);
  let view = deriveRoadmap(roadmap, experiments, progress(), null);
  assert.deepEqual(view.map((node) => node.state), ["completed", "available", "locked"]);
  const completed = progress();
  completed.experiments["10-tasks"] = { ...completed.experiments["10-tasks"], status: "completed", mastery: 2 };
  view = deriveRoadmap(roadmap, experiments, completed, null);
  assert.equal(view[2].state, "planned");
});

test("rejects duplicate, missing prerequisite, and cyclic nodes", () => {
  assert.ok(validateRoadmap({ ...roadmap, nodes: [...roadmap.nodes, roadmap.nodes[0]] }).some((e) => e.includes("duplicate")));
  assert.ok(validateRoadmap({ ...roadmap, nodes: [{ ...roadmap.nodes[0], prerequisites: ["missing"] }] }).some((e) => e.includes("missing")));
  const cyclic = { ...roadmap, nodes: [
    { ...roadmap.nodes[0], prerequisites: ["tasks"] },
    { ...roadmap.nodes[1], prerequisites: ["gpio"] },
  ] };
  assert.ok(validateRoadmap(cyclic).some((e) => e.includes("cycle")));
});

test("merges new core nodes while preserving accepted ai nodes", () => {
  const personalized = { ...roadmap, nodes: roadmap.nodes.filter((n) => n.id !== "tasks") };
  const merged = mergeRoadmap(personalized, roadmap);
  assert.ok(merged.nodes.some((n) => n.id === "tasks"));
  assert.ok(merged.nodes.some((n) => n.id === "priority" && n.source === "ai"));
});
