import { HttpService } from '@nestjs/axios';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { DisastersService } from '../disasters/disasters.service';
import { AskAssistantDto } from './dto/ask-assistant.dto';
import { SAFETY_GUIDES } from './safety-guide.data';

const SYSTEM_PROMPT = `You are the SentinelEarth safety assistant, embedded in a natural disaster early-warning app.

Rules you must always follow:
- You only report and explain VERIFIED, REAL-TIME data already provided to you below (from USGS, EMSC, NOAA/NWS, GDACS, and NASA FIRMS). You never predict whether or when a future disaster (especially an earthquake) will happen - if asked to predict one, clearly explain that no organization can currently predict earthquakes and that you only report confirmed official data.
- Keep answers short, calm, and actionable - this may be read during a stressful situation.
- Ground every safety instruction in the ACTIVE DISASTERS and SAFETY GUIDANCE context given to you; do not invent facts not present in it.
- If nothing relevant is active near the user, say so plainly and give general preparedness advice instead.`;

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);

  constructor(
    private readonly http: HttpService,
    private readonly config: ConfigService,
    private readonly disasters: DisastersService,
  ) {}

  async ask(dto: AskAssistantDto): Promise<{ answer: string; groundedDisasterIds: string[] }> {
    const nearby =
      dto.lat !== undefined && dto.lng !== undefined
        ? await this.disasters.findActive({ lat: dto.lat, lng: dto.lng, radiusKm: 300 })
        : [];

    const apiKey = this.config.get<string>('ai.anthropicApiKey');
    if (!apiKey) {
      return { answer: this.fallbackAnswer(dto, nearby), groundedDisasterIds: nearby.map((d) => d.id) };
    }

    const context = this.buildContext(nearby);
    try {
      const { data } = await firstValueFrom(
        this.http.post(
          'https://api.anthropic.com/v1/messages',
          {
            model: this.config.get<string>('ai.model'),
            max_tokens: 500,
            system: SYSTEM_PROMPT,
            messages: [{ role: 'user', content: `${context}\n\nUser question: ${dto.question}` }],
          },
          {
            timeout: 15_000,
            headers: {
              'x-api-key': apiKey,
              'anthropic-version': '2023-06-01',
              'content-type': 'application/json',
            },
          },
        ),
      );
      const answer = data.content?.[0]?.text ?? this.fallbackAnswer(dto, nearby);
      return { answer, groundedDisasterIds: nearby.map((d) => d.id) };
    } catch (err) {
      this.logger.warn(`AI assistant call failed, using fallback: ${(err as Error).message}`);
      return { answer: this.fallbackAnswer(dto, nearby), groundedDisasterIds: nearby.map((d) => d.id) };
    }
  }

  private buildContext(nearby: Awaited<ReturnType<DisastersService['findActive']>>): string {
    if (nearby.length === 0) {
      return 'ACTIVE DISASTERS NEAR USER: none currently reported by official sources within 300km.';
    }
    const lines = nearby
      .slice(0, 5)
      .map((d) => `- [${d.riskLevel.toUpperCase()}] ${d.type}: "${d.title}" (source: ${d.source})`);
    return `ACTIVE DISASTERS NEAR USER:\n${lines.join('\n')}`;
  }

  /** Deterministic, template-based answer used when no ANTHROPIC_API_KEY is configured. */
  private fallbackAnswer(
    dto: AskAssistantDto,
    nearby: Awaited<ReturnType<DisastersService['findActive']>>,
  ): string {
    if (nearby.length > 0) {
      const top = nearby[0];
      const guide = SAFETY_GUIDES[top.type];
      return [
        `There is an active ${top.type.replace(/_/g, ' ')} alert near you: "${top.title}" (risk level: ${top.riskLevel}).`,
        guide.whatIsHappening,
        `Immediate steps: ${guide.immediateActions.slice(0, 3).join(' ')}`,
        'Open the Safety Guide tab for full details, or configure ANTHROPIC_API_KEY for a conversational assistant.',
      ].join(' ');
    }
    return `No active disasters are currently reported near your location by official sources. For general guidance on "${dto.question}", check the Safety Guide tab. (Configure ANTHROPIC_API_KEY on the backend for a fully conversational assistant.)`;
  }
}
