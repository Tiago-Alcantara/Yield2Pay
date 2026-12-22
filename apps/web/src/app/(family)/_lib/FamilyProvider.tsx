'use client';

import React, { createContext, useCallback, useContext, useMemo, useSyncExternalStore } from 'react';
import { FAM, type FamilyDict, type FamilyLang } from './familyI18n';
import {
  getFamilyServerSnapshot,
  getFamilySnapshot,
  subscribeFamilyStore,
  updateFamilyStore,
  type FamilyState,
} from './familyStore';

export type { FamilyState } from './familyStore';
export { DEFAULT_FAMILY_STATE } from './familyStore';

interface FamilyContextValue {
  state: FamilyState;
  lang: FamilyLang;
  setLang: (lang: FamilyLang) => void;
  t: FamilyDict;
}

const FamilyContext = createContext<FamilyContextValue | undefined>(undefined);

/** Idioma e textos das telas. O estado mora em familyStore. */
export function FamilyProvider({ children }: { children: React.ReactNode }) {
  const state = useSyncExternalStore(
    subscribeFamilyStore,
    getFamilySnapshot,
    getFamilyServerSnapshot,
  );

  const setLang = useCallback((lang: FamilyLang) => {
    updateFamilyStore((prev) => (prev.lang === lang ? prev : { ...prev, lang }));
  }, []);

  const value = useMemo<FamilyContextValue>(
    () => ({ state, lang: state.lang, setLang, t: FAM[state.lang] }),
    [state, setLang],
  );

  return <FamilyContext.Provider value={value}>{children}</FamilyContext.Provider>;
}

/** Acesso ao idioma e aos textos. Só funciona dentro do layout das telas. */
export function useFamily(): FamilyContextValue {
  const ctx = useContext(FamilyContext);
  if (!ctx) throw new Error('useFamily precisa estar dentro de <FamilyProvider>');
  return ctx;
}
