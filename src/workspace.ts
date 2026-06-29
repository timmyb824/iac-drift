import { readdir, stat } from "fs/promises";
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

  let entries: string[];
  try {
    entries = await readdir(absolutePath);
  } catch (err) {
    logger.error("Failed to read workspace directory", {
      path: absolutePath,
      error: (err as Error).message,
    });
    return [];
  }

  const children: PathConfig[] = [];

  for (const entry of entries) {
    if (entry.startsWith(".")) continue;

    const fullPath = join(absolutePath, entry);
    try {
      const info = await stat(fullPath);
      if (info.isDirectory()) {
        children.push({
          path: fullPath,
          name: `${parentName}/${entry}`,
          env: pathConfig.env,
        });
      }
    } catch {
      // skip unreadable entries
    }
  }

  if (children.length === 0) {
    logger.warn("Workspace has no subdirectories", {
      name: parentName,
      path: absolutePath,
    });
  } else {
    logger.info("Expanded workspace", {
      name: parentName,
      count: children.length,
    });
  }

  return children;
}
