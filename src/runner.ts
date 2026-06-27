import { spawn } from "child_process";
import { resolve } from "path";
import type { PathConfig, PathResult } from "./types.js";
import type { Logger } from "./logger.js";
import { parsePlanSummary } from "./drift.js";

interface CommandResult {
  exitCode: number;
  stdout: string;
  stderr: string;
}

/**
 * Spawns a subprocess and collects its stdout, stderr, and exit code.
 *
 * @param command - Executable to run (e.g. `tofu`).
 * @param args - Arguments to pass to the executable.
 * @param cwd - Working directory for the subprocess.
 * @param env - Additional environment variables merged on top of `process.env`.
 */
function runCommand(
  command: string,
  args: string[],
  cwd: string,
  env?: Record<string, string>,
): Promise<CommandResult> {
  return new Promise((res, rej) => {
    const proc = spawn(command, args, { cwd, env: { ...process.env, ...env } });
    let stdout = "";
    let stderr = "";

    proc.stdout.on("data", (chunk: Buffer) => {
      stdout += chunk.toString();
    });
    proc.stderr.on("data", (chunk: Buffer) => {
      stderr += chunk.toString();
    });
    proc.on("close", (code: number | null) => {
      res({ exitCode: code ?? 1, stdout, stderr });
    });
    proc.on("error", (err: Error) => {
      rej(err);
    });
  });
}

/**
 * Runs `tofu init` followed by `tofu plan -detailed-exitcode` for a single path.
 *
 * Exit code semantics for `tofu plan -detailed-exitcode`:
 *   0 = succeeded with no diff
 *   1 = error
 *   2 = succeeded with non-empty diff (drift detected)
 *
 * @param pathConfig - The path configuration entry from the config file.
 * @param logger - Logger instance for status output.
 */
export async function runPath(
  pathConfig: PathConfig,
  logger: Logger,
): Promise<PathResult> {
  const name = pathConfig.name ?? pathConfig.path;
  const absolutePath = resolve(pathConfig.path);
  const startMs = Date.now();

  logger.info("Starting drift check", { name, path: absolutePath });

  const initResult = await runCommand(
    "tofu",
    ["init", "-input=false", "-reconfigure"],
    absolutePath,
    pathConfig.env,
  );

  if (initResult.exitCode !== 0) {
    const error = `tofu init failed:\n${initResult.stderr.trim()}`;
    logger.error("tofu init failed", {
      name,
      stderr: initResult.stderr.trim(),
    });
    return {
      path: absolutePath,
      name,
      status: "error",
      error,
      durationMs: Date.now() - startMs,
    };
  }

  logger.info("tofu init succeeded", { name });

  const planResult = await runCommand(
    "tofu",
    ["plan", "-input=false", "-detailed-exitcode"],
    absolutePath,
    pathConfig.env,
  );

  const durationMs = Date.now() - startMs;

  if (planResult.exitCode === 0) {
    logger.info("No drift detected", { name, durationMs });
    return { path: absolutePath, name, status: "clean", durationMs };
  }

  if (planResult.exitCode === 2) {
    const summary = parsePlanSummary(planResult.stdout) ?? undefined;
    logger.warn("Drift detected", { name, summary, durationMs });
    return { path: absolutePath, name, status: "drift", summary, durationMs };
  }

  const error = `tofu plan failed:\n${planResult.stderr.trim()}`;
  logger.error("tofu plan failed", { name, stderr: planResult.stderr.trim() });
  return { path: absolutePath, name, status: "error", error, durationMs };
}
