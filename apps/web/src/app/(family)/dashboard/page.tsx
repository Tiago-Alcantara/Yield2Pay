'use client';

/**
 * /dashboard — o cofre do usuário: valor, principal, rendimento, destino,
 * ações e histórico. Os dados vêm de src/lib/yield (exemplo ou API).
 */

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  explorerAccountUrl,
  explorerTxUrl,
  shortAddress,
  shortHash,
  type YieldTx,
} from '@/lib/yield';
import { useYield } from '@/lib/yield/useYield';
import { C, cardLabel, cardStyle } from '../_lib/familyTheme';
import { fmtUSDC, yieldErrorText } from '../_lib/yieldI18n';
import { ChromeButton, FamilyBrand, GhostPill, MetalPanel, OutlineButton, StatCard } from '../_components/FamilyUI';
import { Sk } from '../_components/loading/Skeleton';
import { ErrorLine, SourceNotice, useYieldText } from '../_components/MoneyUI';
import { useTopProgress } from '../_components/loading/TopProgress';

export default function DashboardPage() {
  const { lang, t } = useYieldText();
  const p = t.panel;
  const view = useYield();
  const { position, txs, loading, error, source } = view;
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

  const harvestBlock = !position
    ? null
    : !position.destination
      ? p.harvestNeedsDestination
      : position.yieldAvailable < 0.01
        ? p.harvestNothing
        : null;

  return (
    <main style={{ minHeight: '100vh', background: C.bgRadial }}>
      <div
        style={{
          maxWidth: 880,
          margin: '0 auto',
          padding: 'clamp(20px,5vw,36px) var(--fam-gutter) 48px',
          display: 'flex',
          flexDirection: 'column',
          gap: 'clamp(16px,3vw,22px)',
        }}
      >
        <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <FamilyBrand size={19} href="/dashboard" />
          <Link href="/configuracoes" className="fam-quiet" style={{ fontSize: 14, color: C.text2, textDecoration: 'none' }}>
            {t.settings.title}
          </Link>
        </header>

        <SourceNotice source={source} />

        {loading && !position && (
          <div aria-busy="true" aria-label={p.loading} style={{ display: 'grid', gap: 14 }}>
            <Sk h={180} r={16} />
            <Sk h={90} r={16} />
          </div>
        )}

        {error && !position ? (
          <div style={cardStyle()}>
            <ErrorLine>{p.loadError}</ErrorLine>
            <OutlineButton style={{ marginTop: 14 }} onClick={() => void view.refresh()}>
              {p.retry}
            </OutlineButton>
          </div>
        ) : null}

        {position && (
          <>
            <div className="fx-metal-card">
            <MetalPanel sweep>
              <div style={cardLabel}>{p.vaultValue}</div>
              <div
                style={{
                  fontFamily: C.mono,
                  fontSize: 'clamp(30px,8vw,40px)',
                  fontWeight: 500,
                  color: C.textStrong,
                  marginTop: 10,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {fmtUSDC(position.vaultValue, lang)}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 20px', marginTop: 12, fontFamily: C.mono, fontSize: 12, color: C.text2 }}>
                <span>
                  {p.apy} {position.apyPercent.toLocaleString(lang === 'en' ? 'en-US' : 'pt-BR')}%
                </span>
                <span>
                  {p.sharePrice} {position.sharePrice.toFixed(6)}
                </span>
                <a href={explorerAccountUrl(position.walletAddress)} target="_blank" rel="noreferrer" style={{ color: C.text2 }}>
                  {p.walletAddress} {shortAddress(position.walletAddress)}
                </a>
              </div>
            </MetalPanel>
            </div>

            <div className="y2p-stats" style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))' }}>
              <StatCard label={p.principal} value={fmtUSDC(position.principal, lang)} sub={p.principalSub} />
              <StatCard label={p.yieldAvailable} value={fmtUSDC(position.yieldAvailable, lang)} sub={p.yieldAvailableSub} />
              <StatCard label={p.wallet} value={fmtUSDC(position.walletUsdc, lang)} sub={p.walletSub} />
              <StatCard label={p.yieldSent} value={fmtUSDC(position.yieldSent, lang)} />
            </div>

            <section style={{ ...cardStyle(), display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <div style={{ minWidth: 0 }}>
                <div style={cardLabel}>{p.destination}</div>
                <div style={{ fontFamily: C.mono, fontSize: 14, color: position.destination ? C.textStrong : C.text3, marginTop: 6, wordBreak: 'break-all' }}>
                  {position.destination ? shortAddress(position.destination, 6, 6) : p.noDestination}
                </div>
              </div>
              <GhostPill onClick={go('/destino')}>{position.destination ? p.changeDestination : p.chooseDestination}</GhostPill>
            </section>

            <section style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              <ChromeButton disabled={busy || !!harvestBlock} onClick={() => void act(view.harvest)} title={harvestBlock ?? undefined}>
                {p.harvest}
              </ChromeButton>
              <OutlineButton disabled={busy} onClick={go('/deposito')}>
                {p.deposit}
              </OutlineButton>
              <OutlineButton disabled={busy || position.principal <= 0} onClick={go('/saque')}>
                {p.withdraw}
              </OutlineButton>
              {view.faucet && (
                <GhostPill disabled={busy} onClick={() => void act(() => view.faucet!(1000))} style={{ alignSelf: 'center' }}>
                  {p.faucet}
                </GhostPill>
              )}
            </section>
            {harvestBlock && !notice && <div style={{ fontSize: 13, color: C.text3 }}>{harvestBlock}</div>}
            {actionError && <ErrorLine>{actionError}</ErrorLine>}
            {notice && (
              <div role="status" style={{ fontSize: 13, color: C.text2 }}>
                {notice}
              </div>
            )}

            <section style={cardStyle()}>
              <h2 style={{ ...cardLabel, margin: 0 }}>{p.history}</h2>
              {txs.length === 0 ? (
                <p style={{ fontSize: 14, color: C.text3, margin: '12px 0 0' }}>{p.historyEmpty}</p>
              ) : (
                <ul style={{ listStyle: 'none', margin: '8px 0 0', padding: 0 }}>
                  {txs.map((tx) => (
                    <li
                      key={tx.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        gap: 12,
                        padding: '12px 0',
                        borderTop: `1px solid ${C.borderFaint}`,
                      }}
                    >
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ fontSize: 14, color: C.textStrong }}>
                          {t.kinds[tx.kind]}
                          {tx.destination && tx.kind === 'harvest' ? ` ${p.sentTo} ${shortAddress(tx.destination)}` : ''}
                        </div>
                        <a
                          href={explorerTxUrl(tx.hash)}
                          target="_blank"
                          rel="noreferrer"
                          style={{ fontFamily: C.mono, fontSize: 12, color: C.text3 }}
                        >
                          {shortHash(tx.hash)}
                        </a>
                      </div>
                      <div style={{ flexShrink: 0, textAlign: 'right', fontFamily: C.mono, fontSize: 13, color: C.text2 }}>
                        {tx.kind === 'destination' ? '' : fmtUSDC(tx.amount, lang)}
                        <div style={{ fontSize: 11, color: C.text4 }}>
                          {new Date(tx.at).toLocaleString(lang === 'en' ? 'en-US' : 'pt-BR', { dateStyle: 'short', timeStyle: 'short' })}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}
