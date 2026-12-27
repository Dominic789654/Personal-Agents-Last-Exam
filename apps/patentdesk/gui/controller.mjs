export function route(path) {
  const [, section, id, tail, ...extra] = path.split('/');
  if (extra.length) throw Error('Unknown page');
  if (!id && ['', 'search', 'fees', 'alerts', 'watchlist'].includes(section)) return [section || 'search'];
  if (id && /^[a-zA-Z0-9_-]+$/.test(id)) {
    if (section === 'patents' && tail === 'history') return ['history', id];
    if (!tail && ['patents', 'office-actions', 'responses'].includes(section)) return [section, id];
  }
  throw Error('Unknown page');
}
export function arm(now = () => performance.now()) {
  const ready = now() + 500;
  let busy = false;
  return async (fn) => {
    if (busy || now() < ready) return false;
    busy = true;
    try {
      await fn();
      return true;
    } catch (e) {
      busy = false;
      throw e;
    }
  };
}
export function edits(storage, key, onFailure) {
  let local = null;
  try {
    local = JSON.parse(storage.getItem(key));
  } catch {
    onFailure();
  }
  return {
    get current() {
      return local;
    },
    remember(value) {
      local = value;
      try {
        storage.setItem(key, JSON.stringify(local));
      } catch {
        onFailure();
      }
    },
    clear() {
      local = null;
      try {
        storage.removeItem(key);
      } catch {
        onFailure();
      }
    },
    mayLeave(ask) {
      return (
        !local ||
        ask('Leave with unsaved changes? Your edits will remain in this tab if storage is available.')
      );
    },
    async save(send) {
      const saved = local;
      await send(saved);
      if (saved === local) this.clear();
    },
  };
}
export function business(result) {
  if (!['ok', 'committed'].includes(result.status)) {
    const code = result.status === 'stale_version' ? 'VERSION_CONFLICT' : result.status;
    throw Error(code + ' · ' + (result.message || 'Operation refused'));
  }
  return result;
}
