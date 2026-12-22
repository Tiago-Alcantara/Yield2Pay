import { Inject, Injectable } from '@nestjs/common';
import { PrivyClient } from '@privy-io/server-auth';
import { APP_CONFIG } from '../config/config.module';
import type { Env } from '../config/env';
import {
  createPrivyTokenCache,
  fetchPrivyVerificationKey,
  type PrivyTokenCache,
} from './privy-token-cache';

/** Confere o token de acesso da Privy. */
@Injectable()
export class PrivyService {
  private readonly tokens: PrivyTokenCache;
  constructor(@Inject(APP_CONFIG) config: Env) {
    const client = new PrivyClient(config.privyAppId, config.privyAppSecret);
    this.tokens = createPrivyTokenCache(client, {
      fetchVerificationKey: () =>
        fetchPrivyVerificationKey(config.privyAppId, config.privyAppSecret),
    });
  }

  async verify(token: string): Promise<{ privyUserId: string }> {
    const claims = await this.tokens.verify(token);
    return { privyUserId: claims.privyUserId };
  }
}
