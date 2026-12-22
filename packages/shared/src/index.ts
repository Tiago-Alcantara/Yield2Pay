export interface RegisterWalletDto { stellarAddress: string; }
export interface BuildTxResponse { xdr: string; hash: string; }
/** `amount` é só informativo: o servidor grava o valor que a rede registrou. */
export interface SubmitTxDto { xdr: string; signatureHex: string; stellarAddress: string; amount?: string; }
export interface SubmitTxResponse { txHash: string; }
export interface SpendableView { vaultValue: string; principal: string; spendable: string; apyPercent: string; }

// ── Erros (contrato entre a API e as telas de erro) ───────────────────────────

/** Ambiente lógico da aplicação. Governa quanto detalhe o erro expõe. */
export type AppEnv = 'production' | 'staging' | 'development' | 'test';

/**
 * Conjunto fechado de status que as telas de erro sabem apresentar. O filter da
 * API normaliza qualquer outro status para um destes antes de responder.
 */
export type ErrorStatusCode = 400 | 401 | 403 | 404 | 409 | 408 | 500 | 502 | 503;

/**
 * Bloco de depuração — presente apenas fora de produção.
 * A API não envia `stack`; esse campo só existe em erros nascidos no browser.
 */
export interface ErrorTechnicalDetails {
  method: string;
  endpoint: string;
  requestId: string;
  message: string;
  stack?: string;
}

/** Corpo de toda resposta de erro da API. */
export interface ApiErrorPayload {
  statusCode: ErrorStatusCode;
  errorId: string;
  timestamp: string;
  /**
   * Mensagem segura para o usuário. As telas usam a cópia própria de
   * STATUS_COPY; este campo serve ao tratamento inline que já existe.
   */
  message: string;
  technicalDetails?: ErrorTechnicalDetails;
}
