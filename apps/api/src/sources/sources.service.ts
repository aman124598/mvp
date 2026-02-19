import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';
import * as crypto from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { CreateTextSourceDto, CreateUrlSourceDto, SourceQueryDto } from './dto/sources.dto';

@Injectable()
export class SourcesService {
  private readonly logger = new Logger(SourcesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    @InjectQueue('source-processing') private readonly sourceQueue: Queue,
  ) { }

  async findAll(query: SourceQueryDto) {
    const { type, status, tags, search, page = 1, limit = 20 } = query;
    const skip = (page - 1) * limit;
    const where: any = {};

    if (type) where.type = type;
    if (status) where.status = status;
    if (tags?.length) where.tags = { hasSome: tags };
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { cleanedText: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.source.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          type: true,
          status: true,
          tags: true,
          wordCount: true,
          pageCount: true,
          ocrConfidence: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
      this.prisma.source.count({ where }),
    ]);

    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async findOne(id: string) {
    const source = await this.prisma.source.findUnique({
      where: { id },
      include: {
        emotionAnalysis: true,
        processingJobs: { orderBy: { createdAt: 'desc' }, take: 5 },
      },
    });
    if (!source) throw new NotFoundException(`Source ${id} not found`);
    return source;
  }

  async uploadFile(file: Express.Multer.File, tags: string[] = []) {
    // Compute checksum to deduplicate
    const checksum = crypto
      .createHash('sha256')
      .update(file.buffer)
      .digest('hex');

    const existing = await this.prisma.source.findUnique({ where: { checksum } });
    if (existing) {
      this.logger.log(`Duplicate file detected, returning existing source ${existing.id}`);
      return existing;
    }

    const mimeType = file.mimetype;
    const type = mimeType.includes('pdf') ? 'PDF' : 'IMAGE';
    const fileUrl = await this.storage.upload(file.buffer, file.originalname, mimeType);

    const source = await this.prisma.source.create({
      data: {
        name: file.originalname,
        type,
        status: 'PENDING',
        checksum,
        fileUrl,
        tags,
        metadata: { size: file.size, mimeType },
      },
    });

    await this.enqueueProcessing(source.id, type);
    return source;
  }

  async createFromText(dto: CreateTextSourceDto) {
    const checksum = crypto.createHash('sha256').update(dto.content).digest('hex');
    const existing = await this.prisma.source.findUnique({ where: { checksum } });
    if (existing) return existing;

    const wordCount = dto.content.split(/\s+/).filter(Boolean).length;

    const source = await this.prisma.source.create({
      data: {
        name: dto.name,
        type: 'TEXT',
        status: 'COMPLETED',
        checksum,
        rawText: dto.content,
        cleanedText: dto.content,
        wordCount,
        tags: dto.tags ?? [],
      },
    });

    await this.sourceQueue.add('emotion-analysis', { sourceId: source.id });
    return source;
  }

  async createFromUrl(dto: CreateUrlSourceDto) {
    const checksum = crypto.createHash('sha256').update(dto.url).digest('hex');
    const existing = await this.prisma.source.findUnique({ where: { checksum } });
    if (existing) return existing;

    const source = await this.prisma.source.create({
      data: {
        name: dto.name,
        type: 'URL',
        status: 'PENDING',
        checksum,
        originUrl: dto.url,
        tags: dto.tags ?? [],
      },
    });

    await this.enqueueProcessing(source.id, 'URL');
    return source;
  }

  async reprocess(id: string) {
    const source = await this.findOne(id);
    if (!source.fileUrl && !source.originUrl) {
      throw new BadRequestException('Source has no reprocessable content');
    }

    await this.prisma.source.update({
      where: { id },
      data: { status: 'PENDING', rawText: null, cleanedText: null },
    });

    await this.enqueueProcessing(id, source.type);
    return { message: `Source ${id} queued for reprocessing` };
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.source.delete({ where: { id } });
    return { message: `Source ${id} deleted` };
  }

  private async enqueueProcessing(sourceId: string, type: string) {
    const job = await this.sourceQueue.add('process-source', { sourceId, type }, {
      priority: type === 'PDF' ? 1 : 2,
    });

    await this.prisma.processingJob.create({
      data: {
        type: 'PROCESS_SOURCE',
        status: 'PENDING',
        payload: { sourceId, type, bullJobId: job.id },
        sourceId,
      },
    });

    this.logger.log(`Queued processing job for source ${sourceId}`);
  }
}
