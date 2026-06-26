import type { NotificationPayload } from '../types.js';

/** Contract that all notification provider implementations must satisfy. */
export interface NotificationProvider {
  /**
   * Sends a notification for the given drift or error payload.
   *
   * @throws {Error} If the notification request fails.
   */
  send(payload: NotificationPayload): Promise<void>;
}
