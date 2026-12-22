import { Module } from '@nestjs/common';
import { AppConfigModule } from './config/config.module';
import { HealthController } from './health/health.controller';
import { PrismaModule } from './prisma/prisma.module';
import { WalletModule } from './wallet/wallet.module';
import { VaultModule } from './vault/vault.module';
import { LedgerModule } from './ledger/ledger.module';
import { StellarModule } from './stellar/stellar.module';
import { DepositModule } from './deposit/deposit.module';
import { WithdrawModule } from './withdraw/withdraw.module';

/** Primeira entrega: login, carteira, cofre na testnet, depósito, saque e saúde. */
@Module({
  imports: [
    AppConfigModule,
    PrismaModule,
    WalletModule,
    VaultModule,
    LedgerModule,
    StellarModule,
    DepositModule,
    WithdrawModule,
  ],
  controllers: [HealthController],
  providers: [],
})
export class AppModule {}
