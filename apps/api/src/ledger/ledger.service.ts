import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { VaultService } from '../vault/vault.service';
import { WalletService } from '../wallet/wallet.service';

@Injectable()
export class LedgerService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly vault: VaultService,
    private readonly wallet: WalletService,
  ) {}

  async recordDeposit(
    userId: string,
    amount: bigint,
    txHash: string,
  ): Promise<void> {
    await this.prisma.deposit.create({
      data: { userId, amount, txHash },
    });
  }

  async recordWithdraw(
    userId: string,
    amount: bigint,
    txHash: string,
  ): Promise<void> {
    // Lançamento negativo: reduz o principal agregado em principal().
    await this.prisma.deposit.create({
      data: { userId, amount: -amount, txHash },
    });
  }

  async principal(userId: string): Promise<bigint> {
    const depositAggregate = await this.prisma.deposit.aggregate({
      where: { userId },
      _sum: { amount: true },
    });
    const sum = depositAggregate._sum.amount ?? 0n;
    return sum > 0n ? sum : 0n;
  }

  async computeSpendable(userId: string) {
    // getAddress e principal são consultas independentes ao DB → rodam em
    // paralelo. getPositionValue depende do address, então vem depois.
    const [address, principal] = await Promise.all([
      this.wallet.getAddress(userId),
      this.principal(userId),
    ]);
    const vaultValue = await this.vault.getPositionValue(address);
    const spendable = vaultValue > principal ? vaultValue - principal : 0n;
    return { vaultValue, principal, spendable };
  }
}
