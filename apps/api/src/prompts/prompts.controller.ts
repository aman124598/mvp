import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { PromptsService } from './prompts.service';
import {
  CreatePromptDto,
  UpdatePromptDto,
  CreatePromptVersionDto,
  PromptQueryDto,
} from './dto/prompts.dto';

@ApiTags('prompts')
@Controller('prompts')
export class PromptsController {
  constructor(private readonly promptsService: PromptsService) { }

  @Get()
  @ApiOperation({ summary: 'List all prompts' })
  findAll(@Query() query: PromptQueryDto) {
    return this.promptsService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a prompt with all versions' })
  findOne(@Param('id') id: string) {
    return this.promptsService.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new prompt' })
  create(@Body() dto: CreatePromptDto) {
    return this.promptsService.create(dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update prompt metadata' })
  update(@Param('id') id: string, @Body() dto: UpdatePromptDto) {
    return this.promptsService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a prompt' })
  remove(@Param('id') id: string) {
    return this.promptsService.remove(id);
  }

  // ─── Versions ─────────────────────────────────────────────────────────────

  @Post(':promptId/versions')
  @ApiOperation({ summary: 'Create a new version of a prompt' })
  createVersion(
    @Param('promptId') promptId: string,
    @Body() dto: CreatePromptVersionDto,
  ) {
    return this.promptsService.createVersion(promptId, dto);
  }

  @Get(':promptId/versions/:versionId')
  @ApiOperation({ summary: 'Get a specific version' })
  getVersion(
    @Param('promptId') promptId: string,
    @Param('versionId') versionId: string,
  ) {
    return this.promptsService.getVersion(promptId, versionId);
  }

  @Post(':promptId/versions/:versionId/sources/:sourceId')
  @ApiOperation({ summary: 'Link a source to a prompt version' })
  linkSource(
    @Param('promptId') promptId: string,
    @Param('versionId') versionId: string,
    @Param('sourceId') sourceId: string,
  ) {
    return this.promptsService.linkSource(promptId, versionId, sourceId);
  }

  @Get(':promptId/compare')
  @ApiOperation({ summary: 'Compare two versions side-by-side' })
  compareVersions(
    @Param('promptId') promptId: string,
    @Query('v1') v1: string,
    @Query('v2') v2: string,
  ) {
    return this.promptsService.compareVersions(promptId, v1, v2);
  }
}
