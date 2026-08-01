import assert from "node:assert/strict";
import test from "node:test";
import type { ActiveSession, ExperimentInfo, LearningProgress } from "../types.ts";
import { recommendNext } from "../recommend.ts";

const experiments: ExperimentInfo[] = [1, 2].map((id) => ({
  id,
  key: `0${id}-exp`,
  title: `实验 ${id}`,
  directory: `/repo/experiments/0${id}-exp`,
  knowledgePoints: [],
  missingFiles: [],
}));

function progress(): LearningProgress {
  return {
    schemaVersion: 1,
    updatedAt: "2026-08-01T10:00:00Z",
    recentSessions: [],
    experiments: Object.fromEntries(experiments.map((item) => [item.key, {
      status: "unassessed",
      mastery: null,
      lastStudiedAt: null,
      sessionCount: 0,
      build: "unknown",
      simulation: "not_checked",
      knowledgePoints: [],
    }])),
  };
}

test("prioritizes active learning then new experiments", () => {
  const state = progress();
  const active = {
    schemaVersion: 1,
    experimentKey: "02-exp",
    phase: "exploration",
    completion: null,
  } as ActiveSession;
  assert.equal(recommendNext(experiments, state, active).kind, "continue");
  assert.equal(recommendNext(experiments, state, null).experimentKey, "01-exp");
});

test("recommends verification before optional low-mastery review", () => {
  const state = progress();
  state.experiments["01-exp"] = {
    ...state.experiments["01-exp"],
    status: "completed",
    mastery: 2,
    build: "unknown",
  };
  state.experiments["02-exp"] = {
    ...state.experiments["02-exp"],
    status: "completed",
    mastery: 4,
    build: "passed",
    simulation: "passed",
  };
  assert.equal(recommendNext(experiments, state, null).kind, "verify");
  state.experiments["01-exp"].build = "passed";
  state.experiments["01-exp"].simulation = "passed";
  assert.equal(recommendNext(experiments, state, null).kind, "review");
  state.experiments["01-exp"].mastery = 3;
  assert.equal(recommendNext(experiments, state, null).kind, "complete");
});
