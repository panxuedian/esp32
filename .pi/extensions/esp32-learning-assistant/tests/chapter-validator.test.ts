import assert from "node:assert/strict";
import test from "node:test";
import type { ChapterProposal, LearningRoadmap } from "../types.ts";
import { validateChapterProposal } from "../chapter-validator.ts";
import { chapterProposal as proposal } from "./chapter-fixture.ts";

const roadmap: LearningRoadmap = { schemaVersion: 1, baseVersion: 1, goal: "", nodes: [
  { id: "tasks", title: "Tasks", phase: "concurrency", prerequisites: [], concepts: ["任务"], tags: ["freertos"], experimentKey: "10-freertos-tasks", source: "core" },
] };

test("accepts a bounded consistent chapter", () => {
  assert.deepEqual(validateChapterProposal(proposal, roadmap, ["10-freertos-tasks"]), []);
});

test("returns all metadata and file validation errors", () => {
  const invalid: ChapterProposal = { ...proposal, slug: "Bad Slug", prerequisites: ["missing"], files: { ...proposal.files, diagramJson: "{bad", mainCpp: "void setup(){}", readme: "short", wokwiToml: "bad" } };
  const errors = validateChapterProposal(invalid, roadmap, ["10-freertos-tasks"]);
  assert.ok(errors.length >= 5);
  assert.ok(errors.some((e) => e.includes("slug")));
  assert.ok(errors.some((e) => e.includes("prerequisite")));
  assert.ok(errors.some((e) => e.includes("diagram")));
  assert.ok(errors.some((e) => e.includes("Serial.begin")));
});

test("rejects duplicate slug, pin mismatch, BOM, and absolute paths", () => {
  const bad = { ...proposal, slug: "freertos-tasks", files: { ...proposal.files, mainCpp: "\ufeff#define LED_PIN 4\nvoid setup(){Serial.begin(1);digitalWrite(4,1);}\nC:\\temp" } };
  const errors = validateChapterProposal(bad, roadmap, ["10-freertos-tasks"]);
  assert.ok(errors.some((e) => e.includes("duplicate")));
  assert.ok(errors.some((e) => e.includes("BOM")));
  assert.ok(errors.some((e) => e.includes("absolute")));
  assert.ok(errors.some((e) => e.includes("pin")));
});
