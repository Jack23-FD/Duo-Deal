import { message } from 'antd';

let socket = null;
let reconnectTimer = null;
let shouldReconnect = false;

const resolveWsUrl = (token) => {
  const apiUrl = import.meta.env.VITE_API_URL;
  let base;
  if (apiUrl && apiUrl.startsWith('http')) {
    base = apiUrl.replace(/\/api\/?$/, '').replace(/^http/, 'ws');
  } else if (typeof window !== 'undefined') {
    const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    base = isLocal
      ? 'ws://localhost:8080'
      : `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}`;
  } else {
    base = 'ws://localhost:8080';
  }
  return `${base}/ws/notifications?token=${encodeURIComponent(token)}`;
};

export const connectNotificationSocket = () => {
  const token = localStorage.getItem('token');
  if (!token) return;

  shouldReconnect = true;
  if (socket && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)) {
    return;
  }

  try {
    socket = new WebSocket(resolveWsUrl(token));

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data?.type === 'NOTIFICATION' && data.message) {
          message.info(data.message);
          window.dispatchEvent(new Event('activity_saved'));
          window.dispatchEvent(new CustomEvent('ws_notification', { detail: data }));
        }
      } catch {
        // Ignore malformed socket frames
      }
    };

    socket.onclose = () => {
      socket = null;
      if (shouldReconnect && localStorage.getItem('token')) {
        clearTimeout(reconnectTimer);
        reconnectTimer = setTimeout(connectNotificationSocket, 5000);
      }
    };

    socket.onerror = () => {
      socket?.close();
    };
  } catch {
    // Ignore connection errors when offline
  }
};

export const disconnectNotificationSocket = () => {
  shouldReconnect = false;
  clearTimeout(reconnectTimer);
  if (socket) {
    socket.close();
    socket = null;
  }
};
