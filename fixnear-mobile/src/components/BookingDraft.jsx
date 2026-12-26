import { createContext, useCallback, useContext, useMemo, useState } from 'react';

// Carries the AI classification + description across Home -> Classify -> Providers -> Book.
const KEY = 'fixnear.draft';
const Ctx = createContext(null);
export const useDraft = () => useContext(Ctx);

const read = () => { try { return JSON.parse(sessionStorage.getItem(KEY)) || {}; } catch { return {}; } };

export function BookingDraftProvider({ children }) {
  const [draft, setDraftState] = useState(read);
  const setDraft = useCallback((patch) => {
    setDraftState((d) => {
      const next = patch === null ? {} : { ...d, ...patch };
      try { sessionStorage.setItem(KEY, JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  }, []);
  const value = useMemo(() => ({ draft, setDraft }), [draft, setDraft]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
