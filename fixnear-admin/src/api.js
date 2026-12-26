// Thin fetch client for the FixNear API (see docs/API.md).
import { mockApi } from './mockApi.js';

const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false';
const BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/+$/, '');
const KEY = 'fixnear.session';

export function getSession() {
  try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch { return null; }
}
export function setSession(session) {
  try { localStorage.setItem(KEY, JSON.stringify(session)); } catch { /* storage unavailable */ }
}
export function clearSession() {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
}

export async function api(path, { method = 'GET', body, auth = true, headers = {} } = {}) {
  const session = getSession();
  if (USE_MOCK) return mockApi(path, { method, body, session });
  const h = { Accept: 'application/json', ...headers };
  if (body !== undefined) h['Content-Type'] = 'application/json';
  if (auth && session?.token) h.Authorization = `Bearer ${session.token}`;

  let res;
  try {
    res = await fetch(`${BASE}${path}`, { method, headers: h, body: body !== undefined ? JSON.stringify(body) : undefined });
  } catch {
    throw Object.assign(new Error('Cannot reach the FixNear server. Check your connection and try again.'), { status: 0 });
  }

  let data = null;
  const text = await res.text();
  if (text) { try { data = JSON.parse(text); } catch { data = null; } }

  if (!res.ok) {
    const sentToken = auth && !!session?.token;
    const isCredentialCall = /^\/auth\/(login|register)/.test(path);
    if (res.status === 401 && sentToken && !isCredentialCall) {
      const role = session?.user?.role;
      clearSession();
      window.location.assign(role === 'admin' ? '/admin/login' : '/login');
    }
    const err = new Error((data && data.message) || `Request failed (${res.status})`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export { BASE as API_BASE };
