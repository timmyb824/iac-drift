/** Log output format. */
export type LogFormat = "pretty" | "json";

/** Status of a drift check for a single path. */
export type DriftStatus = "clean" | "drift" | "error";

/** A single monitored OpenTofu path. */
export interface PathConfig {
  /** Filesystem path to the OpenTofu module directory. */
  path: string;
  /** Human-readable label used in notifications and logs. */
  name?: string;
  /** Environment variables merged into the tofu subprocess environment. Supports ${VAR} interpolation. */
  env?: Record<string, string>;
  /** When true, each immediate subdirectory of path is treated as a separate module to check. */
  workspace?: boolean;
  /** Subdirectory names to skip when workspace is true (e.g. ["Archive", "temp"]). */
  exclude_dirs?: string[];
}

export interface SlackNotifierConfig {
  type: "slack";
  webhook_url: string;
}

export interface TelegramNotifierConfig {
  type: "telegram";
  bot_token: string;
  chat_id: string;
}

export interface PushoverNotifierConfig {
  type: "pushover";
  user_key: string;
  api_token: string;
}

export interface WebhookNotifierConfig {
  type: "webhook";
  url: string;
  method?: string;
  headers?: Record<string, string>;
}

export type NotifierConfig =
  | SlackNotifierConfig
  | TelegramNotifierConfig
  | PushoverNotifierConfig
  | WebhookNotifierConfig;

/** Root configuration file structure. */
export interface Config {
  /** Max number of paths to check concurrently. Defaults to 3. */
  concurrency?: number;
  paths: PathConfig[];
  notifications?: NotifierConfig[];
}

/** Result of running drift detection on a single path. */
export interface PathResult {
  path: string;
  name: string;
  status: DriftStatus;
  /** Parsed plan summary line, e.g. "Plan: 1 to add, 2 to destroy." */
  summary?: string;
  error?: string;
  durationMs: number;
}

/** Payload sent to notification providers. */
export interface NotificationPayload {
  status: DriftStatus;
  path: string;
  name: string;
  summary?: string;
  error?: string;
  timestamp: string;
}
