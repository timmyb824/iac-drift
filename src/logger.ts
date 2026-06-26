import chalk from 'chalk';
import type { LogFormat } from './types.js';

/** Structured logger interface. */
export interface Logger {
  info(message: string, data?: Record<string, unknown>): void;
  warn(message: string, data?: Record<string, unknown>): void;
  error(message: string, data?: Record<string, unknown>): void;
  debug(message: string, data?: Record<string, unknown>): void;
}

const LEVEL_PREFIX: Record<string, string> = {
  info: chalk.blue('INFO '),
  warn: chalk.yellow('WARN '),
  error: chalk.red('ERROR'),
  debug: chalk.gray('DEBUG'),
};

/**
 * Creates a logger that emits either human-readable or JSON-structured output.
 *
 * @param format - 'pretty' for terminal-friendly output, 'json' for Loki/log-aggregator ingestion.
 */
export function createLogger(format: LogFormat): Logger {
  const log = (level: string, message: string, data?: Record<string, unknown>): void => {
    if (format === 'json') {
      const entry: Record<string, unknown> = {
        timestamp: new Date().toISOString(),
        level,
        message,
        ...data,
      };
      console.log(JSON.stringify(entry));
    } else {
      const ts = chalk.gray(new Date().toISOString());
      const prefix = LEVEL_PREFIX[level] ?? level.toUpperCase();
      const dataStr =
        data && Object.keys(data).length > 0 ? `  ${chalk.gray(JSON.stringify(data))}` : '';
      const output = level === 'error' ? console.error : console.log;
      output(`${ts} ${prefix}  ${message}${dataStr}`);
    }
  };

  return {
    info: (msg, data) => log('info', msg, data),
    warn: (msg, data) => log('warn', msg, data),
    error: (msg, data) => log('error', msg, data),
    debug: (msg, data) => log('debug', msg, data),
  };
}
