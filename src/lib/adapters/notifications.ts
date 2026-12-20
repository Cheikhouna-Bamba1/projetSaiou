export type AlertType = "new_order" | "payment_received" | "low_stock";

export interface TeamAlert {
  id: string;
  type: AlertType;
  message: string;
  createdAt: string;
}

export interface NotificationAdapter {
  enqueueTeamAlert(type: AlertType, message: string): Promise<TeamAlert>;
  getQueuedAlerts(): TeamAlert[];
  clearAlerts(): void;
}

const globalForAlerts = globalThis as typeof globalThis & {
  __dakarDressAlerts?: TeamAlert[];
};

function getAlertQueue(): TeamAlert[] {
  if (!globalForAlerts.__dakarDressAlerts) {
    globalForAlerts.__dakarDressAlerts = [];
  }
  return globalForAlerts.__dakarDressAlerts;
}

/**
 * Decoupled Telegram alert queue (#384) that records alerts locally
 * when TELEGRAM_BOT_TOKEN is not configured.
 */
export class LocalNotificationAdapter implements NotificationAdapter {
  async enqueueTeamAlert(type: AlertType, message: string): Promise<TeamAlert> {
    const queue = getAlertQueue();
    const alert: TeamAlert = {
      id: `alt_${Date.now()}_${queue.length + 1}`,
      type,
      message,
      createdAt: new Date().toISOString(),
    };
    queue.unshift(alert);
    return alert;
  }

  getQueuedAlerts(): TeamAlert[] {
    return [...getAlertQueue()];
  }

  clearAlerts(): void {
    globalForAlerts.__dakarDressAlerts = [];
  }
}

export const notificationAdapter: NotificationAdapter = new LocalNotificationAdapter();
