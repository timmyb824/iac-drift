import type { WebhookNotifierConfig, NotificationPayload } from '../types.js';
import type { NotificationProvider } from './types.js';

/** Sends drift/error notifications as JSON POST requests to an arbitrary URL. */
export class WebhookNotifier implements NotificationProvider {
  /** @param config - Webhook notifier configuration from the YAML config file. */
  constructor(private readonly config: WebhookNotifierConfig) {}

  /** @inheritdoc */
  async send(payload: NotificationPayload): Promise<void> {
    const method = this.config.method ?? 'POST';
    const response = await fetch(this.config.url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...this.config.headers,
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw new Error(`Webhook request failed: ${response.status} ${response.statusText}`);
    }
  }
}
