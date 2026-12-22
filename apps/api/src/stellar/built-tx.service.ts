import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { StellarService } from './stellar.service';

export type BuiltTxKind = 'deposit' | 'withdraw';

/** Uma transação montada vale por 30 minutos. */
const MAX_AGE_MS = 30 * 60 * 1000;

/**
 * Registro das transações que o servidor montou. O patrocinador só paga a
 * taxa de uma transação cujo hash está aqui, do mesmo usuário e do mesmo tipo,
 * e uma vez só. O hash cobre origem, sequência, operações, contrato, valores,
 * taxa e prazo, então qualquer mudança no XDR gera outro hash e é recusada.
 */
@Injectable()
export class BuiltTxService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly stellar: StellarService,
  ) {}

  /** Guarda a transação recém-montada e devolve o hash que o usuário assina. */
  async remember(
    userId: string,
    kind: BuiltTxKind,
    xdr: string,
  ): Promise<string> {
    const { hash } = this.stellar.hashForSigning(xdr);
    await this.prisma.builtTx.create({
      data: { userId, kind, hash: stripHex(hash) },
    });
    return hash;
  }

  /**
   * Marca a transação como em uso. Recusa um XDR que este servidor não montou
   * para este usuário, que já foi enviado ou que passou do prazo.
   */
  async claim(userId: string, kind: BuiltTxKind, xdr: string): Promise<string> {
    const hash = this.stellar.parseInner(xdr).hash().toString('hex');
    const { count } = await this.prisma.builtTx.updateMany({
      where: {
        hash,
        userId,
        kind,
        usedAt: null,
        createdAt: { gte: new Date(Date.now() - MAX_AGE_MS) },
      },
      data: { usedAt: new Date() },
    });
    if (count !== 1) {
      throw new BadRequestException(
        'transaction was not built by this server for this user',
      );
    }
    return hash;
  }

  /** Libera para nova tentativa quando o envio falhou antes de confirmar. */
  async release(hash: string): Promise<void> {
    await this.prisma.builtTx.updateMany({
      where: { hash },
      data: { usedAt: null },
    });
  }
}

function stripHex(hash: string): string {
  return hash.replace(/^0x/, '');
}
