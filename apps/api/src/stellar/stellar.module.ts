import { Module } from '@nestjs/common';
import { StellarService } from './stellar.service';
import { BuiltTxService } from './built-tx.service';

@Module({
  providers: [StellarService, BuiltTxService],
  exports: [StellarService, BuiltTxService],
})
export class StellarModule {}
