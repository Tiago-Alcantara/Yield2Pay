/**
 * Módulo: withdraw.service
 * Criado em: 2026-06-24
 * Última atualização: 2026-12-22
 * Intuito: O saque fica limitado à posição no cofre, só envia a transação que o servidor montou e grava o valor que a rede registrou.
 * Sequência: build: monta o saque dentro da posição e registra o hash; build: recusa saque acima da posição; submit: grava o valor da rede e ignora o amount adulterado; submit: recusa XDR que o servidor não montou; submit: rejeita endereço que não é da carteira registrada.
 */
import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { WithdrawService } from './withdraw.service';

const config = { usdcAddress: 'CUSDC', vaultAddress: 'CVAULT' } as any;

function make(over: Partial<Record<string, any>> = {}) {
  const deps = {
    vault: {
      buildWithdraw: vi.fn().mockResolvedValue({ xdr: 'WXDR' }),
      getPositionValue: vi.fn().mockResolvedValue(300000n),
    },
    stellar: {
      attachAndSubmit: vi.fn().mockResolvedValue({
        txHash: 'TXW',
        transfers: [
          { token: 'CUSDC', from: 'CSTRAT', to: 'CVAULT', amount: 250000n },
          { token: 'CUSDC', from: 'CVAULT', to: 'GADDR', amount: 249990n },
        ],
      }),
    },
    wallet: { getAddress: vi.fn().mockResolvedValue('GADDR') },
    ledger: { recordWithdraw: vi.fn().mockResolvedValue(undefined) },
    builtTx: {
      remember: vi.fn().mockResolvedValue('0xdef'),
      claim: vi.fn().mockResolvedValue('def'),
      release: vi.fn().mockResolvedValue(undefined),
    },
    ...over,
  };
  const svc = new WithdrawService(
    deps.vault as any,
    deps.stellar as any,
    deps.wallet as any,
    deps.ledger as any,
    deps.builtTx as any,
    config,
  );
  return { svc, ...deps };
}

const dto = {
  xdr: 'X',
  signatureHex: '0xs',
  stellarAddress: 'GADDR',
  amount: '1',
};

describe('withdraw.service', () => {
  it('build: monta o saque dentro da posição e registra o hash', async () => {
    const { svc, vault, builtTx } = make();
    const r = await svc.build('u1', 250000n);
    expect(vault.buildWithdraw).toHaveBeenCalledWith('GADDR', 250000n);
    expect(builtTx.remember).toHaveBeenCalledWith('u1', 'withdraw', 'WXDR');
    expect(r).toEqual({ xdr: 'WXDR', hash: '0xdef' });
  });

  it('build: recusa saque acima da posição', async () => {
    const { svc, vault } = make();
    await expect(svc.build('u1', 300001n)).rejects.toThrow(BadRequestException);
    expect(vault.buildWithdraw).not.toHaveBeenCalled();
  });

  it('submit: grava o valor da rede e ignora o amount adulterado', async () => {
    const { svc, ledger } = make();
    const r = await svc.submit('u1', dto);
    expect(ledger.recordWithdraw).toHaveBeenCalledWith('u1', 249990n, 'TXW');
    expect(r).toEqual({ txHash: 'TXW' });
  });

  it('submit: recusa XDR que o servidor não montou', async () => {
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
    expect(ledger.recordWithdraw).not.toHaveBeenCalled();
  });

  it('submit: rejeita endereço que não é da carteira registrada', async () => {
    const { svc, stellar } = make();
    await expect(
      svc.submit('u1', { ...dto, stellarAddress: 'GEVIL' }),
    ).rejects.toThrow(ForbiddenException);
    expect(stellar.attachAndSubmit).not.toHaveBeenCalled();
  });
});
