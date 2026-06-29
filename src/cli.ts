#!/usr/bin/env node
import { Command } from "commander";
import pLimit from "p-limit";
import { loadConfig } from "./config.js";
import { createLogger } from "./logger.js";
import { runPath } from "./runner.js";
import { expandPath } from "./workspace.js";
import { createNotifier } from "./notifiers/index.js";
import type { LogFormat, PathResult, NotificationPayload } from "./types.js";

const program = new Command();

program
  .name("iac-drift")
  .description("IaC drift detection CLI using OpenTofu")
  .version("0.1.0")
  .option(
    "-c, --config <path>",
    "Path to the YAML config file",
    "./iac-drift.yaml",
  )
  .option(
    "-f, --log-format <format>",
    "Log output format: pretty (default) or json",
    "pretty",
  )
  .action(async (options: { config: string; logFormat: string }) => {
    const format = options.logFormat as LogFormat;
    const logger = createLogger(format);

    const config = (() => {
      try {
        return loadConfig(options.config);
      } catch (err) {
        logger.error("Failed to load config", {
          error: (err as Error).message,
        });
        process.exit(1);
      }
    })();

    const concurrency = config.concurrency ?? 3;
    const limit = pLimit(concurrency);
    const notifiers = (config.notifications ?? []).map(createNotifier);

    let flatPaths: Awaited<ReturnType<typeof expandPath>>;
    try {
      flatPaths = (
        await Promise.all(config.paths.map((p) => expandPath(p, logger)))
      ).flat();
    } catch (err) {
      logger.error("Failed to expand workspace paths", {
        error: (err as Error).message,
      });
      process.exit(1);
    }

    logger.info("Starting IaC drift detection", {
      configuredPaths: config.paths.length,
      expandedPaths: flatPaths.length,
      concurrency,
      notifiers: (config.notifications ?? []).map((n) => n.type),
    });

    const tasks = flatPaths.map((pathConfig) =>
      limit(() => runPath(pathConfig, logger)),
    );
    const results: PathResult[] = await Promise.all(tasks);

    const actionable = results.filter((r) => r.status !== "clean");

    for (const result of actionable) {
      const payload: NotificationPayload = {
        status: result.status,
        path: result.path,
        name: result.name,
        summary: result.summary,
        error: result.error,
        timestamp: new Date().toISOString(),
      };

      for (const notifier of notifiers) {
        try {
          await notifier.send(payload);
        } catch (err) {
          logger.error("Failed to send notification", {
            error: (err as Error).message,
            name: result.name,
          });
        }
      }
    }

    const clean = results.filter((r) => r.status === "clean").length;
    const drift = results.filter((r) => r.status === "drift").length;
    const errors = results.filter((r) => r.status === "error").length;

    logger.info("Drift detection complete", {
      total: results.length,
      clean,
      drift,
      errors,
    });

    if (actionable.length > 0) {
      process.exit(1);
    }
  });

program.parse();
