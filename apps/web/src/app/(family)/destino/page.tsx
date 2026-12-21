'use client';

import React, { useState } from 'react';
import { useYield } from '@/lib/yield/useYield';
import { isStellarAddress } from '@/lib/yield';
import { C, cardLabel, fieldStyle } from '../_lib/familyTheme';
import { yieldErrorText } from '../_lib/yieldI18n';
import { ChromeButton } from '../_components/FamilyUI';
import {
  ActionScreen,
  ErrorLine,
  QuietButton,
  useBackToDashboard,
  useYieldText,
} from '../_components/MoneyUI';

/** /destino — endereço Stellar que recebe só o rendimento. */
export default function DestinationPage() {
  const { t } = useYieldText();
  const { position, setDestination } = useYield();
  const back = useBackToDashboard();
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const address = value.trim();
    if (!isStellarAddress(address)) {
      setError(t.errors.invalid_address);
      return;
    }
    setBusy(true);
    try {
      await setDestination(address);
      back();
    } catch (err) {
      setError(yieldErrorText(t, err));
      setBusy(false);
    }
  }

  return (
    <ActionScreen title={t.destination.title} sub={t.destination.sub}>
      {position?.destination && (
        <div
          style={{
            marginTop: 18,
            background: C.well,
            border: `1px solid ${C.border}`,
            borderRadius: 14,
            padding: 16,
          }}
        >
          <div style={cardLabel}>{t.destination.current}</div>
          <div style={{ fontFamily: C.mono, fontSize: 13, color: C.textStrong, marginTop: 6, wordBreak: 'break-all' }}>
            {position.destination}
          </div>
        </div>
      )}
      <form onSubmit={submit} noValidate>
        <label htmlFor="y2p-destino" style={{ ...cardLabel, display: 'block', margin: '22px 0 8px' }}>
          {t.destination.label}
        </label>
        <input
          id="y2p-destino"
          className="fam-field"
          type="text"
          autoComplete="off"
          spellCheck={false}
          value={value}
          onChange={(e) => {
            setValue(e.target.value.toUpperCase());
            setError(null);
          }}
          placeholder="G…"
          aria-invalid={error ? true : undefined}
          style={{ ...fieldStyle({ error: !!error }), fontSize: 13, padding: '13px 14px', borderRadius: 12 }}
        />
        {error && <ErrorLine>{error}</ErrorLine>}
        <ChromeButton type="submit" disabled={busy} style={{ width: '100%', marginTop: 20, padding: 14, fontWeight: 600 }}>
          {t.destination.confirm}
        </ChromeButton>
        <QuietButton onClick={back}>{t.destination.back}</QuietButton>
      </form>
    </ActionScreen>
  );
}
