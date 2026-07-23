import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { DisastersModule } from '../disasters/disasters.module';
import { AiController } from './ai.controller';
import { AiService } from './ai.service';

@Module({
  imports: [HttpModule, DisastersModule],
  controllers: [AiController],
  providers: [AiService],
})
export class AiModule {}
