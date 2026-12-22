import { Request } from 'express';

/** Request depois do AuthGuard: `userId` vem do token da Privy. */
export interface AuthenticatedRequest extends Request {
  userId: string;
}
