import { BadGatewayException, ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { ensureFirebaseApp } from '../../common/firebase/firebase-admin.util';
import { AuthProvider, User, UserRole } from '../users/entities/user.entity';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { SocialLoginDto } from './dto/social-login.dto';
import { JwtPayload } from './strategies/jwt.strategy';

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async register(dto: RegisterDto): Promise<{ user: User; tokens: TokenPair }> {
    const existing = await this.users.findOne({ where: { email: dto.email } });
    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }
    const passwordHash = await bcrypt.hash(dto.password, 12);
    const user = await this.users.save(
      this.users.create({
        email: dto.email,
        passwordHash,
        displayName: dto.displayName ?? dto.email.split('@')[0],
        authProvider: AuthProvider.EMAIL,
      }),
    );
    return { user, tokens: await this.issueTokens(user) };
  }

  async login(dto: LoginDto): Promise<{ user: User; tokens: TokenPair }> {
    const user = await this.users
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('user.email = :email', { email: dto.email })
      .getOne();

    if (!user?.passwordHash || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('Invalid email or password');
    }
    return { user, tokens: await this.issueTokens(user) };
  }

  /** Creates (or returns) an anonymous, tokenless account for privacy-preserving Emergency Mode usage. */
  async loginAnonymous(): Promise<{ user: User; tokens: TokenPair }> {
    const user = await this.users.save(
      this.users.create({ authProvider: AuthProvider.ANONYMOUS, role: UserRole.USER }),
    );
    return { user, tokens: await this.issueTokens(user) };
  }

  /**
   * Google/Apple sign-in: the client performs the native sign-in flow and obtains a
   * Firebase ID token, which we verify server-side via firebase-admin (never trusting a
   * client-asserted identity directly) and map to a local account keyed by the Firebase uid.
   */
  async loginSocial(dto: SocialLoginDto): Promise<{ user: User; tokens: TokenPair }> {
    const app = ensureFirebaseApp(this.config);
    if (!app) {
      throw new BadGatewayException(
        'Social login is not configured on this server (missing Firebase credentials)',
      );
    }

    let decoded;
    try {
      decoded = await app.auth().verifyIdToken(dto.idToken);
    } catch {
      throw new UnauthorizedException('Invalid or expired sign-in token');
    }

    const provider = decoded.firebase?.sign_in_provider?.includes('apple')
      ? AuthProvider.APPLE
      : AuthProvider.GOOGLE;

    let user = await this.users.findOne({ where: { providerSubject: decoded.uid } });
    if (!user) {
      user = await this.users.save(
        this.users.create({
          providerSubject: decoded.uid,
          email: decoded.email ?? null,
          displayName: (decoded.name as string | undefined) ?? decoded.email?.split('@')[0] ?? null,
          authProvider: provider,
        }),
      );
    }
    return { user, tokens: await this.issueTokens(user) };
  }

  async refresh(refreshToken: string): Promise<TokenPair> {
    let payload: JwtPayload;
    try {
      payload = await this.jwt.verifyAsync<JwtPayload>(refreshToken, {
        secret: this.config.get<string>('auth.refreshSecret'),
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
    const user = await this.users.findOne({ where: { id: payload.sub } });
    if (!user) {
      throw new UnauthorizedException('User no longer exists');
    }
    return this.issueTokens(user);
  }

  private async issueTokens(user: User): Promise<TokenPair> {
    const payload: JwtPayload = { sub: user.id, email: user.email, role: user.role };
    const [accessToken, refreshToken] = await Promise.all([
      this.jwt.signAsync(payload, {
        secret: this.config.get<string>('auth.accessSecret'),
        expiresIn: this.config.get<string>('auth.accessTtl'),
      }),
      this.jwt.signAsync(payload, {
        secret: this.config.get<string>('auth.refreshSecret'),
        expiresIn: this.config.get<string>('auth.refreshTtl'),
      }),
    ]);
    return { accessToken, refreshToken };
  }
}
