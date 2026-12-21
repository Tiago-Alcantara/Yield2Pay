/**
 * Ambiente da demo, os dois na testnet:
 * - dev: desenvolvimento e teste, com faucet de USDC e ajudas;
 * - real: limpo, simula a vida real, sem nenhuma ajuda.
 */
export type Y2PEnv = 'dev' | 'real';

export function y2pEnv(): Y2PEnv {
  return process.env.NEXT_PUBLIC_Y2P_ENV === 'real' ? 'real' : 'dev';
}

/** Fonte dos dados: exemplo (padrão) ou a API. */
export function dataSourceKind(): 'mock' | 'api' {
  return process.env.NEXT_PUBLIC_DATA_SOURCE === 'api' ? 'api' : 'mock';
}
