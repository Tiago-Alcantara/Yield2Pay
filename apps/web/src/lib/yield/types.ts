/**
 * Contrato entre as telas e os dados de dinheiro.
 *
 * As telas só conhecem `YieldDataSource`. Hoje quem responde é a fonte de
 * exemplo (mockSource.ts); quando o back estiver pronto, a fonte da API
 * (apiSource.ts) passa a responder e as telas não mudam.
 *
 * Valores em USDC (número com casas decimais), só para exibição. A API real
 * trabalha em base units de 7 casas; a conversão fica dentro da fonte da API.
 */

export type YieldTxKind = 'faucet' | 'deposit' | 'withdraw' | 'harvest' | 'destination';

export interface YieldTx {
  id: string;
  kind: YieldTxKind;
  /** Valor em USDC. Zero para a troca de destino. */
  amount: number;
  /** Hash da transação na rede. */
  hash: string;
  /** ISO 8601. */
  at: string;
  /** Endereço de destino, só em `destination` e `harvest`. */
  destination?: string;
}

export interface YieldPosition {
  network: 'testnet';
  /** Endereço Stellar da carteira do usuário (G...). */
  walletAddress: string;
  /** USDC parado na carteira, fora do cofre. */
  walletUsdc: number;
  /** Quanto o usuário depositou e ainda não sacou (a base). */
  principal: number;
  /** Valor atual das cotas no cofre (principal + rendimento). */
  vaultValue: number;
  /** Rendimento que pode ser enviado ao destino: vaultValue − principal. */
  yieldAvailable: number;
  /** Rendimento já enviado ao destino, somado. */
  yieldSent: number;
  /** Taxa anual do cofre, em %. */
  apyPercent: number;
  /** Valor de 1 cota do cofre em USDC. */
  sharePrice: number;
  /** Endereço Stellar que recebe o rendimento, ou null se ainda não escolhido. */
  destination: string | null;
}

export interface YieldDataSource {
  /** 'mock' mostra o aviso de dados de exemplo nas telas. */
  readonly kind: 'mock' | 'api';
  getPosition(): Promise<YieldPosition>;
  listTransactions(): Promise<YieldTx[]>;
  deposit(amount: number): Promise<YieldTx>;
  withdraw(amount: number): Promise<YieldTx>;
  setDestination(address: string): Promise<YieldTx>;
  /** Envia só o rendimento disponível ao destino. Nunca toca o principal. */
  harvest(): Promise<YieldTx>;
  /** USDC de teste. Só existe no ambiente de desenvolvimento. */
  faucet?(amount: number): Promise<YieldTx>;
}

export type YieldErrorCode =
  | 'invalid_amount'
  | 'insufficient_wallet'
  | 'above_principal'
  | 'invalid_address'
  | 'no_destination'
  | 'no_yield'
  | 'not_available';

export class YieldError extends Error {
  constructor(readonly code: YieldErrorCode) {
    super(code);
    this.name = 'YieldError';
  }
}
