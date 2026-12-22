/**
 * Módulo: built-tx.service
 * Criado em: 2026-12-22
 * Última atualização: 2026-12-22
 * Intuito: O patrocinador só paga a taxa de uma transação que este servidor montou para o mesmo usuário, uma vez só.
 * Sequência: guarda o hash sem 0x; aceita o mesmo XDR que montou; recusa um XDR diferente do montado; recusa XDR inválido; recusa XDR de fee-bump; libera para nova tentativa.
 */
import { BadRequestException } from '@nestjs/common';
import {
  Account,
  Asset,
  BASE_FEE,
  Keypair,
  Networks,
  Operation,
  TransactionBuilder,
} from '@stellar/stellar-sdk';
import { BuiltTxService } from './built-tx.service';
import { StellarService } from './stellar.service';

const cfg = {
  sorobanRpcUrl: 'https://soroban-testnet.stellar.org',
  stellarNetwork: 'testnet',
  feeSponsorSecretKey: Keypair.random().secret(),
} as any;
const stellar = new StellarService(cfg, {} as any);

function txXdr(source: Keypair, amount = '1'): string {
  return new TransactionBuilder(new Account(source.publicKey(), '5'), {
    fee: BASE_FEE,
    networkPassphrase: Networks.TESTNET,
  })
    .addOperation(
      Operation.payment({
        destination: Keypair.random().publicKey(),
        asset: Asset.native(),
        amount,
      }),
    )
    .setTimeout(60)
    .build()
    .toXDR();
}

/** Prisma de mentira: guarda só o que o serviço lê e escreve. */
function fakePrisma() {
  const rows: Array<{
    userId: string;
    kind: string;
    hash: string;
    usedAt: Date | null;
    createdAt: Date;
  }> = [];
  return {
    rows,
    builtTx: {
      create: vi.fn(async ({ data }: any) => {
        rows.push({ ...data, usedAt: null, createdAt: new Date() });
      }),
      updateMany: vi.fn(async ({ where, data }: any) => {
        const hit = rows.filter(
          (r) =>
            r.hash === where.hash &&
            (where.userId === undefined || r.userId === where.userId) &&
            (where.kind === undefined || r.kind === where.kind) &&
            (where.usedAt === undefined || r.usedAt === where.usedAt) &&
            (where.createdAt === undefined ||
              r.createdAt >= where.createdAt.gte),
        );
        hit.forEach((r) => Object.assign(r, data));
        return { count: hit.length };
      }),
    },
  };
}

describe('BuiltTxService', () => {
  it('guarda o hash sem 0x e devolve o hash para assinar', async () => {
    const prisma = fakePrisma();
    const svc = new BuiltTxService(prisma as any, stellar);
    const xdr = txXdr(Keypair.random());
    const hash = await svc.remember('u1', 'deposit', xdr);
    expect(hash).toMatch(/^0x[0-9a-f]{64}$/);
    expect(prisma.rows[0].hash).toBe(hash.slice(2));
  });

  it('aceita o mesmo XDR que montou, uma vez só', async () => {
    const prisma = fakePrisma();
    const svc = new BuiltTxService(prisma as any, stellar);
    const xdr = txXdr(Keypair.random());
    await svc.remember('u1', 'deposit', xdr);
    await expect(svc.claim('u1', 'deposit', xdr)).resolves.toHaveLength(64);
    await expect(svc.claim('u1', 'deposit', xdr)).rejects.toThrow(
      BadRequestException,
    );
  });

  it('recusa um XDR diferente do montado, de outro usuário ou de outro tipo', async () => {
    const prisma = fakePrisma();
    const svc = new BuiltTxService(prisma as any, stellar);
    const kp = Keypair.random();
    const built = txXdr(kp, '1');
    await svc.remember('u1', 'deposit', built);
    const tampered = txXdr(kp, '1000');
    await expect(svc.claim('u1', 'deposit', tampered)).rejects.toThrow(
      BadRequestException,
    );
    await expect(svc.claim('u2', 'deposit', built)).rejects.toThrow(
      BadRequestException,
    );
    await expect(svc.claim('u1', 'withdraw', built)).rejects.toThrow(
      BadRequestException,
    );
  });

  it('recusa XDR inválido', async () => {
    const svc = new BuiltTxService(fakePrisma() as any, stellar);
    await expect(svc.claim('u1', 'deposit', 'lixo')).rejects.toThrow(
      BadRequestException,
    );
  });

  it('recusa XDR de fee-bump', async () => {
    const svc = new BuiltTxService(fakePrisma() as any, stellar);
    const kp = Keypair.random();
    const inner = TransactionBuilder.fromXDR(
      txXdr(kp),
      Networks.TESTNET,
    ) as any;
    inner.sign(kp);
    const sponsor = Keypair.random();
    const bump = TransactionBuilder.buildFeeBumpTransaction(
      sponsor,
      '200',
      inner,
      Networks.TESTNET,
    );
    await expect(svc.claim('u1', 'deposit', bump.toXDR())).rejects.toThrow(
      'fee-bump',
    );
  });

  it('libera a transação para nova tentativa', async () => {
    const prisma = fakePrisma();
    const svc = new BuiltTxService(prisma as any, stellar);
    const xdr = txXdr(Keypair.random());
    await svc.remember('u1', 'withdraw', xdr);
    const hash = await svc.claim('u1', 'withdraw', xdr);
    await svc.release(hash);
    await expect(svc.claim('u1', 'withdraw', xdr)).resolves.toBe(hash);
  });
});
