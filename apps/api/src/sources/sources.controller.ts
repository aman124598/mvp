import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
  UploadedFile,
  UseInterceptors,
  HttpCode,
  HttpStatus,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiConsumes, ApiBody } from '@nestjs/swagger';
import { memoryStorage } from 'multer';
import { SourcesService } from './sources.service';
import { CreateTextSourceDto, CreateUrlSourceDto, SourceQueryDto } from './dto/sources.dto';

@ApiTags('sources')
@Controller('sources')
export class SourcesController {
  constructor(private readonly sourcesService: SourcesService) { }

  @Get()
  @ApiOperation({ summary: 'List all sources' })
  findAll(@Query() query: SourceQueryDto) {
    return this.sourcesService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a source by ID' })
  findOne(@Param('id') id: string) {
    return this.sourcesService.findOne(id);
  }

  @Post('upload')
  @ApiOperation({ summary: 'Upload a PDF or image file' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
        tags: { type: 'string', description: 'Comma-separated tags' },
      },
    },
  })
  @UseInterceptors(FileInterceptor('file', { storage: memoryStorage() }))
  async uploadFile(
    @UploadedFile() file: Express.Multer.File,
    @Body('tags') tagsStr?: string,
  ) {
    if (!file) throw new BadRequestException('No file provided');
    const tags = tagsStr ? tagsStr.split(',').map((t) => t.trim()) : [];
    return this.sourcesService.uploadFile(file, tags);
  }

  @Post('text')
  @ApiOperation({ summary: 'Create a source from plain text' })
  createFromText(@Body() dto: CreateTextSourceDto) {
    return this.sourcesService.createFromText(dto);
  }

  @Post('url')
  @ApiOperation({ summary: 'Create a source from a URL' })
  createFromUrl(@Body() dto: CreateUrlSourceDto) {
    return this.sourcesService.createFromUrl(dto);
  }

  @Post(':id/reprocess')
  @ApiOperation({ summary: 'Re-queue a source for processing' })
  reprocess(@Param('id') id: string) {
    return this.sourcesService.reprocess(id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a source' })
  remove(@Param('id') id: string) {
    return this.sourcesService.remove(id);
  }
}
