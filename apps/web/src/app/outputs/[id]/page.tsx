'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { outputsApi } from '@/lib/api';
import { ArrowLeft, Star, Brain, Copy } from 'lucide-react';
import Link from 'next/link';
import { formatDate, EMOTION_COLORS, EMOTION_EMOJI } from '@/lib/utils';

export default function OutputDetailPage({ params }: { params: { id: string } }) {
  const qc = useQueryClient();

  const { data: output, isLoading } = useQuery({
    queryKey: ['output', params.id],
    queryFn: () => outputsApi.get(params.id),
  });

  const analyzeEmotionsMutation = useMutation({
    mutationFn: () => outputsApi.analyzeEmotions(params.id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['output', params.id] }),
  });

  const o = output as any;

  if (isLoading) return <div className="flex justify-center py-20">Loading...</div>;
  if (!o) return <div>Output not found.</div>;

  const copyContent = () => navigator.clipboard.writeText(o.content);

  return (
    <div className="space-y-6">
      <Link
        href="/outputs"
        className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Outputs
      </Link>

      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <span className="bg-secondary px-3 py-1 rounded text-sm font-mono">{o.modelId}</span>
            {o.promptVersion && (
              <Link
                href={`/prompts/${o.promptVersion.prompt?.id}`}
                className="text-sm text-muted-foreground hover:text-primary"
              >
                {o.promptVersion.prompt?.title} · v{o.promptVersion.versionNumber}
              </Link>
            )}
          </div>
          <p className="text-sm text-muted-foreground">{formatDate(o.createdAt)}</p>
        </div>
        {!o.emotionAnalysis && (
          <button
            onClick={() => analyzeEmotionsMutation.mutate()}
            disabled={analyzeEmotionsMutation.isPending}
            className="flex items-center gap-2 px-4 py-2 border border-border rounded-lg text-sm hover:bg-accent disabled:opacity-50"
          >
            <Brain className="w-4 h-4" />
            {analyzeEmotionsMutation.isPending ? 'Analyzing...' : 'Analyze Emotions'}
          </button>
        )}
      </div>

      {/* Metadata */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Tokens', value: o.tokenCount ?? '—' },
          { label: 'Latency', value: o.latencyMs != null ? `${o.latencyMs}ms` : '—' },
          { label: 'Score', value: o.score != null ? `${o.score}/5` : '—' },
          { label: 'Tags', value: o.tags?.join(', ') || '—' },
        ].map(({ label, value }) => (
          <div key={label} className="border border-border rounded-xl bg-card p-4">
            <div className="text-xs text-muted-foreground mb-1">{label}</div>
            <div className="font-medium text-sm">{String(value)}</div>
          </div>
        ))}
      </div>

      {/* Content */}
      <div className="border border-border rounded-xl bg-card p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold">Output Content</h2>
          <button
            onClick={copyContent}
            className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground px-2 py-1 rounded hover:bg-accent"
          >
            <Copy className="w-3.5 h-3.5" />
            Copy
          </button>
        </div>
        <pre className="text-sm whitespace-pre-wrap bg-secondary rounded-lg p-4 font-mono">
          {o.content}
        </pre>
      </div>

      {/* Emotion Analysis */}
      {o.emotionAnalysis && (
        <div className="border border-border rounded-xl bg-card p-6">
          <h2 className="font-semibold mb-4">Emotion Analysis</h2>
          <div className="flex flex-wrap gap-6">
            <div className="text-center">
              <div className="text-5xl mb-2">
                {EMOTION_EMOJI[o.emotionAnalysis.dominantEmotion] ?? '•'}
              </div>
              <div
                className="text-sm font-semibold px-3 py-1 rounded-full capitalize"
                style={{
                  backgroundColor: EMOTION_COLORS[o.emotionAnalysis.dominantEmotion] + '33',
                  color: EMOTION_COLORS[o.emotionAnalysis.dominantEmotion],
                }}
              >
                {o.emotionAnalysis.dominantEmotion}
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                {(o.emotionAnalysis.confidence * 100).toFixed(1)}% confidence ·{' '}
                <span className="font-mono uppercase">{o.emotionAnalysis.language}</span>
              </div>
            </div>

            <div className="flex-1">
              <div className="grid grid-cols-4 gap-3">
                {(['joy', 'sadness', 'anger', 'fear', 'surprise', 'disgust', 'trust', 'anticipation'] as const).map((e) => {
                  const val = (o.emotionAnalysis[e] ?? 0) as number;
                  return (
                    <div key={e} className="flex flex-col items-center gap-1">
                      <div className="text-xl">{EMOTION_EMOJI[e]}</div>
                      <div className="w-full h-2 bg-secondary rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${val * 100}%`,
                            backgroundColor: EMOTION_COLORS[e],
                          }}
                        />
                      </div>
                      <div className="text-xs capitalize text-muted-foreground">{e}</div>
                      <div className="text-xs font-mono">{(val * 100).toFixed(0)}%</div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Evaluation */}
      {o.evaluation && (
        <div className="border border-border rounded-xl bg-card p-6">
          <h2 className="font-semibold mb-3">Evaluation Notes</h2>
          <p className="text-sm text-muted-foreground">{o.evaluation}</p>
        </div>
      )}

      {/* Images */}
      {o.images?.length > 0 && (
        <div className="border border-border rounded-xl bg-card p-6">
          <h2 className="font-semibold mb-4">Attached Images ({o.images.length})</h2>
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
            {o.images.map((img: any) => (
              <div key={img.id} className="rounded-lg overflow-hidden border border-border">
                <img src={img.url} alt={img.caption ?? ''} className="w-full h-40 object-cover" />
                {img.caption && (
                  <p className="text-xs text-muted-foreground p-2">{img.caption}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
