import assert from "node:assert/strict";
import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import type { ExperimentInfo } from "../types.ts";
import { runPlatformioBuild, summarizeBuildOutput, type ExecCommand } from "../build.ts";

const experiment: ExperimentInfo = {
  id: 1,
  key: "01-blink",
  title: "LED 闪烁",
  directory: "/repo/experiments/01-blink",
  knowledgePoints: [],
  missingFiles: [],
};

function clock(): () => Date {
  const values = [new Date("2026-08-01T10:00:00.000Z"), new Date("2026-08-01T10:00:02.000Z")];
  return () => values.shift() ?? values[values.length - 1];
}

test("records a successful PlatformIO build and full log", async () => {
  const runtimeRoot = await mkdtemp(join(tmpdir(), "build-log-"));
  const exec: ExecCommand = async (command, args, options) => {
    assert.equal(command, "pio");
    assert.deepEqual(args, ["run"]);
    assert.equal(options.cwd, experiment.directory);
    return { stdout: "compile\n[SUCCESS]\n", stderr: "", code: 0 };
  };

  const result = await runPlatformioBuild({ experiment, runtimeRoot, exec, now: clock() });

  assert.equal(result.status, "passed");
  assert.equal(result.durationMs, 2000);
  assert.match(result.summary, /SUCCESS/);
  assert.equal(await readFile(result.logPath!, "utf8"), "compile\n[SUCCESS]\n");
});

test("records failed and unavailable builds distinctly", async () => {
  const runtimeRoot = await mkdtemp(join(tmpdir(), "build-fail-"));
  const failed = await runPlatformioBuild({
    experiment,
    runtimeRoot,
    exec: async () => ({ stdout: "", stderr: "main.cpp:9: error: bad pin", code: 1 }),
    now: clock(),
  });
  assert.equal(failed.status, "failed");
  assert.equal(failed.exitCode, 1);
  assert.match(failed.summary, /bad pin/);

  const missing = Object.assign(new Error("spawn pio ENOENT"), { code: "ENOENT" });
  const unavailable = await runPlatformioBuild({
    experiment,
    runtimeRoot,
    exec: async () => { throw missing; },
    now: clock(),
  });
  assert.equal(unavailable.status, "unavailable");
  assert.equal(unavailable.exitCode, null);
});

test("keeps bounded tail output with a truncation notice", () => {
  const output = Array.from({ length: 3000 }, (_, index) => `line ${index}`).join("\n");
  const summary = summarizeBuildOutput(output, 120, 16 * 1024);
  assert.ok(summary.split("\n").length <= 121);
  assert.ok(Buffer.byteLength(summary) <= 16 * 1024 + 200);
  assert.match(summary, /truncated/);
  assert.match(summary, /line 2999/);
});
