/**
 * Módulo: family
 * Intuito: a landing mostra a proposta e a calculadora; o painel mostra o
 * cofre com dados de exemplo e manda só o rendimento ao destino.
 */
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach } from 'vitest';

const push = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, replace: vi.fn() }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(window.location.search),
}));

import { FamilyProvider } from './_lib/FamilyProvider';
import { resetFamilyStore } from './_lib/familyStore';
import { MockYieldSource, setYieldSourceForTests } from '@/lib/yield';
import FamilyLandingPage from './page';
import DashboardPage from './dashboard/page';

function renderInFamily(ui: React.ReactElement) {
  return render(<FamilyProvider>{ui}</FamilyProvider>);
}

function memoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
  };
}

/** Celular (matches = true para max-width) ou computador. */
function setViewport(mobile: boolean) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: mobile && query.includes('max-width'),
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })) as unknown as typeof window.matchMedia;
}

beforeEach(() => {
  setViewport(true);
  push.mockClear();
  resetFamilyStore();
  setYieldSourceForTests(null);
});

describe('landing /family', () => {
  it('mostra a proposta em português por padrão', () => {
    renderInFamily(<FamilyLandingPage />);
    expect(
      screen.getByText('O rendimento do seu próprio dinheiro paga suas assinaturas.'),
    ).toBeInTheDocument();
  });

  it('troca a página inteira para inglês pelo seletor de idioma', () => {
    renderInFamily(<FamilyLandingPage />);
    fireEvent.click(screen.getByRole('button', { name: 'EN' }));
    expect(
      screen.getByText('The yield on your own money pays your subscriptions.'),
    ).toBeInTheDocument();
  });

  it('recalcula o percentual de liberdade ao marcar mais uma assinatura', () => {
    renderInFamily(<FamilyLandingPage />);
    // Padrão: R$ 60.000 a 8% a.a. = R$ 400/mês contra R$ 283,80 de assinaturas.
    expect(screen.getByText('100%')).toBeInTheDocument();

    // Academia (R$ 129,90) leva o total a R$ 413,70 — o rendimento não cobre mais tudo.
    fireEvent.click(screen.getByRole('button', { name: /Academia/ }));
    expect(screen.getByText('97%')).toBeInTheDocument();
  });

  it('reage ao cenário de rendimento escolhido', () => {
    renderInFamily(<FamilyLandingPage />);
    fireEvent.click(screen.getByRole('button', { name: '6% a.a.' }));
    // 60.000 a 6% = R$ 300/mês contra R$ 283,80 — ainda cobre tudo.
    expect(screen.getByText('100%')).toBeInTheDocument();
    // "Suas assinaturas" e "Coberto no cenário" mostram o mesmo valor aqui.
    expect(screen.getAllByText('R$ 283,80')).toHaveLength(2);
  });

  it('exige e-mail válido na lista de espera', () => {
    renderInFamily(<FamilyLandingPage />);
    const submit = screen.getByRole('button', { name: 'Entrar na lista' });

    fireEvent.change(screen.getByLabelText('Seu e-mail'), { target: { value: 'ana' } });
    fireEvent.click(submit);
    expect(screen.getByRole('alert')).toHaveTextContent('Digite um e-mail válido');

    fireEvent.change(screen.getByLabelText('Seu e-mail'), { target: { value: 'ana@email.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Entrar na lista' }));
    expect(screen.getByRole('button', { name: 'Pronto — a gente avisa você' })).toBeInTheDocument();
  });
});


describe('painel /dashboard', () => {
  it('mostra o cofre vazio com o aviso de dados de exemplo', async () => {
    setYieldSourceForTests(new MockYieldSource({ storage: memoryStorage(), random: () => 0.5 }));
    renderInFamily(<DashboardPage />);
    expect(await screen.findByText('Valor no cofre')).toBeInTheDocument();
    expect(screen.getByRole('note')).toHaveTextContent('Dados de exemplo');
    expect(screen.getByText('Nenhuma movimentação ainda.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Enviar rendimento' })).toBeDisabled();
  });

  it('o faucet de teste põe USDC na carteira e entra no histórico', async () => {
    setYieldSourceForTests(new MockYieldSource({ storage: memoryStorage(), random: () => 0.5 }));
    renderInFamily(<DashboardPage />);
    fireEvent.click(await screen.findByRole('button', { name: 'Pegar 1.000 USDC de teste' }));
    expect(await screen.findByText('USDC de teste na carteira.')).toBeInTheDocument();
    await waitFor(() => expect(screen.getAllByText('1.000,00 USDC').length).toBeGreaterThan(0));
    expect(screen.getByText('USDC de teste')).toBeInTheDocument();
  });

  it('sem faucet no ambiente real', async () => {
    setYieldSourceForTests(
      new MockYieldSource({ storage: memoryStorage(), random: () => 0.5, withFaucet: false }),
    );
    renderInFamily(<DashboardPage />);
    await screen.findByText('Valor no cofre');
    expect(screen.queryByRole('button', { name: 'Pegar 1.000 USDC de teste' })).toBeNull();
  });

  it('com destino e rendimento, envia só o rendimento e o principal fica', async () => {
    let t = 1_700_000_000_000;
    const src = new MockYieldSource({
      storage: memoryStorage(),
      now: () => t,
      apyPercent: 10,
      speed: 1,
      random: () => 0.5,
    });
    await src.faucet!(1000);
    await src.deposit(1000);
    await src.setDestination(`G${'A'.repeat(55)}`);
    t += 365 * 24 * 60 * 60 * 1000;
    setYieldSourceForTests(src);
    renderInFamily(<DashboardPage />);
    const send = await screen.findByRole('button', { name: 'Enviar rendimento' });
    await waitFor(() => expect(send).toBeEnabled());
    fireEvent.click(send);
    expect(await screen.findByText('Rendimento enviado ao destino.')).toBeInTheDocument();
    const p = await src.getPosition();
    expect(p.principal).toBe(1000);
    expect(p.yieldSent).toBeCloseTo(100, 1);
  });

  it('no computador mostra os indicadores em linha e o histórico em tabela', async () => {
    setViewport(false);
    const src = new MockYieldSource({ storage: memoryStorage(), random: () => 0.5 });
    await src.faucet!(1000);
    await src.deposit(400);
    setYieldSourceForTests(src);
    renderInFamily(<DashboardPage />);
    expect(await screen.findByRole('heading', { name: 'Seu cofre' })).toBeInTheDocument();
    expect(await screen.findByRole('table')).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Transação' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Depositar' })).toBeInTheDocument();
  });
});
