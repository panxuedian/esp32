import assert from "node:assert/strict";
import { access, mkdtemp, mkdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { applyChapterProposal, captureChapterBase, nextExperimentId } from "../chapter-writer.ts";
import type { LearningRoadmap } from "../types.ts";
import { chapterProposal } from "./chapter-fixture.ts";

async function fixture(): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), "chapter-writer-"));
  await mkdir(join(root, "experiments", "20-existing"), { recursive: true });
  await mkdir(join(root, "learning"), { recursive: true });
  await writeFile(join(root, "README.md"), "# Repo\n\n| 目录 | 实验 | 知识点 |\n|---|---|---|\n| [experiments/20-existing](experiments/20-existing) | Existing | GPIO |\n\n---\n", "utf8");
  await writeFile(join(root, "experiments", "README.md"), "# Experiments\n\n- **20-existing** - Existing\n\n## 运行方式\n", "utf8");
  const roadmap: LearningRoadmap = { schemaVersion: 1, baseVersion: 1, goal: "", nodes: [{ id: "tasks", title: "Tasks", phase: "concurrency", prerequisites: [], concepts: [], tags: [], experimentKey: "20-existing", source: "core" }] };
  await writeFile(join(root, "learning", "roadmap.json"), `${JSON.stringify(roadmap, null, 2)}\n`, "utf8");
  await writeFile(join(root, "unrelated.txt"), "keep", "utf8");
  return root;
}

test("selects the next two digit experiment id", () => {
  assert.equal(nextExperimentId(["01-a", "21-b"]), 22);
  assert.throws(() => nextExperimentId(["99-last"]), /two-digit/);
});

test("creates exactly one chapter and updates indexes and roadmap", async () => {
  const root = await fixture();
  const base = await captureChapterBase(root);
  const withPlaceholder = { ...chapterProposal, files: { ...chapterProposal.files, mainCpp: `${chapterProposal.files.mainCpp}\n// CONNECTION NN\n` } };
  const result = await applyChapterProposal(root, withPlaceholder, base);
  assert.equal(result.experimentKey, "21-freertos-priority");
  const dir = join(root, "experiments", result.experimentKey);
  assert.equal((await readFile(join(dir, "README.md"), "utf8")).includes("实验 21"), true);
  const source = await readFile(join(dir, "src", "main.cpp"), "utf8");
  assert.equal(source.startsWith("\ufeff"), false);
  assert.match(source, /CONNECTION 21/);
  assert.match(await readFile(join(root, "README.md"), "utf8"), /21-freertos-priority/);
  assert.match(await readFile(join(root, "experiments", "README.md"), "utf8"), /21-freertos-priority/);
  const roadmap = JSON.parse(await readFile(join(root, "learning", "roadmap.json"), "utf8")) as LearningRoadmap;
  assert.equal(roadmap.nodes.find((node) => node.id === "freertos-priority")?.experimentKey, result.experimentKey);
  assert.equal(await readFile(join(root, "unrelated.txt"), "utf8"), "keep");
});

test("refuses stale indexes and existing destinations", async () => {
  const root = await fixture();
  const base = await captureChapterBase(root);
  await writeFile(join(root, "README.md"), "changed", "utf8");
  await assert.rejects(() => applyChapterProposal(root, chapterProposal, base), /changed/);
  await access(join(root, "unrelated.txt"));
});
