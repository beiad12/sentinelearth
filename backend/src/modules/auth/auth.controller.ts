import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Public } from '../../common/decorators/public.decorator';
import { AuthService, TokenPair } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { SocialLoginDto } from './dto/social-login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('register')
  async register(@Body() dto: RegisterDto) {
    return this.toResponse(await this.auth.register(dto));
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  @Post('login')
  async login(@Body() dto: LoginDto) {
    return this.toResponse(await this.auth.login(dto));
  }

  @Public()
  @HttpCode(HttpStatus.OK)
  @Post('anonymous')
  async anonymous() {
    return this.toResponse(await this.auth.loginAnonymous());
  }

  @Public()
  @HttpCode(HttpStatus.OK)
  @Post('social')
  async social(@Body() dto: SocialLoginDto) {
    return this.toResponse(await this.auth.loginSocial(dto));
  }

  @Public()
  @HttpCode(HttpStatus.OK)
  @Post('refresh')
  async refresh(@Body() dto: RefreshTokenDto) {
    return this.auth.refresh(dto.refreshToken);
  }

  private toResponse({
    user,
    tokens,
  }: {
    user: { id: string; email: string | null; displayName: string | null; role: string };
    tokens: TokenPair;
  }) {
    return {
      user: { id: user.id, email: user.email, displayName: user.displayName, role: user.role },
      ...tokens,
    };
  }
}
