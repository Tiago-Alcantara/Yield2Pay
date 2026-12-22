'use client';

/** Painel no computador: largura toda, indicadores em linha e histórico em tabela. */

import React from 'react';
import { explorerAccountUrl, explorerTxUrl, shortAddress, shortHash } from '@/lib/yield';
import { fmtUSDC } from '../_lib/yieldI18n';
import { Sk } from '../_components/loading/Skeleton';
import type { DashboardState } from './useDashboard';

export function DashDesktop({ state }: { state: DashboardState }) {
  const { lang, t, view, go, act, busy, notice, actionError, harvestBlock } = state;
  const p = t.panel;
  const { position, txs, loading, error, source } = view;
  const locale = lang === 'en' ? 'en-US' : 'pt-BR';

  return (
    <main className="y2-page">
      <div className="y2-page-head">
        <div>
          <h1 className="y2-page-title">{p.title}</h1>
          <p className="y2-page-sub">
            {t.network}
            {source.kind === 'mock' ? ` · ${t.mockShort}` : ''}
          </p>
        </div>
        {position && (
          <div className="y2-page-actions">
            {view.faucet && (
              <button type="button" className="y2-btn y2-btn-ghost" disabled={busy} onClick={() => void act(() => view.faucet!(1000))}>
                {p.faucet}
              </button>
            )}
            <button type="button" className="y2-btn y2-btn-ghost" disabled={busy || position.principal <= 0} onClick={go('/saque')}>
              {p.withdraw}
            </button>
            <button type="button" className="y2-btn y2-btn-ghost" disabled={busy} onClick={go('/deposito')}>
              {p.deposit}
            </button>
            <button
              type="button"
              className="y2-btn"
              disabled={busy || !!harvestBlock}
              title={harvestBlock ?? undefined}
              onClick={() => void act(view.harvest)}
            >
              {p.harvest}
            </button>
          </div>
        )}
      </div>

      {(actionError || notice || harvestBlock) && (
        <div style={{ marginBottom: 14 }}>
          {actionError ? (
            <div role="alert" className="y2-err">
              {actionError}
            </div>
          ) : notice ? (
            <div role="status" className="y2-ok">
              {notice}
            </div>
          ) : (
            <div className="y2-hint">{harvestBlock}</div>
          )}
        </div>
      )}

      {loading && !position && (
        <div aria-busy="true" aria-label={p.loading} className="y2-kpis">
          {[0, 1, 2, 3].map((i) => (
            <Sk key={i} h={96} r={14} />
          ))}
        </div>
      )}

      {error && !position ? (
        <div className="y2-panel y2-panel-body">
          <div role="alert" className="y2-err">
            {p.loadError}
          </div>
          <button type="button" className="y2-btn y2-btn-ghost" style={{ marginTop: 12 }} onClick={() => void view.refresh()}>
            {p.retry}
          </button>
        </div>
      ) : null}

      {position && (
        <>
          <section className="y2-kpis" aria-label={p.title}>
            <div className="y2-kpi">
              <div className="y2-kpi-label">{p.vaultValue}</div>
              <div className="y2-kpi-value">{fmtUSDC(position.vaultValue, lang)}</div>
              <div className="y2-kpi-sub">
                {p.apy} {position.apyPercent.toLocaleString(locale)}%
              </div>
            </div>
            <div className="y2-kpi">
              <div className="y2-kpi-label">{p.principal}</div>
              <div className="y2-kpi-value">{fmtUSDC(position.principal, lang)}</div>
              <div className="y2-kpi-sub">{p.principalSub}</div>
            </div>
            <div className="y2-kpi">
              <div className="y2-kpi-label">{p.yieldAvailable}</div>
              <div className="y2-kpi-value">{fmtUSDC(position.yieldAvailable, lang)}</div>
              <div className="y2-kpi-sub">{p.yieldAvailableSub}</div>
            </div>
            <div className="y2-kpi">
              <div className="y2-kpi-label">{p.wallet}</div>
              <div className="y2-kpi-value">{fmtUSDC(position.walletUsdc, lang)}</div>
              <div className="y2-kpi-sub">{p.walletSub}</div>
            </div>
          </section>

          <div className="y2-desk-grid">
            <section className="y2-panel">
              <div className="y2-panel-head">{p.history}</div>
              {txs.length === 0 ? (
                <div className="y2-panel-body y2-hint">{p.historyEmpty}</div>
              ) : (
                <table className="y2-table">
                  <thead>
                    <tr>
                      <th>{t.table.what}</th>
                      <th>{t.table.when}</th>
                      <th>{t.table.hash}</th>
                      <th className="num">{t.table.amount}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {txs.map((tx) => (
                      <tr key={tx.id}>
                        <td>
                          {t.kinds[tx.kind]}
                          {tx.destination && tx.kind === 'harvest' ? ` ${p.sentTo} ${shortAddress(tx.destination)}` : ''}
                        </td>
                        <td className="y2-mono" style={{ fontSize: 13, color: 'var(--y2-text2)' }}>
                          {new Date(tx.at).toLocaleString(locale, { dateStyle: 'short', timeStyle: 'short' })}
                        </td>
                        <td>
                          <a className="hash" href={explorerTxUrl(tx.hash)} target="_blank" rel="noreferrer">
                            {shortHash(tx.hash)}
                          </a>
                        </td>
                        <td className="num">{tx.kind === 'destination' ? '' : fmtUSDC(tx.amount, lang)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>

            <div className="y2-desk-col">
              <section className="y2-hero brushed fx-metal-card">
                <span className="sweep" aria-hidden="true" />
                <div style={{ position: 'relative', zIndex: 2 }}>
                  <div className="y2-hero-label">{p.vaultValue}</div>
                  <div className="y2-hero-value">{fmtUSDC(position.vaultValue, lang)}</div>
                  <div className="y2-hero-meta">
                    <span>
                      {p.sharePrice} {position.sharePrice.toFixed(6)}
                    </span>
                    <a className="y2-link" href={explorerAccountUrl(position.walletAddress)} target="_blank" rel="noreferrer">
                      {p.walletAddress} {shortAddress(position.walletAddress)}
                    </a>
                  </div>
                </div>
              </section>

              <section className="y2-panel">
                <div className="y2-panel-head">
                  {p.destination}
                  <button type="button" className="y2-btn y2-btn-ghost" style={{ height: 32, fontSize: 13 }} onClick={go('/destino')}>
                    {position.destination ? p.changeDestination : p.chooseDestination}
                  </button>
                </div>
                <div className="y2-panel-body">
                  <div className="y2-mono" style={{ fontSize: 13, color: position.destination ? 'var(--y2-strong)' : 'var(--y2-text3)', wordBreak: 'break-all' }}>
                    {position.destination ?? p.noDestination}
                  </div>
                </div>
              </section>

              <section className="y2-panel">
                <div className="y2-panel-body">
                  <div className="y2-kv">
                    {p.yieldSent}
                    <b>{fmtUSDC(position.yieldSent, lang)}</b>
                  </div>
                  <div className="y2-kv">
                    {p.apy}
                    <b>{position.apyPercent.toLocaleString(locale)}%</b>
                  </div>
                  <div className="y2-kv">
                    {p.sharePrice}
                    <b>{position.sharePrice.toFixed(6)}</b>
                  </div>
                </div>
              </section>
            </div>
          </div>
        </>
      )}
    </main>
  );
}
