import type { NotifierConfig } from '../types.js';
import type { NotificationProvider } from './types.js';
import { WebhookNotifier } from './webhook.js';
import { SlackNotifier } from './slack.js';
import { PushoverNotifier } from './pushover.js';
import { TelegramNotifier } from './telegram.js';

export type { NotificationProvider };

/**
 * Factory function that instantiates the appropriate notification provider
 * based on the `type` field in the config.
 *
 * @param config - A single notifier entry from the YAML config file.
 * @throws {Error} If the `type` value is not recognised.
 */
export function createNotifier(config: NotifierConfig): NotificationProvider {
  switch (config.type) {
    case 'webhook':
      return new WebhookNotifier(config);
    case 'slack':
      return new SlackNotifier(config);
    case 'pushover':
      return new PushoverNotifier(config);
    case 'telegram':
      return new TelegramNotifier(config);
    default: {
      const exhaustive: never = config;
      throw new Error(`Unknown notifier type: ${(exhaustive as NotifierConfig).type}`);
    }
  }
}
