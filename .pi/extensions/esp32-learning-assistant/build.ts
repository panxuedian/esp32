import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { BuildResult, ExperimentInfo } from "./types.ts";

export interface ExecResult {
  stdout: string;
  stderr: string;
  code: number;
}

export type ExecCommand = (
  command: string,
  args: string[],
  options: { cwd: string; signal?: AbortSignal; timeout: number },
) => Promise<ExecResult>;

export function summarizeBuildOutput(
  output: string,
  maxLines = 120,
  maxBytes = 16 * 1024,
): string {
  const normalized = output.replace(/\r\n/g, "\n").trimEnd();
  if (!normalized) return "No build output";
  const allLines = normalized.split("\n");
  let lines = allLines.slice(-maxLines);
  while (lines.length > 1 && Buffer.byteLength(lines.join("\n"), "utf8") > maxBytes - 100) {
    lines.shift();
  }
  const truncated = lines.length < allLines.length || Buffer.byteLength(normalized, "utf8") > maxBytes;
  const content = lines.join("\n");
  return truncated ? `[Output truncated; showing final ${lines.length} of ${allLines.length} lines]\n${content}` : content;
}

export async function runPlatformioBuild(options: {
  experiment: ExperimentInfo;
  runtimeRoot: string;
  exec: ExecCommand;
  signal?: AbortSignal;
  now?: () => Date;
}): Promise<BuildResult> {
  const now = options.now ?? (() => new Date());
  const started = now();
  try {
    const result = await options.exec("pio", ["run"], {
      cwd: options.experiment.directory,
      signal: options.signal,
      timeout: 180000,
    });
    const finished = now();
    const combined = `${result.stdout}${result.stderr ? `${result.stdout && !result.stdout.endsWith("\n") ? "\n" : ""}${result.stderr}` : ""}`;
    const logsDirectory = join(options.runtimeRoot, "build-logs");
    await mkdir(logsDirectory, { recursive: true });
    const safeStamp = started.toISOString().replace(/[:.]/g, "-");
    const logPath = join(logsDirectory, `${options.experiment.key}-${safeStamp}.log`);
    await writeFile(logPath, combined, "utf8");
    return {
      status: result.code === 0 ? "passed" : "failed",
      startedAt: started.toISOString(),
      finishedAt: finished.toISOString(),
      durationMs: Math.max(0, finished.getTime() - started.getTime()),
      exitCode: result.code,
      summary: summarizeBuildOutput(combined),
      logPath,
    };
  } catch (error) {
    const finished = now();
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    return {
      status: "unavailable",
      startedAt: started.toISOString(),
      finishedAt: finished.toISOString(),
      durationMs: Math.max(0, finished.getTime() - started.getTime()),
      exitCode: null,
      summary: "PlatformIO CLI (pio) is unavailable. Install PlatformIO and try again.",
    };
  }
}
