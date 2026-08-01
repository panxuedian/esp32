import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve, join } from "node:path";
import test from "node:test";
import { discoverExperiments } from "../experiments.ts";
import { loadProgress } from "../state.ts";

const root = resolve(import.meta.dirname, "../../../..");

test("repository experiments and initial progress stay synchronized", async () => {
  const experiments = await discoverExperiments(root);
  assert.ok(experiments.some((item) => item.key === "01-blink"));
  assert.ok(experiments.some((item) => item.key === "20-led-running"));
  assert.deepEqual(experiments.flatMap((item) => item.missingFiles.map((file) => `${item.key}/${file}`)), []);

  const progress = await loadProgress(root, experiments);
  assert.equal(progress.schemaVersion, 1);
  assert.deepEqual(progress.recentSessions, []);
  for (const experiment of experiments) assert.ok(progress.experiments[experiment.key]);
  for (const item of Object.values(progress.experiments)) {
    assert.equal(item.status, "unassessed");
    assert.equal(item.mastery, null);
    assert.equal(item.build, "unknown");
    assert.equal(item.simulation, "not_checked");
  }
});

test("project teaching skill has valid identifying frontmatter", async () => {
  const skill = await readFile(join(root, ".pi", "skills", "esp32-learning-guide", "SKILL.md"), "utf8");
  assert.match(skill, /^---\r?\nname: esp32-learning-guide\r?\ndescription: .+\r?\n---/);
});
