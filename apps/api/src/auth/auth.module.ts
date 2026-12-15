import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { IDENTITY_PROVIDER } from './identity-provider';
import { OktaIdentityProvider } from './okta-identity-provider';

@Module({
  controllers: [AuthController],
  providers: [AuthService, { provide: IDENTITY_PROVIDER, useFactory: () => new OktaIdentityProvider() }],
})
export class AuthModule {}
