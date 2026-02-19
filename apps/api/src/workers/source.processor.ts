import { Processor, Process, OnQueueFailed, OnQueueCompleted } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import { Job } from 'bull';
import axios from 'axios';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';

@Processor('source-processing')
export class SourceProcessor {
  private readonly logger = new Logger(SourceProcessor.name);
  private readonly workerUrl: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {
    this.workerUrl = this.config.get('WORKER_URL', 'http://localhost:8000');
  }

  // ─── Process Source (PDF / Image / URL) ─────────────────────────────────────

  @Process('process-source')
  async handleProcessSource(job: Job<{ sourceId: string; type: string }>) {
    const { sourceId, type } = job.data;
    this.logger.log(`Processing source ${sourceId} (${type})`);

    await this.prisma.source.update({
      where: { id: sourceId },
      data: { status: 'PROCESSING' },
    });

    try {
      const source = await this.prisma.source.findUnique({ where: { id: sourceId } });

      const response = await axios.post(
        `${this.workerUrl}/api/process-source`,
        {
          source_id: sourceId,
          type,
          file_url: source?.fileUrl,
          origin_url: source?.originUrl,
        },
        { timeout: 120_000 },
      );

      const { raw_text, cleaned_text, page_count, word_count, ocr_confidence } =
        response.data;

      await this.prisma.source.update({
        where: { id: sourceId },
        data: {
          status: 'COMPLETED',
          rawText: raw_text,
          cleanedText: cleaned_text,
          pageCount: page_count,
          wordCount: word_count,
          ocrConfidence: ocr_confidence,
        },
      });

      // Trigger emotion analysis after successful processing
      if (cleaned_text) {
        await (job.queue as any).add('emotion-analysis', {
          targetId: sourceId,
          targetType: 'SOURCE',
          text: cleaned_text,
        });
      }

      this.logger.log(`Source ${sourceId} processed successfully`);
    } catch (error: any) {
      this.logger.error(`Failed to process source ${sourceId}: ${error.message}`);
      await this.prisma.source.update({
        where: { id: sourceId },
        data: { status: 'FAILED', metadata: { error: error.message } },
      });
      throw error;
    }
  }

  // ─── Emotion Analysis ─────────────────────────────────────────────────────

  @Process('emotion-analysis')
  async handleEmotionAnalysis(
    job: Job<{ targetId: string; targetType: string; text: string }>,
  ) {
    const { targetId, targetType, text } = job.data;
    this.logger.log(`Running emotion analysis for ${targetType}:${targetId}`);

    try {
      const response = await axios.post(
        `${this.workerUrl}/api/analyze-emotions`,
        { text, target_id: targetId, target_type: targetType },
        { timeout: 60_000 },
      );

      const {
        language,
        dominant_emotion,
        confidence,
        joy, sadness, anger, fear, surprise, disgust, trust, anticipation,
        raw_scores,
      } = response.data;

      const existing = await this.prisma.emotionAnalysis.findFirst({
        where: targetType === 'OUTPUT' ? { outputId: targetId } : { sourceId: targetId },
      });

      const data: any = {
        targetType,
        language,
        dominantEmotion: dominant_emotion,
        confidence,
        joy, sadness, anger, fear, surprise, disgust, trust, anticipation,
        rawScores: raw_scores,
        ...(targetType === 'OUTPUT' ? { outputId: targetId } : { sourceId: targetId }),
      };

      if (existing) {
        await this.prisma.emotionAnalysis.update({ where: { id: existing.id }, data });
      } else {
        await this.prisma.emotionAnalysis.create({ data });
      }

      this.logger.log(
        `Emotion analysis complete for ${targetType}:${targetId} → ${dominant_emotion} (${(confidence * 100).toFixed(1)}%)`,
      );
    } catch (error: any) {
      this.logger.error(
        `Emotion analysis failed for ${targetType}:${targetId}: ${error.message}`,
      );
      throw error;
    }
  }

  @OnQueueFailed()
  onFailed(job: Job, error: Error) {
    this.logger.error(`Job ${job.id} (${job.name}) failed: ${error.message}`);
  }

  @OnQueueCompleted()
  onCompleted(job: Job) {
    this.logger.log(`Job ${job.id} (${job.name}) completed`);
  }
}
