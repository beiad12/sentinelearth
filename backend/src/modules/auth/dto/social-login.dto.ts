import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';

/** Client sends the ID token obtained from Google Sign-In / Sign in with Apple; server verifies it via Firebase Admin. */
export class SocialLoginDto {
  @ApiProperty({ description: 'Firebase ID token obtained after Google or Apple sign-in on the client' })
  @IsString()
  idToken: string;
}
