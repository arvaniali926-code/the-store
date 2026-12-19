import { Body, Controller, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { IntelligenceService } from './intelligence.service';
@ApiTags('store intelligence (local advisory)')
@Controller('intelligence')
export class IntelligenceController {
  constructor(private readonly intelligence: IntelligenceService) {}
  @Post('discover') @ApiOperation({ summary: 'Deterministic product discovery over published catalog' })
  discover(@Body('request') request: unknown) { return this.intelligence.discover(request); }
  @Post('compare') compare(@Body('slugs') slugs: unknown) { return this.intelligence.compare(slugs); }
  @Post('support') support(@Body('question') question: unknown) { return this.intelligence.support(question); }
}
