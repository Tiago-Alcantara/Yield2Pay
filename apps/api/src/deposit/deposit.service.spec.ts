/**
 * Módulo: deposit.service
 * Criado em: 2026-06-24
 * Última atualização: 2026-12-22
 * Intuito: O depósito só envia a transação que o servidor montou e grava o valor que a rede registrou, nunca o que o cliente diz.
 * Sequência: build: monta o xdr do cofre e registra o hash; build: rejeita amount acima do teto; submit: grava o valor da rede e ignora o amount adulterado; submit: recusa XDR que o servidor não montou sem pagar taxa; submit: libera a transação quando o envio falha; submit: erro quando a rede não mostra a transferência; submit: rejeita endereço que não é da carteira registrada.
 */
import {
  BadRequestException,
  ForbiddenException,
  InternalServerErrorException,
} from '@nestjs/common';
import { DepositService } from './deposit.service';

const config = { usdcAddress: 'CUSDC', vaultAddress: 'CVAULT' } as any;

function make(over: Partial<Record<string, any>> = {}) {
  const deps = {
    vault: { buildDeposit: vi.fn().mockResolvedValue({ xdr: 'XDR1' }) },
    stellar: {
      attachAndSubmit: vi.fn().mockResolvedValue({
        txHash: 'TX9',
        transfers: [
          { token: 'CUSDC', from: 'GADDR', to: 'CVAULT', amount: 1000000n },
          { token: 'CUSDC', from: 'CVAULT', to: 'CSTRAT', amount: 1000000n },
        ],
      }),
    },
    ledger: { recordDeposit: vi.fn().mockResolvedValue(undefined) },
    wallet: { getAddress: vi.fn().mockResolvedValue('GADDR') },
    builtTx: {
      remember: vi.fn().mockResolvedValue('0xabc'),
      claim: vi.fn().mockResolvedValue('abc'),
      release: vi.fn().mockResolvedValue(undefined),
    },
    ...over,
  };
  const svc = new DepositService(
    deps.vault as any,
    deps.stellar as any,
    deps.ledger as any,
    deps.wallet as any,
    deps.builtTx as any,
    config,
  );
  return { svc, ...deps };
}

const dto = {
  xdr: 'X',
  signatureHex: '0xsig',
  stellarAddress: 'GADDR',
  amount: '999999999999',
};

describe('deposit.service', () => {
  it('build: monta o xdr do cofre e registra o hash', async () => {
    const { svc, vault, builtTx } = make();
    const r = await svc.build('u1', 1000000n);
    expect(vault.buildDeposit).toHaveBeenCalledWith('GADDR', 1000000n);
    expect(builtTx.remember).toHaveBeenCalledWith('u1', 'deposit', 'XDR1');
    expect(r).toEqual({ xdr: 'XDR1', hash: '0xabc' });
  });

  it('build: rejeita amount acima do teto', async () => {
    const { svc, vault } = make();
    await expect(svc.build('u1', 100_000_000_001n)).rejects.toThrow(
      BadRequestException,
    );
    expect(vault.buildDeposit).not.toHaveBeenCalled();
  });

  it('submit: grava o valor da rede e ignora o amount adulterado', async () => {
    const { svc, stellar, ledger, builtTx } = make();
    const r = await svc.submit('u1', dto);
    expect(builtTx.claim).toHaveBeenCalledWith('u1', 'deposit', 'X');
    expect(stellar.attachAndSubmit).toHaveBeenCalledWith('X', 'GADDR', '0xsig');
    expect(ledger.recordDeposit).toHaveBeenCalledWith('u1', 1000000n, 'TX9');
    expect(r).toEqual({ txHash: 'TX9' });
  });

  it('submit: recusa XDR que o servidor não montou sem pagar taxa', async () => {
    const { svc, stellar, ledger } = make({
      builtTx: {
        remember: vi.fn(),
        claim: vi
          .fn()
          .mockRejectedValue(new BadRequestException('not built here')),
        release: vi.fn(),
      },
    });
    await expect(svc.submit('u1', dto)).rejects.toThrow(BadRequestException);
    expect(stellar.attachAndSubmit).not.toHaveBeenCalled();
    expect(ledger.recordDeposit).not.toHaveBeenCalled();
  });

  it('submit: libera a transação quando o envio falha', async () => {
    const { svc, builtTx, ledger } = make({
      stellar: { attachAndSubmit: vi.fn().mockRejectedValue(new Error('rpc')) },
    });
    await expect(svc.submit('u1', dto)).rejects.toThrow('rpc');
    expect(builtTx.release).toHaveBeenCalledWith('abc');
    expect(ledger.recordDeposit).not.toHaveBeenCalled();
  });

  it('submit: erro quando a rede não mostra a transferência', async () => {
    const { svc, ledger } = make({
      stellar: {
        attachAndSubmit: vi
          .fn()
          .mockResolvedValue({ txHash: 'TX9', transfers: [] }),
      },
    });
    await expect(svc.submit('u1', dto)).rejects.toThrow(
      InternalServerErrorException,
    );
    expect(ledger.recordDeposit).not.toHaveBeenCalled();
  });

  it('submit: rejeita endereço que não é da carteira registrada', async () => {
    const { svc, stellar, builtTx } = make();
    await expect(
      svc.submit('u1', { ...dto, stellarAddress: 'GEVIL' }),
    ).rejects.toThrow(ForbiddenException);
    expect(builtTx.claim).not.toHaveBeenCalled();
    expect(stellar.attachAndSubmit).not.toHaveBeenCalled();
  });
});
