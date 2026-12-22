import { isStellarAddress } from './stellar';
import {
  YieldError,
  type YieldDataSource,
  type YieldPosition,
  type YieldTx,
  type YieldTxKind,
} from './types';

/**
 * Fonte de EXEMPLO. Nada aqui toca a rede: guarda tudo no localStorage e
 * simula o cofre com cotas e share price, do mesmo jeito que o contrato vai
 * fazer (base do usuário + cotas; rendimento = cotas × preço − base).
 *
 * O tempo é acelerado (`speed`, 20.000× por padrão) para o rendimento aparecer
 * em minutos na demo. Recomeçar o exemplo em Configurações zera tudo.
 */

const YEAR_MS = 365 * 24 * 60 * 60 * 1000;
const STORAGE_KEY = 'y2p:mock-yield:v1';
const BASE32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

interface MockState {
  walletAddress: string;
  walletUsdc: number;
  shares: number;
  principal: number;
  yieldSent: number;
  destination: string | null;
  /** Momento em que a cota valia 1 USDC. */
  priceEpoch: number;
  txs: YieldTx[];
}

export interface MockOptions {
  storage?: Pick<Storage, 'getItem' | 'setItem'> | null;
  now?: () => number;
  /** Taxa anual em %. */
  apyPercent?: number;
  /** Quantas vezes o tempo corre mais rápido que o relógio. */
  speed?: number;
  random?: () => number;
  /** Liga o faucet de USDC de teste (só no ambiente de desenvolvimento). */
  withFaucet?: boolean;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export class MockYieldSource implements YieldDataSource {
  readonly kind = 'mock' as const;
  private readonly storage: MockOptions['storage'];
  private readonly now: () => number;
  private readonly apy: number;
  private readonly speed: number;
  private readonly random: () => number;
  private state: MockState | null = null;
  readonly faucet?: (amount: number) => Promise<YieldTx>;

  constructor(opts: MockOptions = {}) {
    this.storage =
      opts.storage !== undefined
        ? opts.storage
        : typeof window !== 'undefined'
          ? window.localStorage
          : null;
    this.now = opts.now ?? Date.now;
    this.apy = opts.apyPercent ?? 8;
    this.speed = opts.speed ?? 20000;
    this.random = opts.random ?? Math.random;
    if (opts.withFaucet ?? true) this.faucet = (amount) => this.mintTestUsdc(amount);
  }

  private randomChars(alphabet: string, length: number): string {
    let out = '';
    for (let i = 0; i < length; i++) out += alphabet[Math.floor(this.random() * alphabet.length)];
    return out;
  }

  private load(): MockState {
    if (this.state) return this.state;
    try {
      const raw = this.storage?.getItem(STORAGE_KEY);
      if (raw) {
        this.state = JSON.parse(raw) as MockState;
        return this.state;
      }
    } catch {
      /* storage indisponível: começa do zero */
    }
    this.state = {
      walletAddress: `G${this.randomChars(BASE32, 55)}`,
      walletUsdc: 0,
      shares: 0,
      principal: 0,
      yieldSent: 0,
      destination: null,
      priceEpoch: this.now(),
      txs: [],
    };
    this.save();
    return this.state;
  }

  private save(): void {
    try {
      this.storage?.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      /* idem */
    }
  }

  private sharePrice(): number {
    const s = this.load();
    const years = ((this.now() - s.priceEpoch) * this.speed) / YEAR_MS;
    return Math.pow(1 + this.apy / 100, Math.max(0, years));
  }

  private record(kind: YieldTxKind, amount: number, destination?: string): YieldTx {
    const s = this.load();
    const tx: YieldTx = {
      id: `${this.now()}-${s.txs.length}`,
      kind,
      amount: round2(amount),
      hash: this.randomChars('0123456789abcdef', 64),
      at: new Date(this.now()).toISOString(),
      ...(destination ? { destination } : {}),
    };
    s.txs = [tx, ...s.txs];
    this.save();
    return tx;
  }

  private assertAmount(amount: number): void {
    if (!Number.isFinite(amount) || amount <= 0) throw new YieldError('invalid_amount');
  }

  async getPosition(): Promise<YieldPosition> {
    const s = this.load();
    const price = this.sharePrice();
    const vaultValue = s.shares * price;
    return {
      network: 'testnet',
      walletAddress: s.walletAddress,
      walletUsdc: round2(s.walletUsdc),
      principal: round2(s.principal),
      vaultValue: round2(vaultValue),
      yieldAvailable: round2(Math.max(0, vaultValue - s.principal)),
      yieldSent: round2(s.yieldSent),
      apyPercent: this.apy,
      sharePrice: price,
      destination: s.destination,
    };
  }

  async listTransactions(): Promise<YieldTx[]> {
    return [...this.load().txs];
  }

  private async mintTestUsdc(amount: number): Promise<YieldTx> {
    this.assertAmount(amount);
    const s = this.load();
    s.walletUsdc += amount;
    return this.record('faucet', amount);
  }

  async deposit(amount: number): Promise<YieldTx> {
    this.assertAmount(amount);
    const s = this.load();
    if (amount > s.walletUsdc + 1e-9) throw new YieldError('insufficient_wallet');
    s.walletUsdc -= amount;
    s.shares += amount / this.sharePrice();
    s.principal += amount;
    return this.record('deposit', amount);
  }

  async withdraw(amount: number): Promise<YieldTx> {
    this.assertAmount(amount);
    const s = this.load();
    // Igual ao contrato: o saque devolve no máximo a base.
    if (amount > s.principal + 1e-9) throw new YieldError('above_principal');
    s.shares = Math.max(0, s.shares - amount / this.sharePrice());
    s.principal -= amount;
    s.walletUsdc += amount;
    return this.record('withdraw', amount);
  }

  async setDestination(address: string): Promise<YieldTx> {
    const clean = address.trim();
    if (!isStellarAddress(clean)) throw new YieldError('invalid_address');
    const s = this.load();
    s.destination = clean;
    return this.record('destination', 0, clean);
  }

  async harvest(): Promise<YieldTx> {
    const s = this.load();
    if (!s.destination) throw new YieldError('no_destination');
    const price = this.sharePrice();
    const available = s.shares * price - s.principal;
    if (available < 0.01) throw new YieldError('no_yield');
    // Resgata só as cotas que valem o rendimento: a base fica intacta.
    s.shares -= available / price;
    s.yieldSent += available;
    return this.record('harvest', available, s.destination);
  }

  /** Apaga os dados de exemplo (usado em "Recomeçar exemplo" e nos testes). */
  reset(): void {
    this.state = null;
    try {
      this.storage?.setItem(STORAGE_KEY, '');
    } catch {
      /* idem */
    }
  }
}
