'use client';

import { useMemo, useSyncExternalStore } from 'react';
import { getYieldSource } from './index';
import type { YieldDataSource, YieldPosition, YieldTx } from './types';

interface YieldSnapshot {
  position: YieldPosition | null;
  txs: YieldTx[];
  loading: boolean;
  error: unknown;
}

export interface YieldView extends YieldSnapshot {
  source: YieldDataSource;
  refresh: () => Promise<void>;
  deposit: (amount: number) => Promise<YieldTx>;
  withdraw: (amount: number) => Promise<YieldTx>;
  setDestination: (address: string) => Promise<YieldTx>;
  harvest: () => Promise<YieldTx>;
  faucet?: (amount: number) => Promise<YieldTx>;
}

/** Quanto tempo entre leituras do saldo enquanto alguma tela está aberta. */
const REFRESH_MS = 5000;

const INITIAL: YieldSnapshot = { position: null, txs: [], loading: true, error: null };

/**
 * Cache da posição e do histórico por fonte de dados. Lido com
 * useSyncExternalStore: a leitura começa quando a primeira tela assina e
 * o polling para quando a última sai.
 */
class YieldStore {
  private snap: YieldSnapshot = INITIAL;
  private readonly listeners = new Set<() => void>();
  private timer: number | undefined;

  constructor(readonly source: YieldDataSource) {}

  subscribe = (onChange: () => void): (() => void) => {
    this.listeners.add(onChange);
    if (this.listeners.size === 1) {
      void this.refresh();
      this.timer = window.setInterval(() => void this.refresh(), REFRESH_MS);
    }
    return () => {
      this.listeners.delete(onChange);
      if (this.listeners.size === 0 && this.timer !== undefined) {
        window.clearInterval(this.timer);
        this.timer = undefined;
      }
    };
  };

  getSnapshot = (): YieldSnapshot => this.snap;

  refresh = async (): Promise<void> => {
    try {
      const [position, txs] = await Promise.all([
        this.source.getPosition(),
        this.source.listTransactions(),
      ]);
      this.set({ position, txs, loading: false, error: null });
    } catch (error) {
      this.set({ ...this.snap, loading: false, error });
    }
  };

  async run(action: () => Promise<YieldTx>): Promise<YieldTx> {
    const tx = await action();
    await this.refresh();
    return tx;
  }

  private set(next: YieldSnapshot): void {
    this.snap = next;
    this.listeners.forEach((listener) => listener());
  }
}

const stores = new WeakMap<YieldDataSource, YieldStore>();

function storeFor(source: YieldDataSource): YieldStore {
  let store = stores.get(source);
  if (!store) {
    store = new YieldStore(source);
    stores.set(source, store);
  }
  return store;
}

/**
 * Posição e histórico do usuário, lidos da fonte de dados atual (exemplo ou
 * API). As ações recarregam os dados ao terminar.
 */
export function useYield(): YieldView {
  const source = getYieldSource();
  const store = storeFor(source);
  const snap = useSyncExternalStore(store.subscribe, store.getSnapshot, () => INITIAL);

  const actions = useMemo(() => {
    const faucet = source.faucet;
    return {
      source,
      refresh: store.refresh,
      deposit: (amount: number) => store.run(() => source.deposit(amount)),
      withdraw: (amount: number) => store.run(() => source.withdraw(amount)),
      setDestination: (address: string) => store.run(() => source.setDestination(address)),
      harvest: () => store.run(() => source.harvest()),
      faucet: faucet ? (amount: number) => store.run(() => faucet(amount)) : undefined,
    };
  }, [source, store]);

  return { ...snap, ...actions };
}
