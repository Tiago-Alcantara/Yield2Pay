import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { StrKey } from '@stellar/stellar-sdk';
import { PrismaService } from '../prisma/prisma.service';
import { StellarService } from '../stellar/stellar.service';

@Injectable()
export class WalletService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly stellar: StellarService,
  ) {}

  async register(userId: string, stellarAddress: string) {
    if (!StrKey.isValidEd25519PublicKey(stellarAddress)) {
      throw new BadRequestException('invalid stellar address');
    }
    // Fund on-chain first; only persist once the account is live.
    await this.stellar.ensureAccountFunded(stellarAddress);
    return this.prisma.wallet.upsert({
      where: { userId },
      create: { userId, stellarAddress },
      update: { stellarAddress },
    });
  }

  async getAddress(userId: string): Promise<string> {
    const wallet = await this.prisma.wallet.findUnique({ where: { userId } });
    if (!wallet) throw new NotFoundException('wallet not registered');
    return wallet.stellarAddress;
  }
}
