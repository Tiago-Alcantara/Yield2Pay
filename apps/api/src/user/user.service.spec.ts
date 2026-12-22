/**
 * Módulo: user.service
 * Criado em: 2026-06-24
 * Última atualização: 2026-10-22
 * Intuito: O usuário é achado ou criado a partir do usuário do Privy.
 * Sequência: find-or-creates by privyUserId.
 */
import { UserService } from './user.service';

const prisma = {
  user: {
    upsert: vi.fn().mockResolvedValue({ id: 'co_1' }),
  },
} as any;

describe('user.service', () => {
  it('find-or-creates by privyUserId', async () => {
    const svc = new UserService(prisma);
    const c = await svc.findOrCreate('did:privy:abc');
    expect(c.id).toBe('co_1');
    expect(prisma.user.upsert).toHaveBeenCalledWith({
      where: { privyUserId: 'did:privy:abc' },
      create: { privyUserId: 'did:privy:abc' },
      update: {},
    });
  });
});
