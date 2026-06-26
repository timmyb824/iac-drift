import type { SlackNotifierConfig, NotificationPayload } from '../types.js';
import type { NotificationProvider } from './types.js';

/**
 * Formats the notification payload as a Slack message string.
 */
function formatMessage(payload: NotificationPayload): string {
  if (payload.status === 'drift') {
    return `🔀 *Drift detected* in \`${payload.name}\`\n${payload.summary ?? 'Changes detected'}`;
  }
  return `❌ *Error* in \`${payload.name}\`\n${payload.error ?? 'Unknown error'}`;
}

/** Sends notifications via a Slack Incoming Webhook. */
export class SlackNotifier implements NotificationProvider {
  /** @param config - Slack notifier configuration from the YAML config file. */
  constructor(private readonly config: SlackNotifierConfig) {}

  /** @inheritdoc */
  async send(payload: NotificationPayload): Promise<void> {
    const response = await fetch(this.config.webhook_url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: formatMessage(payload) }),
    });

    if (!response.ok) {
      throw new Error(`Slack notification failed: ${response.status} ${response.statusText}`);
    }
  }
}
