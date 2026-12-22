import {
  CanActivate,
  ExecutionContext,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { PrivyService } from './privy.service';
import { UserService } from '../user/user.service';
import { AuthenticatedRequest } from './authenticated-request';

/** Exige o token da Privy e anexa `req.userId` (usuário criado no primeiro acesso). */
@Injectable()
export class AuthGuard implements CanActivate {
  private readonly logger = new Logger(AuthGuard.name);

  constructor(
    private readonly privy: PrivyService,
    private readonly users: UserService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const header: string | undefined = req.headers['authorization'];
    if (!header?.startsWith('Bearer '))
      throw new UnauthorizedException('missing bearer token');
    const token = header.slice('Bearer '.length);
    if (!token) throw new UnauthorizedException('missing bearer token');
    let privyUserId: string;
    try {
      ({ privyUserId } = await this.privy.verify(token));
    } catch (e) {
      this.logger.warn(`privy.verify failed: ${(e as Error)?.message ?? e}`);
      throw new UnauthorizedException('invalid token');
    }
    const user = await this.users.findOrCreate(privyUserId);
    req.userId = user.id;
    return true;
  }
}
