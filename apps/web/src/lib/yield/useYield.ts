'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { getYieldSource } from './index';
import type { YieldDataSource, YieldPosition, YieldTx } from './types';

export interface YieldView {
  source: YieldDataSource;
  position: YieldPosition | null;
  txs: YieldTx[];
  loading: boolean;
  error: unknown;
  refresh: () => Promise<void>;
  deposit: (amount: number) => Promise<YieldTx>;
  withdraw: (amount: number) => Promise<YieldTx>;
  setDestination: (address: string) => Promise<YieldTx>;
  harvest: () => Promise<YieldTx>;
  faucet?: (amount: number) => Promise<YieldTx>;
}

/** Quanto tempo entre leituras do saldo enquanto a tela está aberta. */
const REFRESH_MS = 5000;

/**
 * Posição e histórico do usuário, lidos da fonte de dados atual (exemplo ou
 * API). As ações recarregam os dados ao terminar.
 */
export function useYield(): YieldView {
  const source = getYieldSource();
  const [position, setPosition] = useState<YieldPosition | null>(null);
  const [txs, setTxs] = useState<YieldTx[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const alive = useRef(true);

  const refresh = useCallback(async () => {
    try {
      const [p, list] = await Promise.all([source.getPosition(), source.listTransactions()]);
      if (!alive.current) return;
      setPosition(p);
      setTxs(list);
      setError(null);
    } catch (e) {
      if (alive.current) setError(e);
    } finally {
      if (alive.current) setLoading(false);
    }
  }, [source]);

  useEffect(() => {
    alive.current = true;
    void refresh();
    const id = window.setInterval(() => void refresh(), REFRESH_MS);
    return () => {
      alive.current = false;
      window.clearInterval(id);
    };
  }, [refresh]);

  const run = useCallback(
    async (action: () => Promise<YieldTx>) => {
      const tx = await action();
      await refresh();
      return tx;
    },
    [refresh],
  );

  const faucet = source.faucet;
  return {
    source,
    position,
    txs,
    loading,
    error,
    refresh,
    deposit: (amount) => run(() => source.deposit(amount)),
    withdraw: (amount) => run(() => source.withdraw(amount)),
    setDestination: (address) => run(() => source.setDestination(address)),
    harvest: () => run(() => source.harvest()),
    faucet: faucet ? (amount) => run(() => faucet(amount)) : undefined,
  };
}
