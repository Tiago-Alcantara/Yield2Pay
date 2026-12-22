/**
 * Módulo: stellar.service
 * Criado em: 2026-06-24
 * Última atualização: 2026-12-22
 * Intuito: A rede monta o hash, cria a conta que falta, patrocina a taxa e lê o saldo nativo.
 * Sequência: returns a 0x-prefixed 32-byte hash for signing; hash matches the SDK transaction hash; does nothing when the account already exists; submits a createAccount tx when the account is missing; throws when the createAccount tx is not confirmed; ensureAccountFunded re-throws when getAccount rejects with a non-not-found error; wraps the inner tx in a sponsor-signed fee bump and submits it; recusa transação de outra origem; recusa assinatura que não é do usuário; lê as transferências dos eventos da rede; soma só as transferências do token, origem e destino pedidos.
 */
import { StellarService, sumTransfers, transfersFrom } from './stellar.service';
import {
  Address,
  StrKey,
  nativeToScVal,
  xdr as StellarXdr,
  Keypair,
  TransactionBuilder,
  Transaction,
  Account,
  Operation,
  Asset,
  Networks,
  BASE_FEE,
  rpc,
} from '@stellar/stellar-sdk';

const SPONSOR_KP = Keypair.random();
const cfg = {
  sorobanRpcUrl: 'https://soroban-testnet.stellar.org',
  stellarNetwork: 'testnet',
  feeSponsorSecretKey: SPONSOR_KP.secret(),
} as any;

function sampleTx(): { xdr: string; address: string; kp: Keypair } {
  const kp = Keypair.random();
  const tx = new TransactionBuilder(new Account(kp.publicKey(), '0'), {
    fee: BASE_FEE,
    networkPassphrase: Networks.TESTNET,
  })
    .addOperation(
      Operation.payment({
        destination: kp.publicKey(),
        asset: Asset.native(),
        amount: '1',
      }),
    )
    .setTimeout(60)
    .build();
  return { xdr: tx.toXDR(), address: kp.publicKey(), kp };
}

// ── hashForSigning ────────────────────────────────────────────────────────────

describe('stellar.service', () => {
  it('returns a 0x-prefixed 32-byte hash for signing', () => {
    const { hash } = new StellarService(cfg).hashForSigning(sampleTx().xdr);
    expect(hash).toMatch(/^0x[0-9a-f]{64}$/);
  });

  it('hash matches the SDK transaction hash', () => {
    const { xdr } = sampleTx();
    const tx = TransactionBuilder.fromXDR(xdr, Networks.TESTNET);
    expect(new StellarService(cfg).hashForSigning(xdr).hash.slice(2)).toBe(
      tx.hash().toString('hex'),
    );
  });

  // ── ensureAccountFunded ───────────────────────────────────────────────────────

  it('does nothing when the account already exists', async () => {
    const server = {
      getAccount: vi
        .fn()
        .mockResolvedValue(new Account(Keypair.random().publicKey(), '1')),
      sendTransaction: vi.fn(),
    } as unknown as rpc.Server;

    await new StellarService(cfg, server).ensureAccountFunded(
      Keypair.random().publicKey(),
    );
    expect(server.sendTransaction).not.toHaveBeenCalled();
  });

  it('submits a createAccount tx when the account is missing', async () => {
    const server = {
      getAccount: vi
        .fn()
        .mockRejectedValueOnce(new Error('Account not found')) // user: missing
        .mockResolvedValueOnce(new Account(SPONSOR_KP.publicKey(), '42')), // sponsor
      sendTransaction: vi
        .fn()
        .mockResolvedValue({ status: 'PENDING', hash: 'h1' }),
      pollTransaction: vi
        .fn()
        .mockResolvedValue({ status: rpc.Api.GetTransactionStatus.SUCCESS }),
    } as unknown as rpc.Server;

    await new StellarService(cfg, server).ensureAccountFunded(
      Keypair.random().publicKey(),
    );
    expect(server.sendTransaction).toHaveBeenCalledTimes(1);
  });

  it('throws when the createAccount tx is not confirmed', async () => {
    const server = {
      getAccount: vi
        .fn()
        .mockRejectedValueOnce(new Error('Account not found'))
        .mockResolvedValueOnce(new Account(SPONSOR_KP.publicKey(), '42')),
      sendTransaction: vi
        .fn()
        .mockResolvedValue({ status: 'PENDING', hash: 'h2' }),
      pollTransaction: vi.fn().mockResolvedValue({
        status: rpc.Api.GetTransactionStatus.FAILED,
        resultXdr: {
          result: () => ({
            switch: () => ({ name: 'txFailed' }),
          }),
        },
      }),
    } as unknown as rpc.Server;

    await expect(
      new StellarService(cfg, server).ensureAccountFunded(
        Keypair.random().publicKey(),
      ),
    ).rejects.toThrow('failed on-chain');
  });

  // ── attachAndSubmit (fee bump) ────────────────────────────────────────────────

  it('ensureAccountFunded re-throws when getAccount rejects with a non-not-found error', async () => {
    const server = {
      getAccount: vi
        .fn()
        .mockRejectedValueOnce(new Error('RPC 500: service unavailable')),
      sendTransaction: vi.fn(),
    } as unknown as rpc.Server;

    await expect(
      new StellarService(cfg, server).ensureAccountFunded(
        Keypair.random().publicKey(),
      ),
    ).rejects.toThrow('RPC 500: service unavailable');
    expect(server.sendTransaction).not.toHaveBeenCalled();
  });

  it('wraps the inner tx in a sponsor-signed fee bump and submits it', async () => {
    const { xdr, address, kp } = sampleTx();
    const inner = TransactionBuilder.fromXDR(
      xdr,
      Networks.TESTNET,
    ) as Transaction;
    const signatureHex = '0x' + kp.sign(inner.hash()).toString('hex');

    const server = {
      sendTransaction: vi
        .fn()
        .mockResolvedValue({ status: 'PENDING', hash: 'tx123' }),
      pollTransaction: vi
        .fn()
        .mockResolvedValue({ status: rpc.Api.GetTransactionStatus.SUCCESS }),
    } as unknown as rpc.Server;

    const result = await new StellarService(cfg, server).attachAndSubmit(
      xdr,
      address,
      signatureHex,
    );

    expect(result).toEqual({ txHash: 'tx123', transfers: [] });
    const submitted = (server.sendTransaction as any).mock.calls[0][0];
    expect(submitted.toEnvelope().switch().name).toBe('envelopeTypeTxFeeBump');
  });

  it('recusa transação de outra origem', async () => {
    const { xdr, kp } = sampleTx();
    const inner = TransactionBuilder.fromXDR(xdr, Networks.TESTNET);
    const server = { sendTransaction: vi.fn() } as unknown as rpc.Server;
    const other = Keypair.random();
    await expect(
      new StellarService(cfg, server).attachAndSubmit(
        xdr,
        other.publicKey(),
        '0x' + kp.sign(inner.hash()).toString('hex'),
      ),
    ).rejects.toThrow('source');
    expect(server.sendTransaction).not.toHaveBeenCalled();
  });

  it('recusa assinatura que não é do usuário', async () => {
    const { xdr, address } = sampleTx();
    const inner = TransactionBuilder.fromXDR(xdr, Networks.TESTNET);
    const server = { sendTransaction: vi.fn() } as unknown as rpc.Server;
    const forged = Keypair.random().sign(inner.hash()).toString('hex');
    await expect(
      new StellarService(cfg, server).attachAndSubmit(xdr, address, forged),
    ).rejects.toThrow('signature');
    expect(server.sendTransaction).not.toHaveBeenCalled();
  });

  it('lê as transferências dos eventos da rede', () => {
    const usdc = StrKey.encodeContract(Buffer.alloc(32, 7));
    const vault = StrKey.encodeContract(Buffer.alloc(32, 9));
    const user = Keypair.random().publicKey();
    const response = {
      events: {
        transactionEventsXdr: [],
        contractEventsXdr: [
          [
            transferEvent(usdc, user, vault, 500n),
            transferEvent(usdc, vault, user, 7n, true),
          ],
        ],
      },
    } as any;
    expect(transfersFrom(response)).toEqual([
      { token: usdc, from: user, to: vault, amount: 500n },
      { token: usdc, from: vault, to: user, amount: 7n },
    ]);
  });

  it('soma só as transferências do token, origem e destino pedidos', () => {
    const t = (token: string, from: string, to: string, amount: bigint) => ({
      token,
      from,
      to,
      amount,
    });
    const total = sumTransfers(
      [
        t('USDC', 'G1', 'VAULT', 300n),
        t('USDC', 'G1', 'VAULT', 200n),
        t('OTHER', 'G1', 'VAULT', 999n),
        t('USDC', 'VAULT', 'STRATEGY', 500n),
      ],
      { token: 'USDC', from: 'G1', to: 'VAULT' },
    );
    expect(total).toBe(500n);
  });
});

/** Evento `transfer` de um token SEP-41; `asMap` usa o formato do CAP-67. */
function transferEvent(
  token: string,
  from: string,
  to: string,
  amount: bigint,
  asMap = false,
): StellarXdr.ContractEvent {
  const data = asMap
    ? nativeToScVal(
        { amount, to_muxed_id: 1n },
        {
          type: { amount: ['symbol', 'i128'], to_muxed_id: ['symbol', 'u64'] },
        },
      )
    : nativeToScVal(amount, { type: 'i128' });
  return new StellarXdr.ContractEvent({
    ext: new StellarXdr.ExtensionPoint(0),
    contractId: StrKey.decodeContract(token) as any,
    type: StellarXdr.ContractEventType.contract(),
    body: new StellarXdr.ContractEventBody(
      0,
      new StellarXdr.ContractEventV0({
        topics: [
          nativeToScVal('transfer', { type: 'symbol' }),
          new Address(from).toScVal(),
          new Address(to).toScVal(),
          nativeToScVal('USDC:GABC', { type: 'string' }),
        ],
        data,
      }),
    ),
  });
}
