/**
 * Módulo: auth.guard
 * Criado em: 2026-06-24
 * Última atualização: 2026-10-22
 * Intuito: O guarda só deixa passar um token que o Privy confirma, e grava o userId no pedido.
 * Sequência: rejects when no bearer token; rejects when bearer token is empty; rejects when verify throws; verifies token and attaches userId.
 */
import { AuthGuard } from './auth.guard';
import { UnauthorizedException } from '@nestjs/common';

const ctx = (headers: Record<string, string>) =>
  ({
    switchToHttp: () => ({ getRequest: () => ({ headers }) as any }),
  }) as any;

describe('auth.guard', () => {
  it('rejects when no bearer token', async () => {
    const guard = new AuthGuard(
      { verify: vi.fn() } as any,
      { findOrCreate: vi.fn() } as any,
    );
    await expect(guard.canActivate(ctx({}))).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('rejects when bearer token is empty', async () => {
    const guard = new AuthGuard(
      { verify: vi.fn() } as any,
      { findOrCreate: vi.fn() } as any,
    );
    await expect(
      guard.canActivate(ctx({ authorization: 'Bearer ' })),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects when verify throws', async () => {
    const privy = { verify: vi.fn().mockRejectedValue(new Error('expired')) };
    const guard = new AuthGuard(privy as any, { findOrCreate: vi.fn() } as any);
    const req: any = { headers: { authorization: 'Bearer badtoken' } };
    await expect(
      guard.canActivate({
        switchToHttp: () => ({ getRequest: () => req }),
      } as any),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(req.userId).toBeUndefined();
  });

  it('verifies token and attaches userId', async () => {
    const privy = {
      verify: vi.fn().mockResolvedValue({ privyUserId: 'did:privy:z' }),
    };
    const users = { findOrCreate: vi.fn().mockResolvedValue({ id: 'u_9' }) };
    const guard = new AuthGuard(privy as any, users as any);
    const req: any = { headers: { authorization: 'Bearer tok123' } };
    const ok = await guard.canActivate({
      switchToHttp: () => ({ getRequest: () => req }),
    } as any);
    expect(ok).toBe(true);
    expect(privy.verify).toHaveBeenCalledWith('tok123');
    expect(users.findOrCreate).toHaveBeenCalledWith('did:privy:z');
    expect(req.userId).toBe('u_9');
  });
});
