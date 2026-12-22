import type { FamilyLang } from './familyI18n';

/**
 * Preferências locais das telas (só o idioma por enquanto).
 *
 * Store externo lido com useSyncExternalStore: o valor do localStorage entra
 * na hidratação sem setState dentro de effect (mesmo padrão de useIsMobile).
 * Dados de dinheiro (saldo, rendimento, transações) NÃO moram aqui: ficam em
 * src/lib/yield, a camada que hoje é de exemplo e depois chama a API.
 */
export interface FamilyState {
  lang: FamilyLang;
}

export const DEFAULT_FAMILY_STATE: FamilyState = { lang: 'pt' };

const STORAGE_KEY = 'y2p:prefs:v1';

let current: FamilyState = DEFAULT_FAMILY_STATE;
let restored = false;
const listeners = new Set<() => void>();

/** Lê o localStorage uma única vez, na primeira leitura feita no cliente. */
function restore(): void {
  if (restored) return;
  restored = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Partial<FamilyState>;
    if (parsed.lang === 'pt' || parsed.lang === 'en') current = { ...current, lang: parsed.lang };
  } catch {
    /* storage indisponível (modo privado, por exemplo): segue com o padrão */
  }
}

export function subscribeFamilyStore(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

export function getFamilySnapshot(): FamilyState {
  restore();
  return current;
}

/** No servidor não há storage: o snapshot é sempre o estado inicial. */
export function getFamilyServerSnapshot(): FamilyState {
  return DEFAULT_FAMILY_STATE;
}

export function updateFamilyStore(reducer: (prev: FamilyState) => FamilyState): void {
  restore();
  const next = reducer(current);
  if (next === current) return;
  current = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* idem */
  }
  listeners.forEach((listener) => listener());
}

/** Usado nos testes para começar de um estado limpo. */
export function resetFamilyStore(): void {
  current = DEFAULT_FAMILY_STATE;
  restored = true;
  listeners.forEach((listener) => listener());
}
