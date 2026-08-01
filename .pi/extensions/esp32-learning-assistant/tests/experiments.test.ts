import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import {
  discoverExperiments,
  experimentFromChangedPaths,
  experimentFromCwd,
  loadExperimentContext,
  resolveExperiment,
} from "../experiments.ts";

async function createExperiment(root: string, name: string, complete = true): Promise<string> {
  const directory = join(root, "experiments", name);
  await mkdir(join(directory, "src"), { recursive: true });
  await writeFile(join(directory, "platformio.ini"), "[env:esp32dev]\n", "utf8");
  await writeFile(join(directory, "wokwi.toml"), "[wokwi]\n", "utf8");
  if (complete) await writeFile(join(directory, "diagram.json"), "{}\n", "utf8");
  await writeFile(join(directory, "src", "main.cpp"), "#include <Arduino.h>\n", "utf8");
  await writeFile(
    join(directory, "README.md"),
    `# 实验 ${name.slice(0, 2)}：LED 闪烁\n\n**知识点**：GPIO 输出、串口\n`,
    "utf8",
  );
  return directory;
}

test("discovers valid and incomplete experiments in numeric order", async () => {
  const root = await mkdtemp(join(tmpdir(), "esp32-experiments-"));
  const validDirectory = await createExperiment(root, "01-blink");
  await createExperiment(root, "02-broken", false);

  const items = await discoverExperiments(root);

  assert.deepEqual(items[0], {
    id: 1,
    key: "01-blink",
    title: "LED 闪烁",
    directory: validDirectory,
    knowledgePoints: ["GPIO 输出", "串口"],
    missingFiles: [],
  });
  assert.deepEqual(items[1].missingFiles, ["diagram.json"]);
});

test("resolves experiments by id, key, cwd, and unique changed paths", async () => {
  const root = await mkdtemp(join(tmpdir(), "esp32-resolve-"));
  const firstDirectory = await createExperiment(root, "01-blink");
  await createExperiment(root, "02-button");
  const items = await discoverExperiments(root);

  assert.equal(resolveExperiment(items, "1")?.key, "01-blink");
  assert.equal(resolveExperiment(items, "01-blink")?.key, "01-blink");
  assert.equal(experimentFromCwd(items, join(firstDirectory, "src"))?.key, "01-blink");
  assert.equal(experimentFromChangedPaths(items, ["experiments/02-button/src/main.cpp"])?.key, "02-button");
  assert.equal(
    experimentFromChangedPaths(items, [
      "experiments/01-blink/src/main.cpp",
      "experiments/02-button/README.md",
    ]),
    undefined,
  );
});

test("rejects loading context for an incomplete experiment", async () => {
  const root = await mkdtemp(join(tmpdir(), "esp32-context-"));
  await createExperiment(root, "02-broken", false);
  const [broken] = await discoverExperiments(root);

  await assert.rejects(() => loadExperimentContext(broken), /diagram\.json/);
});
