import assert from "node:assert/strict";
import { access, mkdtemp, mkdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import type { ActiveSession, ExperimentInfo } from "../types.ts";
import {
  ProgressCorruptError,
  createInitialProgress,
  deleteDraft,
  loadDraft,
  loadProgress,
  saveDraft,
  saveProgress,
  validateMastery,
} from "../state.ts";

const experiments: ExperimentInfo[] = [{
  id: 1,
  key: "01-blink",
  title: "LED 闪烁",
  directory: "/tmp/experiments/01-blink",
  knowledgePoints: ["GPIO"],
  missingFiles: [],
}];

const draft: ActiveSession = {
  schemaVersion: 1,
  experimentKey: "01-blink",
  startedAt: "2026-08-01T10:00:00.000Z",
  phase: "introduction",
  notes: [],
  build: null,
  simulation: "not_checked",
  mastery: null,
  reflection: "",
  quiz: null,
  completion: null,
  gitStart: null,
};

test("creates initial unassessed progress", () => {
  const progress = createInitialProgress(experiments, "2026-08-01T10:00:00.000Z");
  assert.equal(progress.schemaVersion, 1);
  assert.deepEqual(progress.recentSessions, []);
  assert.deepEqual(progress.experiments["01-blink"], {
    status: "unassessed",
    mastery: null,
    lastStudiedAt: null,
    sessionCount: 0,
    build: "unknown",
    simulation: "not_checked",
    knowledgePoints: ["GPIO"],
  });
});

test("initializes, saves, and reloads progress", async () => {
  const root = await mkdtemp(join(tmpdir(), "learning-state-"));
  const initial = await loadProgress(root, experiments);
  initial.experiments["01-blink"].status = "learning";
  await saveProgress(root, initial);

  const text = await readFile(join(root, "learning", "progress.json"), "utf8");
  assert.ok(text.endsWith("\n"));
  const loaded = await loadProgress(root, experiments);
  assert.equal(loaded.experiments["01-blink"].status, "learning");
});

test("backs up corrupt progress and refuses replacement", async () => {
  const root = await mkdtemp(join(tmpdir(), "learning-corrupt-"));
  await mkdir(join(root, "learning"), { recursive: true });
  const path = join(root, "learning", "progress.json");
  await writeFile(path, "{broken", "utf8");

  let backup = "";
  await assert.rejects(
    () => loadProgress(root, experiments),
    (error: unknown) => {
      assert.ok(error instanceof ProgressCorruptError);
      backup = error.backupPath;
      return true;
    },
  );
  assert.equal(await readFile(backup, "utf8"), "{broken");
  await assert.rejects(() => access(path));
});

test("persists and deletes recoverable draft", async () => {
  const root = await mkdtemp(join(tmpdir(), "learning-draft-"));
  assert.equal(await loadDraft(root), null);
  await saveDraft(root, draft);
  assert.deepEqual(await loadDraft(root), draft);
  await deleteDraft(root);
  assert.equal(await loadDraft(root), null);
});

test("validates mastery as an integer from zero to five", () => {
  for (let value = 0; value <= 5; value++) assert.equal(validateMastery(value), value);
  assert.throws(() => validateMastery(-1), /0.*5/);
  assert.throws(() => validateMastery(6), /0.*5/);
  assert.throws(() => validateMastery(2.5), /integer/);
});
