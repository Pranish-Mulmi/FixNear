import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, clearSession, getSession, setSession } from '../api.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [session, setSess] = useState(() => getSession());
  const user = session?.user || null;

  // Refresh the stored user from the server once on load (role/providerId may have changed).
  useEffect(() => {
    if (!session?.token) return;
    api('/auth/me').then(({ user: fresh }) => {
      if (fresh) { const next = { token: session.token, user: fresh }; setSession(next); setSess(next); }
    }).catch(() => { /* 401 handled in api.js; network errors keep the cached session */ });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const finish = useCallback((res) => {
    const next = { token: res.token, user: res.user };
    setSession(next); setSess(next);
    return res.user;
  }, []);

  const login = useCallback(async (email, password, expectedRole) => {
    const body = { email: email.trim().toLowerCase(), password };
    if (expectedRole) body.expectedRole = expectedRole;
    return finish(await api('/auth/login', { method: 'POST', body, auth: false }));
  }, [finish]);

  // Admin login: verify the role BEFORE persisting anything.
  const loginAdmin = useCallback(async (email, password) => {
    const res = await api('/auth/login', { method: 'POST', body: { email: email.trim().toLowerCase(), password }, auth: false });
    if (res.user.role !== 'admin') throw new Error(`This account is a ${res.user.role} account, not an admin.`);
    return finish(res);
  }, [finish]);

  const register = useCallback(async (payload) => finish(await api('/auth/register', { method: 'POST', body: payload, auth: false })), [finish]);

  const logout = useCallback(() => { clearSession(); setSess(null); }, []);

  const value = useMemo(() => ({ user, token: session?.token || null, login, loginAdmin, register, logout }), [user, session, login, loginAdmin, register, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
