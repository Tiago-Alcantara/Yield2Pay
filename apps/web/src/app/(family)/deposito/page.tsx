'use client';

import { useYield } from '@/lib/yield/useYield';
import { ActionScreen, AmountForm, useBackToDashboard, useYieldText } from '../_components/MoneyUI';

/** /deposito — USDC da carteira para o cofre. */
export default function DepositPage() {
  const { t } = useYieldText();
  const { position, deposit } = useYield();
  const back = useBackToDashboard();
  return (
    <ActionScreen title={t.deposit.title} sub={t.deposit.sub}>
      <AmountForm
        id="y2p-deposito-valor"
        labels={t.deposit}
        max={position ? position.walletUsdc : null}
        onSubmit={async (amount) => {
          await deposit(amount);
          back();
        }}
        onBack={back}
      />
    </ActionScreen>
  );
}
