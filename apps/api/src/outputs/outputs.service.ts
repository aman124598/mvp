import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { CreateOutputDto, UpdateOutputDto, OutputQueryDto } from './dto/outputs.dto';

@Injectable()
export class OutputsService {
  private readonly logger = new Logger(OutputsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    @InjectQueue('source-processing') private readonly queue: Queue,
  ) { }

  async findAll(query: OutputQueryDto) {
    const { promptId, promptVersionId, modelId, emotion, tags, page = 1, limit = 20 } = query;
    const skip = (page - 1) * limit;
    const where: any = {};

    if (promptVersionId) where.promptVersionId = promptVersionId;
    if (modelId) where.modelId = modelId;
    if (tags?.length) where.tags = { hasSome: tags };
    if (emotion) where.emotionAnalysis = { dominantEmotion: emotion };
    if (promptId) {
      where.promptVersion = { promptId };
    }

    const [data, total] = await Promise.all([
      this.prisma.output.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          emotionAnalysis: {
            select: { dominantEmotion: true, confidence: true, language: true },
          },
          images: { select: { id: true, url: true, caption: true } },
          promptVersion: {
            select: {
              versionNumber: true,
              modelId: true,
              prompt: { select: { id: true, title: true } },
            },
          },
        },
      }),
      this.prisma.output.count({ where }),
    ]);

    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async findOne(id: string) {
    const output = await this.prisma.output.findUnique({
      where: { id },
      include: {
        emotionAnalysis: true,
        images: true,
        promptVersion: {
          include: { prompt: { select: { id: true, title: true } } },
        },
      },
    });
    if (!output) throw new NotFoundException(`Output ${id} not found`);
    return output;
  }

  async create(dto: CreateOutputDto) {
    const version = await this.prisma.promptVersion.findUnique({
      where: { id: dto.promptVersionId },
    });
    if (!version) throw new NotFoundException(`PromptVersion ${dto.promptVersionId} not found`);

    const output = await this.prisma.output.create({
      data: {
        promptVersionId: dto.promptVersionId,
        content: dto.content,
        modelId: dto.modelId,
        tokenCount: dto.tokenCount,
        latencyMs: dto.latencyMs,
        score: dto.score,
        evaluation: dto.evaluation,
        tags: dto.tags ?? [],
      },
      include: { emotionAnalysis: true, images: true },
    });

    // Trigger async emotion analysis
    await this.queue.add('emotion-analysis', {
      targetId: output.id,
      targetType: 'OUTPUT',
      text: output.content,
    });

    this.logger.log(`Created output ${output.id}, queued emotion analysis`);
    return output;
  }

  async update(id: string, dto: UpdateOutputDto) {
    await this.findOne(id);
    return this.prisma.output.update({
      where: { id },
      data: dto,
      include: { emotionAnalysis: true },
    });
  }

  async attachImage(outputId: string, file: Express.Multer.File, caption?: string) {
    await this.findOne(outputId);
    const url = await this.storage.upload(file.buffer, file.originalname, file.mimetype);
    return this.prisma.outputImage.create({
      data: { outputId, url, caption },
    });
  }

  async triggerEmotionAnalysis(id: string) {
    const output = await this.findOne(id);
    await this.queue.add('emotion-analysis', {
      targetId: output.id,
      targetType: 'OUTPUT',
      text: output.content,
    });
    return { message: 'Emotion analysis queued' };
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.output.delete({ where: { id } });
    return { message: `Output ${id} deleted` };
  }

  async diff(id1: string, id2: string) {
    const [o1, o2] = await Promise.all([this.findOne(id1), this.findOne(id2)]);
    return { output1: o1, output2: o2 };
  }
}
