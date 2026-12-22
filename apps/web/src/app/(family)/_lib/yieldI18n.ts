import type { YieldErrorCode, YieldTxKind } from '@/lib/yield/types';
import type { FamilyLang } from './familyI18n';

/** Textos das telas de dinheiro (painel, depósito, saque, destino). */
const PT = {
  network: 'Testnet',
  mockNotice: 'Dados de exemplo. Nada aqui é enviado para a rede.',
  devNotice: 'Ambiente de desenvolvimento',
  mockShort: 'Dados de exemplo',
  panel: {
    title: 'Seu cofre',
    vaultValue: 'Valor no cofre',
    principal: 'Principal',
    principalSub: 'O que você depositou. Só sai quando você saca.',
    yieldAvailable: 'Rendimento disponível',
    yieldAvailableSub: 'Só isso vai para o destino.',
    yieldSent: 'Rendimento já enviado',
    apy: 'Taxa ao ano',
    wallet: 'Na carteira',
    walletSub: 'USDC fora do cofre',
    sharePrice: 'Valor da cota',
    destination: 'Destino do rendimento',
    noDestination: 'Ainda não escolhido',
    chooseDestination: 'Escolher destino',
    changeDestination: 'Trocar',
    deposit: 'Depositar',
    withdraw: 'Sacar',
    harvest: 'Enviar rendimento',
    harvestNeedsDestination: 'Escolha um destino para enviar o rendimento.',
    harvestNothing: 'Ainda não há rendimento para enviar.',
    faucet: 'Pegar 1.000 USDC de teste',
    history: 'Histórico',
    historyEmpty: 'Nenhuma movimentação ainda.',
    walletAddress: 'Sua carteira',
    loading: 'Carregando seu cofre',
    loadError: 'Não deu para carregar o cofre agora.',
    retry: 'Tentar de novo',
    sentTo: 'para',
  },
  table: { what: 'Movimentação', when: 'Quando', hash: 'Transação', amount: 'Valor' },
  kinds: {
    faucet: 'USDC de teste',
    deposit: 'Depósito',
    withdraw: 'Saque',
    harvest: 'Rendimento enviado',
    destination: 'Destino escolhido',
  } satisfies Record<YieldTxKind, string>,
  deposit: {
    title: 'Depositar USDC',
    sub: 'O valor sai da sua carteira e vai para o cofre. Ele vira o seu principal.',
    amountLabel: 'Valor em USDC',
    all: 'Usar tudo',
    available: 'Na carteira',
    confirm: 'Depositar',
    back: 'Voltar sem depositar',
  },
  withdraw: {
    title: 'Sacar do principal',
    sub: 'O valor volta para a sua carteira. Dá para sacar até o que você depositou.',
    amountLabel: 'Valor em USDC',
    all: 'Sacar tudo',
    available: 'Principal',
    confirm: 'Sacar',
    back: 'Voltar sem sacar',
  },
  destination: {
    title: 'Destino do rendimento',
    sub: 'Endereço Stellar que recebe o rendimento. O principal nunca vai para lá.',
    label: 'Endereço Stellar (G…)',
    current: 'Destino atual',
    confirm: 'Salvar destino',
    back: 'Voltar',
  },
  dock: { painel: 'Painel', deposito: 'Depositar', destino: 'Destino', config: 'Ajustes' },
  settings: {
    title: 'Configurações',
    back: 'Voltar ao painel',
    language: 'Idioma',
    logout: 'Sair',
    resetMock: 'Recomeçar dados de exemplo',
    appearance: 'Aparência',
    account: 'Conta',
  },
  errors: {
    invalid_amount: 'Digite um valor maior que zero.',
    insufficient_wallet: 'Esse valor é maior que o USDC na sua carteira.',
    above_principal: 'Esse valor é maior que o seu principal.',
    invalid_address: 'Esse não é um endereço Stellar válido.',
    no_destination: 'Escolha um destino primeiro.',
    no_yield: 'Ainda não há rendimento para enviar.',
    not_available: 'Isso ainda não está ligado na rede.',
    generic: 'Algo deu errado. Tente de novo.',
  } satisfies Record<YieldErrorCode | 'generic', string>,
  done: {
    faucet: 'USDC de teste na carteira.',
    deposit: 'Depósito feito.',
    withdraw: 'Saque feito.',
    harvest: 'Rendimento enviado ao destino.',
    destination: 'Destino salvo.',
  } satisfies Record<YieldTxKind, string>,
};

export type YieldDict = typeof PT;

const EN: YieldDict = {
  network: 'Testnet',
  mockNotice: 'Sample data. Nothing here is sent to the network.',
  devNotice: 'Development environment',
  mockShort: 'Sample data',
  panel: {
    title: 'Your vault',
    vaultValue: 'Vault value',
    principal: 'Principal',
    principalSub: 'What you deposited. It only leaves when you withdraw.',
    yieldAvailable: 'Available yield',
    yieldAvailableSub: 'Only this goes to the destination.',
    yieldSent: 'Yield already sent',
    apy: 'Yearly rate',
    wallet: 'In wallet',
    walletSub: 'USDC outside the vault',
    sharePrice: 'Share value',
    destination: 'Yield destination',
    noDestination: 'Not chosen yet',
    chooseDestination: 'Choose destination',
    changeDestination: 'Change',
    deposit: 'Deposit',
    withdraw: 'Withdraw',
    harvest: 'Send yield',
    harvestNeedsDestination: 'Choose a destination to send the yield.',
    harvestNothing: 'There is no yield to send yet.',
    faucet: 'Get 1,000 test USDC',
    history: 'History',
    historyEmpty: 'No activity yet.',
    walletAddress: 'Your wallet',
    loading: 'Loading your vault',
    loadError: "Couldn't load the vault right now.",
    retry: 'Try again',
    sentTo: 'to',
  },
  table: { what: 'Activity', when: 'When', hash: 'Transaction', amount: 'Amount' },
  kinds: {
    faucet: 'Test USDC',
    deposit: 'Deposit',
    withdraw: 'Withdrawal',
    harvest: 'Yield sent',
    destination: 'Destination set',
  },
  deposit: {
    title: 'Deposit USDC',
    sub: 'The amount leaves your wallet and goes into the vault. It becomes your principal.',
    amountLabel: 'Amount in USDC',
    all: 'Use all',
    available: 'In wallet',
    confirm: 'Deposit',
    back: 'Back without depositing',
  },
  withdraw: {
    title: 'Withdraw principal',
    sub: 'The amount goes back to your wallet. You can withdraw up to what you deposited.',
    amountLabel: 'Amount in USDC',
    all: 'Withdraw all',
    available: 'Principal',
    confirm: 'Withdraw',
    back: 'Back without withdrawing',
  },
  destination: {
    title: 'Yield destination',
    sub: 'Stellar address that receives the yield. The principal never goes there.',
    label: 'Stellar address (G…)',
    current: 'Current destination',
    confirm: 'Save destination',
    back: 'Back',
  },
  dock: { painel: 'Vault', deposito: 'Deposit', destino: 'Destination', config: 'Settings' },
  settings: {
    title: 'Settings',
    back: 'Back to dashboard',
    language: 'Language',
    logout: 'Log out',
    resetMock: 'Reset sample data',
    appearance: 'Appearance',
    account: 'Account',
  },
  errors: {
    invalid_amount: 'Enter an amount above zero.',
    insufficient_wallet: 'That is more than the USDC in your wallet.',
    above_principal: 'That is more than your principal.',
    invalid_address: 'That is not a valid Stellar address.',
    no_destination: 'Choose a destination first.',
    no_yield: 'There is no yield to send yet.',
    not_available: 'This is not connected to the network yet.',
    generic: 'Something went wrong. Try again.',
  },
  done: {
    faucet: 'Test USDC in your wallet.',
    deposit: 'Deposit done.',
    withdraw: 'Withdrawal done.',
    harvest: 'Yield sent to the destination.',
    destination: 'Destination saved.',
  },
};

export const YIELD_TEXT: Record<FamilyLang, YieldDict> = { pt: PT, en: EN };

export function fmtUSDC(value: number, lang: FamilyLang): string {
  const n = new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
  return `${n} USDC`;
}

/** "1.234,56", "1234.56" ou "1234,5" → 1234.56. NaN quando não é número. */
export function parseUSDC(input: string): number {
  const clean = input.trim().replace(/\s/g, '');
  if (!clean) return NaN;
  const lastSep = Math.max(clean.lastIndexOf(','), clean.lastIndexOf('.'));
  let normalized = clean;
  if (lastSep >= 0 && clean.length - lastSep - 1 <= 2) {
    normalized = clean.slice(0, lastSep).replace(/[.,]/g, '') + '.' + clean.slice(lastSep + 1);
  } else {
    normalized = clean.replace(/[.,]/g, '');
  }
  return /^\d+(\.\d{1,2})?$/.test(normalized) ? Number(normalized) : NaN;
}

export function yieldErrorText(t: YieldDict, error: unknown): string {
  const code = (error as { code?: string } | null)?.code;
  if (code && code in t.errors) return t.errors[code as keyof YieldDict['errors']];
  return t.errors.generic;
}
