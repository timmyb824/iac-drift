import type { TelegramNotifierConfig, NotificationPayload } from '../types.js';
import type { NotificationProvider } from './types.js';

/** Formats the notification body as HTML for Telegram's parse_mode. */
function formatMessage(payload: NotificationPayload): string {
  if (payload.status === 'drift') {
    return `🔀 <b>Drift detected</b> in <code>${payload.name}</code>\n${payload.summary ?? 'Changes detected'}`;
  }
  return `❌ <b>Error</b> in <code>${payload.name}</code>\n${payload.error ?? 'Unknown error'}`;
}

/** Sends notifications via the Telegram Bot API. */
export class TelegramNotifier implements NotificationProvider {
  /** @param config - Telegram notifier configuration from the YAML config file. */
  constructor(private readonly config: TelegramNotifierConfig) {}

  /** @inheritdoc */
  async send(payload: NotificationPayload): Promise<void> {
    const url = `https://api.telegram.org/bot${this.config.bot_token}/sendMessage`;

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: this.config.chat_id,
        text: formatMessage(payload),
        parse_mode: 'HTML',
      }),
    });

    if (!response.ok) {
      throw new Error(`Telegram notification failed: ${response.status} ${response.statusText}`);
    }
  }
}
