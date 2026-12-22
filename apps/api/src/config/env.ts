import type { CorsOptions } from '@nestjs/common/interfaces/external/cors-options.interface';
import { z } from 'zod';
import type { AppEnv } from '@yield2pay/shared';

const schema = z.object({
  DATABASE_URL: z.string().min(1),
  PRIVY_APP_ID: z.string().min(1),
  PRIVY_APP_SECRET: z.string().min(1),
  PORT: z.coerce.number().int().positive().default(3000),
  // Ambiente lógico da aplicação. Governa o quanto o erro expõe: só fora de
  // 'production' a resposta de erro carrega technicalDetails (endpoint,
  // requestId), sem stack. Não derivamos de NODE_ENV porque o build de homologação também
  // roda como production.
  APP_ENV: z
    .enum(['production', 'staging', 'development', 'test'])
    .default('development'),
  // Cofre e rede. Opcionais para a API subir em CI e testes sem chave; as
  // rotas de depósito e saque falham com erro claro se faltar alguma.
  DEFINDEX_API_KEY: z.string().optional(),
  DEFINDEX_BASE_URL: z.string().url().optional(),
  VAULT_ADDRESS: z.string().optional(),
  USDC_ADDRESS: z.string().optional(),
  STELLAR_NETWORK: z.enum(['testnet', 'public']).default('testnet'),
  SOROBAN_RPC_URL: z.string().url().optional(),
  FEE_SPONSOR_SECRET_KEY: z.string().optional(),
});

export type Env = {
  databaseUrl: string;
  privyAppId: string;
  privyAppSecret: string;
  defindexApiKey: string;
  defindexBaseUrl: string;
  vaultAddress: string;
  usdcAddress: string;
  stellarNetwork: 'testnet' | 'public';
  sorobanRpcUrl: string;
  feeSponsorSecretKey: string;
  port: number;
  appEnv: AppEnv;
};

export function loadEnv(raw: Record<string, string | undefined>): Env {
  const parsed = schema.parse(raw);
  return {
    databaseUrl: parsed.DATABASE_URL,
    privyAppId: parsed.PRIVY_APP_ID,
    privyAppSecret: parsed.PRIVY_APP_SECRET,
    defindexApiKey: parsed.DEFINDEX_API_KEY ?? '',
    defindexBaseUrl: parsed.DEFINDEX_BASE_URL ?? 'https://api.defindex.io',
    vaultAddress: parsed.VAULT_ADDRESS ?? '',
    usdcAddress: parsed.USDC_ADDRESS ?? '',
    stellarNetwork: parsed.STELLAR_NETWORK,
    sorobanRpcUrl:
      parsed.SOROBAN_RPC_URL ?? 'https://soroban-testnet.stellar.org',
    feeSponsorSecretKey: parsed.FEE_SPONSOR_SECRET_KEY ?? '',
    port: parsed.PORT,
    appEnv: parsed.APP_ENV,
  };
}

/** Headers que o navegador pode mandar. */
export const CORS_ALLOWED_HEADERS = ['Authorization', 'Content-Type'];

/**
 * Origens do web em dev. Só valem quando faltam CORS_ORIGIN e APP_ENV: com
 * APP_ENV=development, por exemplo, a regra é outra (ver corsOptionsFor).
 */
export const CORS_DEV_ORIGINS = [
  'http://localhost:3000',
  'http://127.0.0.1:3000',
];

/**
 * CORS da API. O web roda em outra origem (localhost:3000 em dev, o domínio
 * da Vercel em produção). A origem liberada, na ordem em que é decidida:
 * - CORS_ORIGIN preenchido: só as origens dele, separadas por vírgula, em
 *   qualquer APP_ENV;
 * - APP_ENV=production: só https://yield2pay.com e https://www.yield2pay.com;
 * - APP_ENV ausente ou vazio: só CORS_DEV_ORIGINS;
 * - qualquer outro APP_ENV (development, staging, test): origin true, ou seja,
 *   qualquer origem, com credentials.
 * allowedHeaders é explícito para o preflight.
 */
export function corsOptionsFor(
  raw: Record<string, string | undefined>,
): CorsOptions {
  return {
    origin: corsOriginFor(raw),
    credentials: true,
    allowedHeaders: CORS_ALLOWED_HEADERS,
  };
}

function corsOriginFor(
  raw: Record<string, string | undefined>,
): CorsOptions['origin'] {
  if (raw.CORS_ORIGIN) {
    return raw.CORS_ORIGIN.split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }
  if (raw.APP_ENV === 'production') {
    return ['https://yield2pay.com', 'https://www.yield2pay.com'];
  }
  return raw.APP_ENV ? true : CORS_DEV_ORIGINS;
}
