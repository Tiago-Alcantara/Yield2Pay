import {
  BadRequestException,
  Inject,
  Injectable,
  Optional,
} from '@nestjs/common';
import {
  TransactionBuilder,
  Transaction,
  FeeBumpTransaction,
  Keypair,
  Networks,
  Operation,
  xdr as StellarXdr,
  rpc,
  BASE_FEE,
  Address,
  StrKey,
  scValToNative,
} from '@stellar/stellar-sdk';
import { APP_CONFIG } from '../config/config.module';
import type { Env } from '../config/env';

// Base reserve cushion for a freshly-created client account. Must cover the
// account's base reserve PLUS any subentries the first deposit creates (each
// subentry = 0.5 XLM reserve). 2 XLM covers the native-XLM vault path (no
// trustline). Revisit if a deposit ever adds subentries/trustlines.
const STARTING_BALANCE = '2'; // base reserve + buffer for future trustlines

@Injectable()
export class StellarService {
  private readonly passphrase: string;
  private readonly server: rpc.Server;
  private readonly sponsorSecret: string;
  private sponsorKeypair: Keypair | null = null;

  constructor(
    @Inject(APP_CONFIG) config: Env,
    @Optional() server?: rpc.Server,
  ) {
    this.passphrase =
      config.stellarNetwork === 'public' ? Networks.PUBLIC : Networks.TESTNET;
    this.server = server ?? new rpc.Server(config.sorobanRpcUrl);
    this.sponsorSecret = config.feeSponsorSecretKey;
  }

  /** Lido só na primeira transação: a API sobe sem a chave do patrocinador em CI e testes. */
  private get sponsor(): Keypair {
    if (!this.sponsorKeypair) {
      if (!this.sponsorSecret) {
        throw new Error('FEE_SPONSOR_SECRET_KEY não configurada');
      }
      this.sponsorKeypair = Keypair.fromSecret(this.sponsorSecret);
    }
    return this.sponsorKeypair;
  }

  hashForSigning(xdr: string): { hash: string } {
    const tx = TransactionBuilder.fromXDR(xdr, this.passphrase);
    return { hash: '0x' + tx.hash().toString('hex') };
  }

  /** Creates the account on-chain (sponsor pays) if it doesn't exist. Idempotent. */
  async ensureAccountFunded(address: string): Promise<void> {
    if (await this.exists(address)) return;
    const source = await this.server.getAccount(this.sponsor.publicKey());
    const tx = new TransactionBuilder(source, {
      fee: BASE_FEE,
      networkPassphrase: this.passphrase,
    })
      .addOperation(
        Operation.createAccount({
          destination: address,
          startingBalance: STARTING_BALANCE,
        }),
      )
      .setTimeout(30)
      .build();
    tx.sign(this.sponsor);
    await this.submit(tx);
  }

  /**
   * Confere a transação montada pelo servidor, anexa a assinatura do usuário,
   * embrulha num fee-bump pago pelo patrocinador e envia. Devolve o hash e as
   * transferências de token que a rede registrou nos eventos.
   *
   * Quem chama tem de conferir antes que o hash foi montado por este servidor
   * (BuiltTxService.claim): aqui só se confere a forma da transação.
   */
  async attachAndSubmit(
    xdr: string,
    stellarAddress: string,
    signatureHex: string,
  ): Promise<SubmitResult> {
    const tx = this.parseInner(xdr);
    if (tx.source !== stellarAddress) {
      throw new BadRequestException(
        'transaction source is not the user wallet',
      );
    }
    const kp = Keypair.fromPublicKey(stellarAddress);
    const signature = Buffer.from(signatureHex.replace(/^0x/, ''), 'hex');
    if (signature.length !== 64 || !kp.verify(tx.hash(), signature)) {
      throw new BadRequestException('invalid signature for this transaction');
    }
    tx.signatures.push(
      new StellarXdr.DecoratedSignature({
        hint: kp.signatureHint(),
        signature,
      }),
    );
    // baseFee × (ops + 1) must cover the inner fee (Soroban resource fees are large).
    const baseFee = Math.max(
      Number(BASE_FEE),
      Math.ceil(Number(tx.fee) / (tx.operations.length + 1)),
    ).toString();
    const feeBump = TransactionBuilder.buildFeeBumpTransaction(
      this.sponsor,
      baseFee,
      tx,
      this.passphrase,
    );
    feeBump.sign(this.sponsor);
    const { hash, response } = await this.submit(feeBump);
    return { txHash: hash, transfers: transfersFrom(response) };
  }

  /** Lê uma transação comum (não fee-bump) do XDR. XDR inválido vira 400. */
  parseInner(xdr: string): Transaction {
    let parsed: Transaction | FeeBumpTransaction;
    try {
      parsed = TransactionBuilder.fromXDR(xdr, this.passphrase);
    } catch {
      throw new BadRequestException('invalid transaction xdr');
    }
    if (parsed instanceof FeeBumpTransaction) {
      throw new BadRequestException('fee-bump transactions are not accepted');
    }
    return parsed;
  }

  private async exists(address: string): Promise<boolean> {
    try {
      await this.server.getAccount(address);
      return true;
    } catch (err) {
      if (err instanceof Error && err.message.includes('not found')) {
        return false;
      }
      throw err;
    }
  }

  /** Sends a signed tx, polls to a terminal ledger state, returns the hash. */
  private async submit(tx: Transaction | FeeBumpTransaction): Promise<{
    hash: string;
    response: rpc.Api.GetSuccessfulTransactionResponse;
  }> {
    const sent = await this.server.sendTransaction(tx);
    if (sent.status === 'ERROR') {
      throw new Error(
        `submit rejected by RPC: ${JSON.stringify(sent.errorResult)}`,
      );
    }
    if (sent.status === 'TRY_AGAIN_LATER') {
      throw new Error('submit throttled by RPC (TRY_AGAIN_LATER); retry later');
    }
    const final = await this.server.pollTransaction(sent.hash, {
      attempts: 30,
    });
    if (final.status === rpc.Api.GetTransactionStatus.NOT_FOUND) {
      throw new Error(
        `tx ${sent.hash} not confirmed after polling — still pending on-chain`,
      );
    }
    if (final.status === rpc.Api.GetTransactionStatus.FAILED) {
      throw new Error(
        `tx ${sent.hash} failed on-chain: ${final.resultXdr.result().switch().name}`,
      );
    }
    return { hash: sent.hash, response: final };
  }
}

/** Uma transferência de token (evento `transfer` de um contrato SEP-41). */
export interface TokenTransfer {
  /** Contrato do token (C...). */
  token: string;
  from: string;
  to: string;
  amount: bigint;
}

export interface SubmitResult {
  txHash: string;
  transfers: TokenTransfer[];
}

/** Soma o que passou de `from` para `to` no token dado. */
export function sumTransfers(
  transfers: TokenTransfer[],
  filter: { token: string; from: string; to: string },
): bigint {
  return transfers
    .filter(
      (t) =>
        t.token === filter.token &&
        t.from === filter.from &&
        t.to === filter.to,
    )
    .reduce((total, t) => total + t.amount, 0n);
}

/**
 * Tira as transferências dos eventos de contrato da transação confirmada.
 * Usa `events.contractEventsXdr` do RPC e, se vier vazio, o meta da transação.
 */
export function transfersFrom(
  response: rpc.Api.GetSuccessfulTransactionResponse,
): TokenTransfer[] {
  let events: StellarXdr.ContractEvent[] = (
    response.events?.contractEventsXdr ?? []
  ).flat();
  if (events.length === 0) events = eventsFromMeta(response.resultMetaXdr);
  const out: TokenTransfer[] = [];
  for (const event of events) {
    const transfer = toTransfer(event);
    if (transfer) out.push(transfer);
  }
  return out;
}

function eventsFromMeta(
  meta: StellarXdr.TransactionMeta | undefined,
): StellarXdr.ContractEvent[] {
  if (!meta) return [];
  try {
    switch (meta.switch()) {
      case 3:
        return meta.v3().sorobanMeta()?.events() ?? [];
      case 4:
        return meta
          .v4()
          .operations()
          .flatMap((op) => op.events());
      default:
        return [];
    }
  } catch {
    return [];
  }
}

function toTransfer(event: StellarXdr.ContractEvent): TokenTransfer | null {
  const contractId = event.contractId();
  if (!contractId) return null;
  const body = event.body().v0();
  const topics = body.topics();
  if (topics.length < 3) return null;
  try {
    if (scValToNative(topics[0]) !== 'transfer') return null;
    const from = Address.fromScVal(topics[1]).toString();
    const to = Address.fromScVal(topics[2]).toString();
    const data: unknown = scValToNative(body.data());
    // CAP-67: o dado pode ser o i128 direto ou um mapa { amount, to_muxed_id }.
    const raw =
      data && typeof data === 'object' && 'amount' in data ? data.amount : data;
    if (typeof raw !== 'bigint') return null;
    return {
      token: StrKey.encodeContract(
        Buffer.from(contractId as unknown as Buffer),
      ),
      from,
      to,
      amount: raw,
    };
  } catch {
    return null;
  }
}
