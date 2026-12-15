import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  Inject,
  Injectable,
  Logger,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { IDENTITY_PROVIDER, IdentityProvider, SignInResult } from './identity-provider';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const HTTP_LOCKED = 423;

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(@Inject(IDENTITY_PROVIDER) private readonly identityProvider: IdentityProvider) {}

  async signIn(email: string, password: string): Promise<{ status: 'signed-in' }> {
    const normalised = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (!EMAIL_PATTERN.test(normalised)) {
      throw new BadRequestException({ code: 'invalid_email' });
    }
    let result: SignInResult;
    try {
      result = await this.identityProvider.authenticate(
        normalised,
        typeof password === 'string' ? password : '',
      );
    } catch (error) {
      this.logger.error(`Identity provider sign-in failed: ${error instanceof Error ? error.message : 'unknown'}`);
      throw new ServiceUnavailableException({ code: 'unavailable' });
    }
    switch (result) {
      case 'signed-in':
        return { status: 'signed-in' };
      case 'not-approved':
        throw new ForbiddenException({ code: 'not_approved' });
      case 'locked':
        throw new HttpException({ code: 'locked' }, HTTP_LOCKED);
      case 'password-expired':
        throw new ConflictException({ code: 'password_expired' });
      case 'verification-required':
        throw new ConflictException({ code: 'verification_required' });
      default:
        throw new UnauthorizedException({ code: 'invalid_credentials' });
    }
  }
}
