import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('sign-in')
  @HttpCode(200)
  signIn(@Body() body: { email: string; password: string }) {
    return this.auth.signIn(body?.email, body?.password);
  }
}
