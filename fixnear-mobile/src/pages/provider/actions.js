import { useState } from 'react';
import { api } from '../../api.js';

// PATCH /requests/:id/status helper shared by the provider screens.
export function useStatusAction(reload) {
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const act = async (id, status) => {
    setBusy(id + status); setError('');
    try { await api(`/requests/${id}/status`, { method: 'PATCH', body: { status } }); await reload(true); }
    catch (e) { setError(e.message); } finally { setBusy(''); }
  };
  return { busy, error, act };
}
