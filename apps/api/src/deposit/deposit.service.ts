import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { VaultService } from '../vault/vault.service';
import { StellarService, sumTransfers } from '../stellar/stellar.service';
import { BuiltTxService } from '../stellar/built-tx.service';
import { LedgerService } from '../ledger/ledger.service';
import { WalletService } from '../wallet/wallet.service';
import { APP_CONFIG } from '../config/config.module';
import type { Env } from '../config/env';
import { BuildTxResponse, SubmitTxDto } from '@yield2pay/shared';

// Teto de um depósito: 10.000 USDC (7 casas).
const MAX_DEPOSIT_BASE_UNITS = 100_000_000_000n;

@Injectable()
export class DepositService {
  private readonly logger = new Logger(DepositService.name);

  constructor(
    private readonly vault: VaultService,
    private readonly stellar: StellarService,
    private readonly ledger: LedgerService,
    private readonly wallet: WalletService,
    private readonly builtTx: BuiltTxService,
    @Inject(APP_CONFIG) private readonly config: Env,
  ) {}

  async build(userId: string, amount: bigint): Promise<BuildTxResponse> {
    if (amount > MAX_DEPOSIT_BASE_UNITS) {
      throw new BadRequestException('amount exceeds maximum deposit');
    }
    // O depósito falha on-chain se a carteira não tiver USDC.
    const address = await this.wallet.getAddress(userId);
    const { xdr } = await this.vault.buildDeposit(address, amount);
    const hash = await this.builtTx.remember(userId, 'deposit', xdr);
    return { xdr, hash };
  }

  /**
   * Envia o depósito que o servidor montou. O valor gravado no ledger é o que
   * a rede registrou saindo da carteira para o cofre; o `amount` do cliente é
   * ignorado.
   */
  async submit(userId: string, dto: SubmitTxDto): Promise<{ txHash: string }> {
    const registered = await this.wallet.getAddress(userId);
    if (dto.stellarAddress !== registered) {
      throw new ForbiddenException(
        'stellar address does not match registered wallet',
      );
    }
    const hash = await this.builtTx.claim(userId, 'deposit', dto.xdr);
    let result;
    try {
      result = await this.stellar.attachAndSubmit(
        dto.xdr,
        registered,
        dto.signatureHex,
      );
    } catch (e) {
      await this.builtTx.release(hash);
      throw e;
    }
    const amount = sumTransfers(result.transfers, {
      token: this.config.usdcAddress,
      from: registered,
      to: this.config.vaultAddress,
    });
    if (amount <= 0n) {
      this.logger.error(
        `deposit ${result.txHash} confirmed but no USDC transfer to the vault was found`,
      );
      throw new InternalServerErrorException(
        'deposit confirmed but amount could not be read from the network',
      );
    }
    await this.ledger.recordDeposit(userId, amount, result.txHash);
    return { txHash: result.txHash };
  }
}
