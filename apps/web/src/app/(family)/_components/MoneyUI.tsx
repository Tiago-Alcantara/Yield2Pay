'use client';

/**
 * Peças das telas de dinheiro (painel, depósito, saque, destino), no mesmo
 * visual das telas de família: fundo radial, card #1A1C1F, botão de cromo.
 */

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { y2pEnv, type YieldDataSource } from '@/lib/yield';
import { useYield } from '@/lib/yield/useYield';
import { useIsDesktop } from '../_lib/layoutPref';
import { C, cardLabel, fieldStyle } from '../_lib/familyTheme';
import { useFamily } from '../_lib/FamilyProvider';
import { YIELD_TEXT, fmtUSDC, parseUSDC, yieldErrorText } from '../_lib/yieldI18n';
import { ChromeButton, FamilyBrand } from './FamilyUI';
import { useTopProgress } from './loading/TopProgress';

export function useYieldText() {
  const { lang } = useFamily();
  return { lang, t: YIELD_TEXT[lang] };
}

/** Aviso fino no topo: dados de exemplo e/ou ambiente de desenvolvimento. */
export function SourceNotice({ source }: { source: YieldDataSource }) {
  const { t } = useYieldText();
  const parts = [
    source.kind === 'mock' ? t.mockNotice : null,
    y2pEnv() === 'dev' ? t.devNotice : null,
  ].filter(Boolean);
  if (parts.length === 0) return null;
  return (
    <div
      role="note"
      style={{
        fontFamily: C.mono,
        fontSize: 12,
        color: C.text3,
        border: `1px dashed ${C.borderStrong}`,
        borderRadius: 10,
        padding: '8px 12px',
      }}
    >
      {t.network} · {parts.join(' · ')}
    </div>
  );
}

export function useBackToDashboard() {
  const router = useRouter();
  const topProgress = useTopProgress();
  return () => {
    topProgress.startNavigation('/dashboard');
    router.push('/dashboard');
  };
}

/** Resumo do cofre ao lado do formulário, no computador. */
function DeskSummary() {
  const { lang, t } = useYieldText();
  const { position } = useYield();
  if (!position) return null;
  const p = t.panel;
  return (
    <aside className="y2-panel">
      <div className="y2-panel-head">{p.title}</div>
      <div className="y2-panel-body">
        <div className="y2-kv">
          {p.wallet}
          <b>{fmtUSDC(position.walletUsdc, lang)}</b>
        </div>
        <div className="y2-kv">
          {p.principal}
          <b>{fmtUSDC(position.principal, lang)}</b>
        </div>
        <div className="y2-kv">
          {p.yieldAvailable}
          <b>{fmtUSDC(position.yieldAvailable, lang)}</b>
        </div>
        <div className="y2-kv">
          {p.destination}
          <b>{position.destination ? `${position.destination.slice(0, 6)}…${position.destination.slice(-6)}` : p.noDestination}</b>
        </div>
      </div>
    </aside>
  );
}

/**
 * Moldura das telas de uma ação só (depósito, saque, destino).
 * Celular: card centrado. Computador: título à esquerda, formulário e resumo
 * lado a lado, sem centralizar a tela.
 */
export function ActionScreen({
  title,
  sub,
  children,
}: {
  title: string;
  sub: string;
  children: React.ReactNode;
}) {
  const desktop = useIsDesktop();
  if (desktop) {
    return (
      <main className="y2-page">
        <div className="y2-page-head">
          <div>
            <h1 className="y2-page-title">{title}</h1>
            <p className="y2-page-sub">{sub}</p>
          </div>
        </div>
        <div className="y2-desk-form">
          <section className="y2-panel" style={{ padding: '4px 20px 20px' }}>
            {children}
          </section>
          <DeskSummary />
        </div>
      </main>
    );
  }
  return (
    <main style={{ minHeight: '100vh', background: C.bgRadialTall }}>
      <div className="fam-center-shell">
        <div style={{ marginBottom: 'clamp(22px,5vw,34px)' }}>
          <FamilyBrand size={20} href="/dashboard" />
        </div>
        <div
          style={{
            width: '100%',
            maxWidth: 440,
            background: C.card,
            border: `1px solid ${C.border}`,
            borderRadius: 20,
            padding: 'var(--fam-card-pad-lg, 28px)',
            boxShadow: '0 24px 56px rgba(0,0,0,.5)',
          }}
        >
          <h1
            style={{
              fontSize: 'clamp(22px,5.6vw,26px)',
              fontWeight: 600,
              letterSpacing: '-.02em',
              margin: 0,
              color: C.textStrong,
              textWrap: 'balance',
            }}
          >
            {title}
          </h1>
          <p style={{ fontSize: 14, lineHeight: 1.6, color: C.text2, margin: '10px 0 0' }}>{sub}</p>
          {children}
        </div>
      </div>
    </main>
  );
}

export function QuietButton({ children, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className="fam-quiet"
      style={{
        width: '100%',
        fontFamily: 'inherit',
        fontSize: 14,
        color: C.text2,
        background: 'none',
        border: 'none',
        padding: '12px 0 0',
        cursor: 'pointer',
      }}
      {...rest}
    >
      {children}
    </button>
  );
}

export function ErrorLine({ children }: { children: React.ReactNode }) {
  return (
    <div role="alert" style={{ fontSize: 13, color: C.danger, marginTop: 8 }}>
      {children}
    </div>
  );
}

/**
 * Formulário de valor em USDC, usado no depósito e no saque.
 * `max` é o limite mostrado e usado no botão "tudo".
 */
export function AmountForm({
  id,
  labels,
  max,
  onSubmit,
  onBack,
}: {
  id: string;
  labels: { amountLabel: string; all: string; available: string; confirm: string; back: string };
  max: number | null;
  onSubmit: (amount: number) => Promise<unknown>;
  onBack: () => void;
}) {
  const { lang, t } = useYieldText();
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const amount = parseUSDC(value);
    if (!Number.isFinite(amount) || amount <= 0) {
      setError(t.errors.invalid_amount);
      return;
    }
    setBusy(true);
    try {
      await onSubmit(amount);
    } catch (err) {
      setError(yieldErrorText(t, err));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      <div
        style={{
          display: 'flex',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          gap: 12,
          margin: '22px 0 8px',
        }}
      >
        <label htmlFor={id} style={cardLabel}>
          {labels.amountLabel}
        </label>
        {max !== null && max > 0 && (
          <button
            type="button"
            className="fam-quiet"
            onClick={() => {
              setValue(max.toFixed(2).replace('.', lang === 'en' ? '.' : ','));
              setError(null);
            }}
            style={{
              fontFamily: C.mono,
              fontSize: 12,
              color: C.silver,
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: 0,
            }}
          >
            {labels.all}
          </button>
        )}
      </div>
      <input
        id={id}
        className="fam-field"
        type="text"
        inputMode="decimal"
        autoComplete="off"
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          setError(null);
        }}
        placeholder="0,00"
        aria-invalid={error ? true : undefined}
        style={{ ...fieldStyle({ error: !!error }), fontSize: 16, padding: '13px 14px', borderRadius: 12 }}
      />
      {error && <ErrorLine>{error}</ErrorLine>}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          gap: 12,
          marginTop: 10,
          fontFamily: C.mono,
          fontSize: 12,
          color: C.text4,
        }}
      >
        <span>{labels.available}</span>
        <span>{max === null ? '…' : fmtUSDC(max, lang)}</span>
      </div>
      <ChromeButton type="submit" disabled={busy} style={{ width: '100%', marginTop: 20, padding: 14, fontWeight: 600 }}>
        {labels.confirm}
      </ChromeButton>
      <QuietButton onClick={onBack}>{labels.back}</QuietButton>
    </form>
  );
}
