/**
 * Módulo: shared-entry
 * Criado em: 2026-10-21
 * Última atualização: 2026-12-22
 * Intuito: O require() do pacote compartilhado, que o Nest usa em runtime, carrega sem erro.
 * Sequência: loads the shared package with require().
 */
import { createRequire } from 'node:module';

const nodeRequire = createRequire(import.meta.url);

describe('@yield2pay/shared CommonJS entry', () => {
  it('loads the shared package with require()', () => {
    expect(() => nodeRequire('@yield2pay/shared')).not.toThrow();
  });
});
