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
import { WalletService } from '../wallet/wallet.service';
import { LedgerService } from '../ledger/ledger.service';
import { APP_CONFIG } from '../config/config.module';
import type { Env } from '../config/env';
import { BuildTxResponse, SubmitTxDto } from '@yield2pay/shared';

@Injectable()
export class WithdrawService {
  private readonly logger = new Logger(WithdrawService.name);

  constructor(
    private readonly vault: VaultService,
    private readonly stellar: StellarService,
    private readonly wallet: WalletService,
    private readonly ledger: LedgerService,
    private readonly builtTx: BuiltTxService,
    @Inject(APP_CONFIG) private readonly config: Env,
  ) {}

  /** Monta o saque, limitado ao que a carteira tem no cofre agora. */
  async build(userId: string, amount: bigint): Promise<BuildTxResponse> {
    const address = await this.wallet.getAddress(userId);
    const position = await this.vault.getPositionValue(address);
    if (amount > position) {
      throw new BadRequestException('amount exceeds vault position');
    }
    const { xdr } = await this.vault.buildWithdraw(address, amount);
    const hash = await this.builtTx.remember(userId, 'withdraw', xdr);
    return { xdr, hash };
  }

  /**
   * Envia o saque que o servidor montou. O valor gravado é o que a rede
   * registrou saindo do cofre para a carteira; o `amount` do cliente é ignorado.
   */
  async submit(userId: string, dto: SubmitTxDto): Promise<{ txHash: string }> {
    const registered = await this.wallet.getAddress(userId);
    if (dto.stellarAddress !== registered) {
      throw new ForbiddenException(
        'stellar address does not match registered wallet',
      );
    }
    const hash = await this.builtTx.claim(userId, 'withdraw', dto.xdr);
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
      from: this.config.vaultAddress,
      to: registered,
    });
    if (amount <= 0n) {
      this.logger.error(
        `withdraw ${result.txHash} confirmed but no USDC transfer to the wallet was found`,
      );
      throw new InternalServerErrorException(
        'withdraw confirmed but amount could not be read from the network',
      );
    }
    await this.ledger.recordWithdraw(userId, amount, result.txHash);
    return { txHash: result.txHash };
  }
}
