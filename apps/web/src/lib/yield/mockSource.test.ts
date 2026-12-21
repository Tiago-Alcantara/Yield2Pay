/**
 * Módulo: yield/mockSource
 * Intuito: a fonte de exemplo segue as regras do contrato: o rendimento sai
 * para o destino e o principal nunca sai por harvest.
 */
import { describe, expect, it } from 'vitest';
import { MockYieldSource } from './mockSource';
import { YieldError } from './types';

const DEST = `G${'A'.repeat(55)}`;
const YEAR = 365 * 24 * 60 * 60 * 1000;

function memoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
  };
}

function setup() {
  let t = 1_700_000_000_000;
  const src = new MockYieldSource({
    storage: memoryStorage(),
    now: () => t,
    apyPercent: 10,
    speed: 1,
    random: () => 0.5,
  });
  return { src, advance: (ms: number) => (t += ms) };
}

describe('MockYieldSource', () => {
  it('cria uma carteira Stellar de exemplo sem saldo', async () => {
    const { src } = setup();
    const p = await src.getPosition();
    expect(p.walletAddress).toMatch(/^G[A-Z2-7]{55}$/);
    expect(p.walletUsdc).toBe(0);
    expect(p.principal).toBe(0);
  });

  it('deposita do saldo da carteira e guarda a base', async () => {
    const { src } = setup();
    await src.faucet!(1000);
    await src.deposit(400);
    const p = await src.getPosition();
    expect(p.walletUsdc).toBe(600);
    expect(p.principal).toBe(400);
    expect(p.vaultValue).toBe(400);
  });

  it('não deposita mais do que tem na carteira', async () => {
    const { src } = setup();
    await src.faucet!(100);
    await expect(src.deposit(200)).rejects.toEqual(new YieldError('insufficient_wallet'));
  });

  it('o rendimento cresce com o share price e o harvest manda só ele ao destino', async () => {
    const { src, advance } = setup();
    await src.faucet!(1000);
    await src.deposit(1000);
    await src.setDestination(DEST);
    advance(YEAR);
    const before = await src.getPosition();
    expect(before.yieldAvailable).toBeCloseTo(100, 1);
    const tx = await src.harvest();
    expect(tx.kind).toBe('harvest');
    expect(tx.amount).toBeCloseTo(100, 1);
    expect(tx.destination).toBe(DEST);
    const after = await src.getPosition();
    expect(after.principal).toBe(1000);
    expect(after.vaultValue).toBeCloseTo(1000, 1);
    expect(after.yieldAvailable).toBe(0);
    expect(after.yieldSent).toBeCloseTo(100, 1);
  });

  it('não faz harvest sem destino nem sem rendimento', async () => {
    const { src } = setup();
    await src.faucet!(10);
    await src.deposit(10);
    await expect(src.harvest()).rejects.toEqual(new YieldError('no_destination'));
    await src.setDestination(DEST);
    await expect(src.harvest()).rejects.toEqual(new YieldError('no_yield'));
  });

  it('o saque devolve no máximo a base', async () => {
    const { src } = setup();
    await src.faucet!(500);
    await src.deposit(500);
    await expect(src.withdraw(501)).rejects.toEqual(new YieldError('above_principal'));
    await src.withdraw(200);
    const p = await src.getPosition();
    expect(p.principal).toBe(300);
    expect(p.walletUsdc).toBe(200);
  });

  it('recusa destino que não é conta Stellar', async () => {
    const { src } = setup();
    await expect(src.setDestination('abc')).rejects.toEqual(new YieldError('invalid_address'));
  });

  it('sem faucet no ambiente real', () => {
    const src = new MockYieldSource({ storage: memoryStorage(), withFaucet: false });
    expect(src.faucet).toBeUndefined();
  });

  it('o histórico vem do mais novo para o mais antigo', async () => {
    const { src } = setup();
    await src.faucet!(50);
    await src.deposit(20);
    const txs = await src.listTransactions();
    expect(txs.map((t) => t.kind)).toEqual(['deposit', 'faucet']);
    expect(txs[0].hash).toMatch(/^[0-9a-f]{64}$/);
  });
});
