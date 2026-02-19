import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { EmotionsService } from './emotions.service';

@ApiTags('emotions')
@Controller('emotions')
export class EmotionsController {
  constructor(private readonly emotionsService: EmotionsService) { }

  @Get()
  @ApiOperation({ summary: 'List emotion analyses with optional filters' })
  findAll(
    @Query('emotion') emotion?: string,
    @Query('language') language?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.emotionsService.findAll({ emotion, language, page, limit });
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get emotion distribution statistics' })
  getStats() {
    return this.emotionsService.getStats();
  }

  @Get('aggregate')
  @ApiOperation({ summary: 'Get average emotion vectors aggregated' })
  getVectorAggregation(@Query('targetType') targetType?: string) {
    return this.emotionsService.getVectorAggregation(targetType);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a specific emotion analysis' })
  findOne(@Param('id') id: string) {
    return this.emotionsService.findOne(id);
  }
}
