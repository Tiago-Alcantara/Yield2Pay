/**
 * Módulo: PrivyService
 * Criado em: 2026-10-21
 * Última atualização: 2026-12-22
 * Intuito: o serviço não aceita mais sessão local: um token qualquer só passa se a Privy confirmar.
 * Sequência: um token falso é recusado sem chamar a rede de verdade.
 */
import { describe, expect, it, vi } from 'vitest';

vi.mock('./privy-token-cache', () => ({
  fetchPrivyVerificationKey: vi.fn(),
  createPrivyTokenCache: () => ({
    verify: vi.fn().mockRejectedValue(new Error('invalid token')),
  }),
}));

import { PrivyService } from './privy.service';
import type { Env } from '../config/env';

describe('PrivyService', () => {
  it('recusa o antigo token de sessão local', async () => {
    const service = new PrivyService({
      privyAppId: 'app',
      privyAppSecret: 'secret',
    } as Env);
    await expect(service.verify('local-dev')).rejects.toThrow('invalid token');
  });
});
