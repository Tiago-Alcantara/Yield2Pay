'use client';

import { useYield } from '@/lib/yield/useYield';
import { ActionScreen, AmountForm, useBackToDashboard, useYieldText } from '../_components/MoneyUI';

/** /saque — devolve parte do principal para a carteira (no máximo a base). */
export default function WithdrawPage() {
  const { t } = useYieldText();
  const { position, withdraw } = useYield();
  const back = useBackToDashboard();
  return (
    <ActionScreen title={t.withdraw.title} sub={t.withdraw.sub}>
      <AmountForm
        id="y2p-saque-valor"
        labels={t.withdraw}
        max={position ? position.principal : null}
        onSubmit={async (amount) => {
          await withdraw(amount);
          back();
        }}
        onBack={back}
      />
    </ActionScreen>
  );
}
