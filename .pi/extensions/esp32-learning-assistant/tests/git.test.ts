import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtemp, mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import test from "node:test";
import type { ExperimentInfo } from "../types.ts";
import { captureGitSnapshot, diffGitSnapshot, type GitExec } from "../git.ts";

const execFileAsync = promisify(execFile);

test("reports session changes without mutating git state", async () => {
  const root = await mkdtemp(join(tmpdir(), "learning-git-"));
  const directory = join(root, "experiments", "01-blink");
  await mkdir(join(directory, "src"), { recursive: true });
  const source = join(directory, "src", "main.cpp");
  await writeFile(source, "one\n", "utf8");
  await execFileAsync("git", ["init"], { cwd: root });
  await execFileAsync("git", ["config", "user.email", "test@example.com"], { cwd: root });
  await execFileAsync("git", ["config", "user.name", "Test"], { cwd: root });
  await execFileAsync("git", ["add", "."], { cwd: root });
  await execFileAsync("git", ["commit", "-m", "base"], { cwd: root });
  await writeFile(source, "pre-existing\n", "utf8");

  const calls: string[][] = [];
  const execGit: GitExec = async (args, cwd) => {
    calls.push(args);
    const { stdout } = await execFileAsync("git", args, { cwd });
    return stdout;
  };
  const experiment: ExperimentInfo = { id: 1, key: "01-blink", title: "Blink", directory, knowledgePoints: [], missingFiles: [] };
  const before = await captureGitSnapshot(root, experiment, execGit, () => new Date("2026-08-01T10:00:00Z"));
  await writeFile(source, "changed during session\n", "utf8");
  await writeFile(join(directory, "notes.txt"), "new\n", "utf8");

  const delta = await diffGitSnapshot(root, experiment, before, execGit);

  assert.deepEqual(delta.preExisting, ["experiments/01-blink/src/main.cpp"]);
  assert.deepEqual(delta.changedDuringSession.sort(), [
    "experiments/01-blink/notes.txt",
    "experiments/01-blink/src/main.cpp",
  ]);
  const forbidden = new Set(["add", "commit", "stash", "reset", "restore", "checkout", "clean", "rm"]);
  assert.equal(calls.some((args) => forbidden.has(args[0])), false);
});
