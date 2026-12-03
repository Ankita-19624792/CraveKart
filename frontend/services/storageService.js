const PREFIX = 'cravekart_p0_';
export function loadState(key, fallback) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}
export function saveState(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}
export function removeState(key) {
  try {
    localStorage.removeItem(PREFIX + key);
  } catch {
    // Ignore
  }
}
export function createSyncChannel(onSync) {
  let channel = null;
  if (typeof BroadcastChannel !== 'undefined') {
    channel = new BroadcastChannel('cravekart_sync');
   channel.onmessage = (event) => {
      if (event?.data?.type === 'SYNC') {
        onSync(event.data.key);
      }
    };
  }
  const onStorage = (e) => {
    if (e.key && e.key.startsWith(PREFIX)) {
      onSync(e.key.replace(PREFIX, ''));
    }
  };
  window.addEventListener('storage', onStorage);
  return {
    notify(key) {
      if (channel) {
        channel.postMessage({ type: 'SYNC', key });
      }
    },
    destroy() {
      if (channel) channel.close();
      window.removeEventListener('storage', onStorage);
    },
  };
}