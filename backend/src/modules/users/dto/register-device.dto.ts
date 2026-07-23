import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';

/** Registers/refreshes the Firebase Cloud Messaging token for push notifications. */
export class RegisterDeviceDto {
  @ApiProperty()
  @IsString()
  fcmToken: string;
}
