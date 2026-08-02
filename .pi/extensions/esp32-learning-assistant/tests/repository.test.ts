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
  assert.ok(progress.recentSessions.length <= 20);
  for (const summary of progress.recentSessions) {
    assert.ok(experiments.some((experiment) => experiment.key === summary.experimentKey));
    assert.ok(summary.mastery >= 0 && summary.mastery <= 5);
  }
  for (const experiment of experiments) assert.ok(progress.experiments[experiment.key]);
  for (const item of Object.values(progress.experiments)) {
    assert.ok(["unassessed", "learning", "completed"].includes(item.status));
    assert.ok(item.mastery === null || (item.mastery >= 0 && item.mastery <= 5));
    assert.ok(["unknown", "passed", "failed", "unavailable"].includes(item.build));
    assert.ok(["not_checked", "passed", "failed"].includes(item.simulation));
  }
});

test("project teaching skill has valid identifying frontmatter", async () => {
  const skill = await readFile(join(root, ".pi", "skills", "esp32-learning-guide", "SKILL.md"), "utf8");
  assert.match(skill, /^---\r?\nname: esp32-learning-guide\r?\ndescription: .+\r?\n---/);
});

test("roadmap resources and builder skill are valid", async () => {
  const base = JSON.parse(await readFile(join(root, ".pi", "learning", "base-roadmap.json"), "utf8"));
  const profile = JSON.parse(await readFile(join(root, "learning", "profile.json"), "utf8"));
  const roadmap = JSON.parse(await readFile(join(root, "learning", "roadmap.json"), "utf8"));
  assert.equal(base.schemaVersion, 1);
  assert.equal(new Set(base.nodes.map((node: { id: string }) => node.id)).size, base.nodes.length);
  for (let id = 1; id <= 20; id++) assert.ok(base.nodes.some((node: { experimentKey: string | null }) => node.experimentKey?.startsWith(`${String(id).padStart(2, "0")}-`)));
  assert.ok(base.nodes.some((node: { experimentKey: string | null }) => node.experimentKey === "21-pwm-breathing-led"));
  assert.equal(profile.schemaVersion, 1);
  assert.equal(roadmap.schemaVersion, 1);
  const skill = await readFile(join(root, ".pi", "skills", "esp32-chapter-builder", "SKILL.md"), "utf8");
  assert.match(skill, /^---\r?\nname: esp32-chapter-builder\r?\ndescription: .+\r?\n---/);
});
