import { Module } from '@nestjs/common';
import { PrivyService } from './privy.service';
import { AuthGuard } from './auth.guard';
import { UserModule } from '../user/user.module';

@Module({
  imports: [UserModule],
  providers: [PrivyService, AuthGuard],
  exports: [PrivyService, AuthGuard, UserModule],
})
export class AuthModule {}
