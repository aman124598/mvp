-- CreateEnum
CREATE TYPE "SourceType" AS ENUM ('PDF', 'IMAGE', 'URL', 'TEXT');

-- CreateEnum
CREATE TYPE "SourceStatus" AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED');

-- CreateEnum
CREATE TYPE "JobType" AS ENUM ('PROCESS_SOURCE', 'EMOTION_ANALYSIS', 'OCR');

-- CreateEnum
CREATE TYPE "JobStatus" AS ENUM ('PENDING', 'ACTIVE', 'COMPLETED', 'FAILED');

-- CreateTable
CREATE TABLE "prompts" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "tags" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "prompts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "prompt_versions" (
    "id" TEXT NOT NULL,
    "versionNumber" INTEGER NOT NULL,
    "content" TEXT NOT NULL,
    "systemMessage" TEXT,
    "modelId" TEXT,
    "temperature" DOUBLE PRECISION,
    "maxTokens" INTEGER,
    "parameters" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "promptId" TEXT NOT NULL,

    CONSTRAINT "prompt_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "outputs" (
    "id" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "modelId" TEXT NOT NULL,
    "tokenCount" INTEGER,
    "latencyMs" INTEGER,
    "score" DOUBLE PRECISION,
    "evaluation" TEXT,
    "tags" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "promptVersionId" TEXT NOT NULL,

    CONSTRAINT "outputs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "output_images" (
    "id" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "caption" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "outputId" TEXT NOT NULL,

    CONSTRAINT "output_images_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sources" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "SourceType" NOT NULL,
    "status" "SourceStatus" NOT NULL DEFAULT 'PENDING',
    "checksum" TEXT,
    "fileUrl" TEXT,
    "originUrl" TEXT,
    "rawText" TEXT,
    "cleanedText" TEXT,
    "pageCount" INTEGER,
    "wordCount" INTEGER,
    "ocrConfidence" DOUBLE PRECISION,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "tags" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sources_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "version_sources" (
    "id" TEXT NOT NULL,
    "promptVersionId" TEXT NOT NULL,
    "sourceId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "version_sources_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "emotion_analyses" (
    "id" TEXT NOT NULL,
    "targetType" TEXT NOT NULL,
    "language" TEXT NOT NULL,
    "dominantEmotion" TEXT NOT NULL,
    "confidence" DOUBLE PRECISION NOT NULL,
    "joy" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "sadness" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "anger" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "fear" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "surprise" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "disgust" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "trust" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "anticipation" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "rawScores" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "outputId" TEXT,
    "sourceId" TEXT,

    CONSTRAINT "emotion_analyses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "processing_jobs" (
    "id" TEXT NOT NULL,
    "type" "JobType" NOT NULL,
    "status" "JobStatus" NOT NULL DEFAULT 'PENDING',
    "payload" JSONB NOT NULL DEFAULT '{}',
    "result" JSONB,
    "error" TEXT,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "sourceId" TEXT,

    CONSTRAINT "processing_jobs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "prompts_tags_idx" ON "prompts"("tags");

-- CreateIndex
CREATE INDEX "prompt_versions_promptId_idx" ON "prompt_versions"("promptId");

-- CreateIndex
CREATE UNIQUE INDEX "prompt_versions_promptId_versionNumber_key" ON "prompt_versions"("promptId", "versionNumber");

-- CreateIndex
CREATE INDEX "outputs_promptVersionId_idx" ON "outputs"("promptVersionId");

-- CreateIndex
CREATE INDEX "outputs_tags_idx" ON "outputs"("tags");

-- CreateIndex
CREATE INDEX "outputs_modelId_idx" ON "outputs"("modelId");

-- CreateIndex
CREATE UNIQUE INDEX "sources_checksum_key" ON "sources"("checksum");

-- CreateIndex
CREATE INDEX "sources_type_idx" ON "sources"("type");

-- CreateIndex
CREATE INDEX "sources_status_idx" ON "sources"("status");

-- CreateIndex
CREATE INDEX "sources_tags_idx" ON "sources"("tags");

-- CreateIndex
CREATE UNIQUE INDEX "version_sources_promptVersionId_sourceId_key" ON "version_sources"("promptVersionId", "sourceId");

-- CreateIndex
CREATE UNIQUE INDEX "emotion_analyses_outputId_key" ON "emotion_analyses"("outputId");

-- CreateIndex
CREATE UNIQUE INDEX "emotion_analyses_sourceId_key" ON "emotion_analyses"("sourceId");

-- CreateIndex
CREATE INDEX "emotion_analyses_dominantEmotion_idx" ON "emotion_analyses"("dominantEmotion");

-- CreateIndex
CREATE INDEX "processing_jobs_status_idx" ON "processing_jobs"("status");

-- CreateIndex
CREATE INDEX "processing_jobs_type_idx" ON "processing_jobs"("type");

-- AddForeignKey
ALTER TABLE "prompt_versions" ADD CONSTRAINT "prompt_versions_promptId_fkey" FOREIGN KEY ("promptId") REFERENCES "prompts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "outputs" ADD CONSTRAINT "outputs_promptVersionId_fkey" FOREIGN KEY ("promptVersionId") REFERENCES "prompt_versions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "output_images" ADD CONSTRAINT "output_images_outputId_fkey" FOREIGN KEY ("outputId") REFERENCES "outputs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "version_sources" ADD CONSTRAINT "version_sources_promptVersionId_fkey" FOREIGN KEY ("promptVersionId") REFERENCES "prompt_versions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "version_sources" ADD CONSTRAINT "version_sources_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "sources"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "emotion_analyses" ADD CONSTRAINT "emotion_analyses_outputId_fkey" FOREIGN KEY ("outputId") REFERENCES "outputs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "emotion_analyses" ADD CONSTRAINT "emotion_analyses_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "sources"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "processing_jobs" ADD CONSTRAINT "processing_jobs_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "sources"("id") ON DELETE SET NULL ON UPDATE CASCADE;
