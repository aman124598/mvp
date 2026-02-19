import {
  Controller,
  Get,
  Post,
  Patch,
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
import { ApiTags, ApiOperation, ApiConsumes } from '@nestjs/swagger';
import { memoryStorage } from 'multer';
import { OutputsService } from './outputs.service';
import { CreateOutputDto, UpdateOutputDto, OutputQueryDto } from './dto/outputs.dto';

@ApiTags('outputs')
@Controller('outputs')
export class OutputsController {
  constructor(private readonly outputsService: OutputsService) { }

  @Get()
  @ApiOperation({ summary: 'List all outputs' })
  findAll(@Query() query: OutputQueryDto) {
    return this.outputsService.findAll(query);
  }

  @Get('diff')
  @ApiOperation({ summary: 'Diff two outputs' })
  diff(@Query('id1') id1: string, @Query('id2') id2: string) {
    return this.outputsService.diff(id1, id2);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get an output by ID' })
  findOne(@Param('id') id: string) {
    return this.outputsService.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Store a new output' })
  create(@Body() dto: CreateOutputDto) {
    return this.outputsService.create(dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update output score/evaluation/tags' })
  update(@Param('id') id: string, @Body() dto: UpdateOutputDto) {
    return this.outputsService.update(id, dto);
  }

  @Post(':id/images')
  @ApiOperation({ summary: 'Attach an image to an output' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file', { storage: memoryStorage() }))
  attachImage(
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
    @Body('caption') caption?: string,
  ) {
    if (!file) throw new BadRequestException('No file provided');
    return this.outputsService.attachImage(id, file, caption);
  }

  @Post(':id/analyze-emotions')
  @ApiOperation({ summary: 'Trigger emotion analysis for an output' })
  triggerEmotionAnalysis(@Param('id') id: string) {
    return this.outputsService.triggerEmotionAnalysis(id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an output' })
  remove(@Param('id') id: string) {
    return this.outputsService.remove(id);
  }
}
