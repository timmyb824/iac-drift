import { readdir } from "fs/promises";
import type { Dirent } from "node:fs";
import { join, resolve } from "path";
import type { PathConfig } from "./types.js";
import type { Logger } from "./logger.js";

/**
 * Expands a path config entry into one entry per immediate subdirectory when
 * `workspace: true` is set. Non-workspace entries are returned as-is.
 *
 * Each expanded child inherits the parent's `env`. Hidden directories
 * (prefixed with `.`) are skipped.
 *
 * @param pathConfig - The path configuration entry from the config file.
 * @param logger - Logger instance for status output.
 */
export async function expandPath(
  pathConfig: PathConfig,
  logger: Logger,
): Promise<PathConfig[]> {
  if (!pathConfig.workspace) {
    return [pathConfig];
  }

  const absolutePath = resolve(pathConfig.path);
  const parentName = pathConfig.name ?? absolutePath;

  let entries: Dirent[];
  try {
    entries = await readdir(absolutePath, { withFileTypes: true });
  } catch (err) {
    throw new Error(
      `Workspace path "${absolutePath}" is not readable: ${(err as Error).message}`,
    );
  }

  const excluded = new Set(pathConfig.exclude_dirs ?? []);

  const children: PathConfig[] = entries
    .filter((e) => {
      if (!e.isDirectory() || e.name.startsWith(".")) return false;
      if (excluded.has(e.name)) {
        logger.info("Skipping excluded workspace subdirectory", {
          name: parentName,
          dir: e.name,
        });
        return false;
      }
      return true;
    })
    .map((e) => ({
      path: join(absolutePath, e.name),
      name: `${parentName}/${e.name}`,
      env: pathConfig.env,
    }));

  if (children.length === 0) {
    logger.warn("Workspace has no subdirectories to check", {
      name: parentName,
      path: absolutePath,
    });
  } else {
    logger.info("Expanded workspace", {
      name: parentName,
      count: children.length,
      ...(excluded.size > 0 && { excluded: [...excluded] }),
    });
  }

  return children;
}
