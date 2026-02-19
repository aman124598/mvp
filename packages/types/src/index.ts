// ─── Prompt Types ────────────────────────────────────────────────────────────

export interface Prompt {
  id: string;
  title: string;
  description?: string;
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
  versions: PromptVersion[];
}

export interface PromptVersion {
  id: string;
  promptId: string;
  versionNumber: number;
  content: string;
  modelId?: string;
  temperature?: number;
  maxTokens?: number;
  systemMessage?: string;
  parameters: Record<string, unknown>;
  createdAt: Date;
  outputs: Output[];
  sources: Source[];
}

// ─── Output Types ─────────────────────────────────────────────────────────────

export interface Output {
  id: string;
  promptVersionId: string;
  content: string;
  modelId: string;
  tokenCount?: number;
  latencyMs?: number;
  score?: number;
  evaluation?: string;
  tags: string[];
  createdAt: Date;
  images: OutputImage[];
  emotionAnalysis?: EmotionAnalysis;
}

export interface OutputImage {
  id: string;
  outputId: string;
  url: string;
  caption?: string;
  createdAt: Date;
}

// ─── Source Types ─────────────────────────────────────────────────────────────

export type SourceType = "PDF" | "IMAGE" | "URL" | "TEXT";
export type SourceStatus = "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED";

export interface Source {
  id: string;
  name: string;
  type: SourceType;
  status: SourceStatus;
  checksum?: string;
  fileUrl?: string;
  originUrl?: string;
  rawText?: string;
  cleanedText?: string;
  metadata: Record<string, unknown>;
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
}

// ─── Emotion Types ────────────────────────────────────────────────────────────

export interface EmotionVector {
  joy: number;
  sadness: number;
  anger: number;
  fear: number;
  surprise: number;
  disgust: number;
  trust: number;
  anticipation: number;
}

export type EmotionLabel =
  | "joy"
  | "sadness"
  | "anger"
  | "fear"
  | "surprise"
  | "disgust"
  | "trust"
  | "anticipation"
  | "neutral";

export interface EmotionAnalysis {
  id: string;
  targetId: string;
  targetType: "OUTPUT" | "SOURCE";
  language: string;
  dominantEmotion: EmotionLabel;
  confidence: number;
  vector: EmotionVector;
  rawScores: Record<string, number>;
  createdAt: Date;
}

// ─── Job / Queue Types ────────────────────────────────────────────────────────

export type JobType = "PROCESS_SOURCE" | "EMOTION_ANALYSIS" | "OCR";
export type JobStatus = "PENDING" | "ACTIVE" | "COMPLETED" | "FAILED";

export interface Job {
  id: string;
  type: JobType;
  status: JobStatus;
  payload: Record<string, unknown>;
  result?: Record<string, unknown>;
  error?: string;
  attempts: number;
  createdAt: Date;
  updatedAt: Date;
}

// ─── API Response Types ───────────────────────────────────────────────────────

export interface ApiResponse<T> {
  data: T;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ApiError {
  statusCode: number;
  message: string;
  errors?: Record<string, string[]>;
}

// ─── Filter / Query Types ─────────────────────────────────────────────────────

export interface PromptFilters {
  search?: string;
  tags?: string[];
  modelId?: string;
  page?: number;
  limit?: number;
}

export interface OutputFilters {
  promptId?: string;
  modelId?: string;
  emotion?: EmotionLabel;
  tags?: string[];
  page?: number;
  limit?: number;
}

export interface SourceFilters {
  type?: SourceType;
  status?: SourceStatus;
  tags?: string[];
  search?: string;
  page?: number;
  limit?: number;
}
