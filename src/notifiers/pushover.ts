import type { PushoverNotifierConfig, NotificationPayload, DriftStatus } from '../types.js';
import type { NotificationProvider } from './types.js';

const PUSHOVER_API_URL = 'https://api.pushover.net/1/messages.json';

/** Maps drift status to a Pushover notification title. */
function formatTitle(status: DriftStatus): string {
  return status === 'drift' ? 'IaC Drift Detected' : 'IaC Plan Error';
}

/** Formats the notification body for Pushover. */
function formatMessage(payload: NotificationPayload): string {
  if (payload.status === 'drift') {
    return `Drift in ${payload.name}: ${payload.summary ?? 'Changes detected'}`;
  }
  return `Error in ${payload.name}: ${payload.error ?? 'Unknown error'}`;
}

/** Sends notifications via the Pushover API. */
export class PushoverNotifier implements NotificationProvider {
  /** @param config - Pushover notifier configuration from the YAML config file. */
  constructor(private readonly config: PushoverNotifierConfig) {}

  /** @inheritdoc */
  async send(payload: NotificationPayload): Promise<void> {
    const body = new URLSearchParams({
      token: this.config.api_token,
      user: this.config.user_key,
      title: formatTitle(payload.status),
      message: formatMessage(payload),
    });

    const response = await fetch(PUSHOVER_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });

    if (!response.ok) {
      throw new Error(`Pushover notification failed: ${response.status} ${response.statusText}`);
    }
  }
}
