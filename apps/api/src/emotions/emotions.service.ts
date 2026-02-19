import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class EmotionsService {
  private readonly logger = new Logger(EmotionsService.name);

  constructor(private readonly prisma: PrismaService) { }

  async findAll(query: { emotion?: string; language?: string; page?: number; limit?: number }) {
    const { emotion, language, page = 1, limit = 20 } = query;
    const skip = (page - 1) * limit;
    const where: any = {};
    if (emotion) where.dominantEmotion = emotion;
    if (language) where.language = language;

    const [data, total] = await Promise.all([
      this.prisma.emotionAnalysis.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.emotionAnalysis.count({ where }),
    ]);

    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async findOne(id: string) {
    const analysis = await this.prisma.emotionAnalysis.findUnique({ where: { id } });
    if (!analysis) throw new NotFoundException(`EmotionAnalysis ${id} not found`);
    return analysis;
  }

  async getStats() {
    const grouped = await this.prisma.emotionAnalysis.groupBy({
      by: ['dominantEmotion'],
      _count: { id: true },
      _avg: { confidence: true },
    });

    const languageGrouped = await this.prisma.emotionAnalysis.groupBy({
      by: ['language'],
      _count: { id: true },
    });

    return {
      byEmotion: grouped.map((g) => ({
        emotion: g.dominantEmotion,
        count: g._count.id,
        avgConfidence: g._avg.confidence,
      })),
      byLanguage: languageGrouped.map((g) => ({
        language: g.language,
        count: g._count.id,
      })),
    };
  }

  async getVectorAggregation(targetType?: string) {
    const where: any = {};
    if (targetType) where.targetType = targetType;

    const result = await this.prisma.emotionAnalysis.aggregate({
      where,
      _avg: {
        joy: true,
        sadness: true,
        anger: true,
        fear: true,
        surprise: true,
        disgust: true,
        trust: true,
        anticipation: true,
      },
    });

    return result._avg;
  }
}
