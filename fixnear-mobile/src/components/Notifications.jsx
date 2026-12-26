import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../api.js';
import { useInterval } from '../hooks.js';

// Polls GET /notifications every 20s for the unread badge and the notifications page.
const Ctx = createContext(null);
export const useNotifications = () => useContext(Ctx);

export function NotificationsProvider({ children }) {
  const [state, setState] = useState({ unread: 0, items: [], loading: true, error: null });

  const refresh = useCallback(async () => {
    try {
      const d = await api('/notifications');
      setState({ unread: d.unread || 0, items: d.items || [], loading: false, error: null });
    } catch (e) {
      setState((s) => ({ ...s, loading: false, error: e.message }));
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);
  useInterval(refresh, 20000);

  const markRead = useCallback(async (id) => {
    setState((s) => ({ ...s, unread: Math.max(0, s.unread - (s.items.find((i) => i._id === id && !i.read) ? 1 : 0)), items: s.items.map((i) => (i._id === id ? { ...i, read: true } : i)) }));
    try { await api(`/notifications/${id}/read`, { method: 'PATCH' }); } catch { refresh(); }
  }, [refresh]);

  const markAll = useCallback(async () => {
    setState((s) => ({ ...s, unread: 0, items: s.items.map((i) => ({ ...i, read: true })) }));
    try { await api('/notifications/read-all', { method: 'POST' }); } catch { refresh(); }
  }, [refresh]);

  const value = useMemo(() => ({ ...state, refresh, markRead, markAll }), [state, refresh, markRead, markAll]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
