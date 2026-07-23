import { Body, Controller, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AiService } from './ai.service';
import { AskAssistantDto } from './dto/ask-assistant.dto';

@ApiTags('ai')
@ApiBearerAuth()
@Controller('ai')
export class AiController {
  constructor(private readonly ai: AiService) {}

  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @Post('ask')
  ask(@Body() dto: AskAssistantDto) {
    return this.ai.ask(dto);
  }
}
