'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { YieldTx } from '@/lib/yield';
import { useYield } from '@/lib/yield/useYield';
import { yieldErrorText } from '../_lib/yieldI18n';
import { useTopProgress } from '../_components/loading/TopProgress';
import { useYieldText } from '../_components/MoneyUI';

/** Estado e ações do painel, iguais no celular e no computador. */
export function useDashboard() {
  const { lang, t } = useYieldText();
  const view = useYield();
  const router = useRouter();
  const topProgress = useTopProgress();
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const go = (href: string) => () => {
    topProgress.startNavigation(href);
    router.push(href);
  };

  async function act(action: () => Promise<YieldTx>) {
    setBusy(true);
    setActionError(null);
    setNotice(null);
    try {
      const tx = await action();
      setNotice(t.done[tx.kind]);
    } catch (err) {
      setActionError(yieldErrorText(t, err));
    } finally {
      setBusy(false);
    }
  }

  const { position } = view;
  const harvestBlock = !position
    ? null
    : !position.destination
      ? t.panel.harvestNeedsDestination
      : position.yieldAvailable < 0.01
        ? t.panel.harvestNothing
        : null;

  return { lang, t, view, go, act, busy, notice, actionError, harvestBlock };
}

export type DashboardState = ReturnType<typeof useDashboard>;
