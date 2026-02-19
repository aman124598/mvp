import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreatePromptDto,
  UpdatePromptDto,
  CreatePromptVersionDto,
  PromptQueryDto,
} from './dto/prompts.dto';

@Injectable()
export class PromptsService {
  private readonly logger = new Logger(PromptsService.name);

  constructor(private readonly prisma: PrismaService) { }

  async findAll(query: PromptQueryDto) {
    const { search, tags, page = 1, limit = 20 } = query;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }
    if (tags && tags.length > 0) {
      where.tags = { hasSome: tags };
    }

    const [data, total] = await Promise.all([
      this.prisma.prompt.findMany({
        where,
        skip,
        take: limit,
        orderBy: { updatedAt: 'desc' },
        include: {
          versions: {
            orderBy: { versionNumber: 'desc' },
            take: 1,
            select: { id: true, versionNumber: true, modelId: true, createdAt: true },
          },
          _count: { select: { versions: true } },
        },
      }),
      this.prisma.prompt.count({ where }),
    ]);

    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async findOne(id: string) {
    const prompt = await this.prisma.prompt.findUnique({
      where: { id },
      include: {
        versions: {
          orderBy: { versionNumber: 'desc' },
          include: {
            outputs: {
              take: 5,
              orderBy: { createdAt: 'desc' },
              select: { id: true, modelId: true, score: true, createdAt: true },
            },
            sources: {
              include: {
                source: { select: { id: true, name: true, type: true } },
              },
            },
          },
        },
      },
    });

    if (!prompt) throw new NotFoundException(`Prompt ${id} not found`);
    return prompt;
  }

  async create(dto: CreatePromptDto) {
    const prompt = await this.prisma.prompt.create({
      data: {
        title: dto.title,
        description: dto.description,
        tags: dto.tags ?? [],
      },
    });
    this.logger.log(`Created prompt ${prompt.id}`);
    return prompt;
  }

  async update(id: string, dto: UpdatePromptDto) {
    await this.findOne(id);
    return this.prisma.prompt.update({
      where: { id },
      data: dto,
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.prompt.delete({ where: { id } });
    return { message: `Prompt ${id} deleted` };
  }

  // ─── Versions ─────────────────────────────────────────────────────────────

  async createVersion(promptId: string, dto: CreatePromptVersionDto) {
    await this.findOne(promptId);

    const lastVersion = await this.prisma.promptVersion.findFirst({
      where: { promptId },
      orderBy: { versionNumber: 'desc' },
      select: { versionNumber: true },
    });

    const versionNumber = (lastVersion?.versionNumber ?? 0) + 1;

    const version = await this.prisma.promptVersion.create({
      data: {
        promptId,
        versionNumber,
        content: dto.content,
        systemMessage: dto.systemMessage,
        modelId: dto.modelId,
        temperature: dto.temperature,
        maxTokens: dto.maxTokens,
        parameters: (dto.parameters ?? {}) as Prisma.InputJsonValue,
      },
    });

    this.logger.log(`Created version ${versionNumber} for prompt ${promptId}`);
    return version;
  }

  async getVersion(promptId: string, versionId: string) {
    const version = await this.prisma.promptVersion.findFirst({
      where: { id: versionId, promptId },
      include: {
        outputs: {
          orderBy: { createdAt: 'desc' },
          include: { emotionAnalysis: true, images: true },
        },
        sources: {
          include: { source: true },
        },
      },
    });
    if (!version) throw new NotFoundException(`Version ${versionId} not found`);
    return version;
  }

  async linkSource(promptId: string, versionId: string, sourceId: string) {
    await this.getVersion(promptId, versionId);
    const source = await this.prisma.source.findUnique({ where: { id: sourceId } });
    if (!source) throw new NotFoundException(`Source ${sourceId} not found`);

    return this.prisma.versionSource.upsert({
      where: { promptVersionId_sourceId: { promptVersionId: versionId, sourceId } },
      update: {},
      create: { promptVersionId: versionId, sourceId },
    });
  }

  async compareVersions(promptId: string, v1Id: string, v2Id: string) {
    const [v1, v2] = await Promise.all([
      this.getVersion(promptId, v1Id),
      this.getVersion(promptId, v2Id),
    ]);
    return { v1, v2 };
  }
}
