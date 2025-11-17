export type NotificationMessage = {
  type: string;
  notification_data?: any;
};

export function openNotificationsSocket(
  getToken: () => string | null,
  onMessage: (msg: NotificationMessage) => void,
): WebSocket | null {
  try {
    const token = getToken();
    if (!token) return null;

    // Use same origin; Nginx proxies /ws to backend
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const wsUrl = origin.replace(/^http/, 'ws') + `/ws?token=${encodeURIComponent(token)}`;

    const ws = new WebSocket(wsUrl);

    ws.onmessage = (ev) => {
      try {
        const data = JSON.parse(ev.data);
        onMessage(data);
      } catch {
        // ignore non-JSON messages (e.g., vote_update broadcast)
      }
    };

    ws.onclose = () => {
      // Best-effort: let caller decide about reconnection policy if needed
    };

    return ws;
  } catch {
    return null;
  }
}
