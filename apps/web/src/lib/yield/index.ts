import { apiYieldSource } from './apiSource';
import { dataSourceKind, y2pEnv } from './env';
import { MockYieldSource } from './mockSource';
import type { YieldDataSource } from './types';

export * from './types';
export * from './stellar';
export { y2pEnv, dataSourceKind } from './env';
export { MockYieldSource } from './mockSource';

let source: YieldDataSource | null = null;

/** A fonte de dados das telas. Troca por NEXT_PUBLIC_DATA_SOURCE=api. */
export function getYieldSource(): YieldDataSource {
  if (source) return source;
  if (dataSourceKind() === 'api') {
    source = apiYieldSource;
  } else {
    // O faucet só existe no ambiente de desenvolvimento.
    source = new MockYieldSource({ withFaucet: y2pEnv() !== 'real' });
  }
  return source;
}

/** Só para testes: troca a fonte usada pelas telas. */
export function setYieldSourceForTests(next: YieldDataSource | null): void {
  source = next;
}
