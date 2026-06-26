import { readFileSync } from 'fs';
import { resolve } from 'path';
import yaml from 'js-yaml';
import type { Config } from './types.js';

/**
 * Replaces `${VAR_NAME}` placeholders in a string with the corresponding
 * environment variable value.
 *
 * @throws {Error} If a referenced environment variable is not set.
 */
function interpolateEnvVars(value: string): string {
  return value.replace(/\$\{([^}]+)\}/g, (_match: string, key: string) => {
    const envValue = process.env[key];
    if (envValue === undefined) {
      throw new Error(`Environment variable "${key}" is not set`);
    }
    return envValue;
  });
}

/**
 * Recursively walks an object and interpolates env vars in all string values.
 */
function interpolateObject<T>(obj: T): T {
  if (typeof obj === 'string') {
    return interpolateEnvVars(obj) as unknown as T;
  }
  if (Array.isArray(obj)) {
    return obj.map(interpolateObject) as unknown as T;
  }
  if (obj !== null && typeof obj === 'object') {
    return Object.fromEntries(
      Object.entries(obj).map(([k, v]) => [k, interpolateObject(v)]),
    ) as T;
  }
  return obj;
}

/**
 * Loads, parses, and validates the YAML config file.
 * Environment variable references (`${VAR}`) in string values are interpolated.
 *
 * @param configPath - Absolute or relative path to the config file.
 * @throws {Error} If the file cannot be read, is invalid YAML, or fails validation.
 */
export function loadConfig(configPath: string): Config {
  const absolutePath = resolve(configPath);
  const raw = readFileSync(absolutePath, 'utf-8');
  const parsed = yaml.load(raw) as Config;

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Config file is empty or invalid');
  }

  if (!Array.isArray(parsed.paths) || parsed.paths.length === 0) {
    throw new Error('Config must include at least one entry under "paths"');
  }

  return interpolateObject(parsed);
}
