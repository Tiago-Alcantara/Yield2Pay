import { YieldError, type YieldDataSource } from './types';

/**
 * Fonte da API. Ainda não ligada: entra com a API mínima e o contrato
 * (issues #19, #26). Até lá, cada chamada avisa que não está disponível.
 *
 * Quando ligar: converter USDC ⇄ base units (7 casas), montar a transação na
 * API, assinar com a carteira da Privy (src/lib/useStellarTx.ts) e submeter.
 */
function notYet(): never {
  throw new YieldError('not_available');
}

export const apiYieldSource: YieldDataSource = {
  kind: 'api',
  getPosition: async () => notYet(),
  listTransactions: async () => notYet(),
  deposit: async () => notYet(),
  withdraw: async () => notYet(),
  setDestination: async () => notYet(),
  harvest: async () => notYet(),
};
