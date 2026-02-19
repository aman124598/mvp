'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { outputsApi } from '@/lib/api';
import { Star, Brain, Trash2, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { EMOTION_EMOJI, EMOTION_COLORS, formatRelativeDate } from '@/lib/utils';

export default function OutputsPage() {
  const [filterModel, setFilterModel] = useState('');
  const [filterEmotion, setFilterEmotion] = useState('');
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['outputs', { modelId: filterModel, emotion: filterEmotion }],
    queryFn: () =>
      outputsApi.list({
        modelId: filterModel || undefined,
        emotion: filterEmotion || undefined,
        limit: 50,
      }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => outputsApi.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['outputs'] }),
  });

  const analyzeEmotionsMutation = useMutation({
    mutationFn: (id: string) => outputsApi.analyzeEmotions(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['outputs'] }),
  });

  const outputs: any[] = (data as any)?.data ?? [];
  const emotions = ['joy', 'sadness', 'anger', 'fear', 'surprise', 'disgust', 'trust', 'anticipation'];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Outputs</h1>
        <p className="text-muted-foreground mt-1">{(data as any)?.total ?? 0} stored outputs</p>
      </div>

      {/* Filters */}
      <div className="flex gap-3">
        <input
          value={filterModel}
          onChange={(e) => setFilterModel(e.target.value)}
          placeholder="Filter by model..."
          className="px-3 py-2 border border-border rounded-lg bg-background text-sm focus:outline-none w-48"
        />
        <select
          value={filterEmotion}
          onChange={(e) => setFilterEmotion(e.target.value)}
          className="px-3 py-2 border border-border rounded-lg bg-background text-sm focus:outline-none"
        >
          <option value="">All Emotions</option>
          {emotions.map((e) => (
            <option key={e} value={e}>
              {EMOTION_EMOJI[e]} {e}
            </option>
          ))}
        </select>
      </div>

      {/* Output List */}
      <div className="space-y-3">
        {isLoading
          ? [...Array(5)].map((_, i) => (
            <div key={i} className="h-32 bg-secondary animate-pulse rounded-xl" />
          ))
          : outputs.map((output) => (
            <OutputCard
              key={output.id}
              output={output}
              onDelete={() => deleteMutation.mutate(output.id)}
              onAnalyze={() => analyzeEmotionsMutation.mutate(output.id)}
            />
          ))}
        {!isLoading && !outputs.length && (
          <div className="text-center py-12 text-muted-foreground border border-border rounded-xl">
            No outputs yet.
          </div>
        )}
      </div>
    </div>
  );
}

function OutputCard({
  output,
  onDelete,
  onAnalyze,
}: {
  output: any;
  onDelete: () => void;
  onAnalyze: () => void;
}) {
  return (
    <div className="border border-border rounded-xl bg-card p-5 group hover:shadow-sm transition-shadow">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 mb-2">
            <span className="text-xs bg-secondary px-2 py-0.5 rounded font-mono">
              {output.modelId}
            </span>
            {output.promptVersion && (
              <Link
                href={`/prompts/${output.promptVersion.prompt?.id}`}
                className="text-xs text-muted-foreground hover:text-primary"
              >
                {output.promptVersion.prompt?.title} · v{output.promptVersion.versionNumber}
              </Link>
            )}
            {output.score != null && (
              <span className="flex items-center gap-1 text-xs text-yellow-600">
                <Star className="w-3 h-3 fill-current" />
                {output.score}/5
              </span>
            )}
            <span className="text-xs text-muted-foreground ml-auto">
              {formatRelativeDate(output.createdAt)}
            </span>
          </div>
          <p className="text-sm text-foreground line-clamp-3 font-mono bg-secondary/50 rounded-lg p-3">
            {output.content}
          </p>
          {output.emotionAnalysis && (
            <div className="flex items-center gap-2 mt-3">
              <Brain className="w-3.5 h-3.5 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">Emotion:</span>
              <span
                className="text-xs font-medium px-2 py-0.5 rounded-full"
                style={{
                  backgroundColor: EMOTION_COLORS[output.emotionAnalysis.dominantEmotion] + '33',
                  color: EMOTION_COLORS[output.emotionAnalysis.dominantEmotion],
                }}
              >
                {EMOTION_EMOJI[output.emotionAnalysis.dominantEmotion]}{' '}
                {output.emotionAnalysis.dominantEmotion}
              </span>
              <span className="text-xs text-muted-foreground">
                ({(output.emotionAnalysis.confidence * 100).toFixed(0)}% confidence)
              </span>
              <span className="text-xs text-muted-foreground">
                · {output.emotionAnalysis.language}
              </span>
            </div>
          )}
          <div className="flex gap-1 mt-2">
            {output.tags?.map((tag: string) => (
              <span key={tag} className="text-xs bg-secondary px-2 py-0.5 rounded-full">
                {tag}
              </span>
            ))}
          </div>
        </div>
        <div className="opacity-0 group-hover:opacity-100 flex flex-col gap-1 transition-opacity">
          <Link
            href={`/outputs/${output.id}`}
            className="p-1.5 rounded hover:bg-accent transition-colors"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
          {!output.emotionAnalysis && (
            <button
              onClick={onAnalyze}
              className="p-1.5 rounded hover:bg-purple-100 hover:text-purple-600 transition-colors"
              title="Analyze emotions"
            >
              <Brain className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            onClick={onDelete}
            className="p-1.5 rounded hover:bg-red-100 hover:text-red-600 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
