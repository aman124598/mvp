'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { sourcesApi } from '@/lib/api';
import { ArrowLeft, RefreshCw, FileText, Globe, Image, AlignLeft } from 'lucide-react';
import Link from 'next/link';
import { formatDate, EMOTION_COLORS, EMOTION_EMOJI } from '@/lib/utils';

const TYPE_ICONS: Record<string, any> = {
  PDF: FileText,
  IMAGE: Image,
  URL: Globe,
  TEXT: AlignLeft,
};

export default function SourceDetailPage({ params }: { params: { id: string } }) {
  const qc = useQueryClient();

  const { data: source, isLoading } = useQuery({
    queryKey: ['source', params.id],
    queryFn: () => sourcesApi.get(params.id),
    refetchInterval: (data: any) =>
      data?.status === 'PROCESSING' || data?.status === 'PENDING' ? 3000 : false,
  });

  const reprocessMutation = useMutation({
    mutationFn: () => sourcesApi.reprocess(params.id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['source', params.id] }),
  });

  const s = source as any;
  const TypeIcon = TYPE_ICONS[s?.type ?? 'TEXT'] ?? FileText;

  if (isLoading) return <div className="flex justify-center py-20">Loading...</div>;
  if (!s) return <div>Source not found.</div>;

  return (
    <div className="space-y-6">
      <Link
        href="/sources"
        className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Sources
      </Link>

      <div className="flex items-start justify-between">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-secondary flex items-center justify-center">
            <TypeIcon className="w-6 h-6 text-muted-foreground" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">{s.name}</h1>
            <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground">
              <span className="bg-secondary px-2 py-0.5 rounded text-xs">{s.type}</span>
              <StatusBadge status={s.status} />
              <span>{formatDate(s.createdAt)}</span>
            </div>
          </div>
        </div>
        <button
          onClick={() => reprocessMutation.mutate()}
          disabled={reprocessMutation.isPending || s.status === 'PROCESSING'}
          className="flex items-center gap-2 px-4 py-2 border border-border rounded-lg text-sm hover:bg-accent disabled:opacity-50 transition-colors"
        >
          <RefreshCw className={`w-4 h-4 ${reprocessMutation.isPending ? 'animate-spin' : ''}`} />
          Reprocess
        </button>
      </div>

      {/* Metadata Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Words', value: s.wordCount?.toLocaleString() ?? '—' },
          { label: 'Pages', value: s.pageCount ?? '—' },
          { label: 'OCR Confidence', value: s.ocrConfidence != null ? `${(s.ocrConfidence * 100).toFixed(1)}%` : '—' },
          { label: 'Tags', value: s.tags?.join(', ') || '—' },
        ].map(({ label, value }) => (
          <div key={label} className="border border-border rounded-xl bg-card p-4">
            <div className="text-xs text-muted-foreground mb-1">{label}</div>
            <div className="font-medium text-sm">{String(value)}</div>
          </div>
        ))}
      </div>

      {/* Emotion Analysis */}
      {s.emotionAnalysis && (
        <div className="border border-border rounded-xl bg-card p-6">
          <h2 className="font-semibold mb-4">Emotion Analysis</h2>
          <div className="flex flex-wrap gap-4">
            <div className="text-center">
              <div className="text-4xl mb-1">
                {EMOTION_EMOJI[s.emotionAnalysis.dominantEmotion] ?? '•'}
              </div>
              <div
                className="text-sm font-medium px-3 py-1 rounded-full capitalize"
                style={{
                  backgroundColor: EMOTION_COLORS[s.emotionAnalysis.dominantEmotion] + '33',
                  color: EMOTION_COLORS[s.emotionAnalysis.dominantEmotion],
                }}
              >
                {s.emotionAnalysis.dominantEmotion}
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                {(s.emotionAnalysis.confidence * 100).toFixed(0)}% confidence
              </div>
            </div>
            <div className="flex-1 grid grid-cols-4 gap-2">
              {(['joy', 'sadness', 'anger', 'fear', 'surprise', 'disgust', 'trust', 'anticipation'] as const).map((e) => (
                <div key={e} className="text-center">
                  <div className="text-lg">{EMOTION_EMOJI[e]}</div>
                  <div className="text-xs text-muted-foreground capitalize">{e}</div>
                  <div className="text-xs font-mono">
                    {((s.emotionAnalysis[e] ?? 0) * 100).toFixed(0)}%
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="text-xs text-muted-foreground mt-3">
            Language: <span className="font-mono uppercase">{s.emotionAnalysis.language}</span>
          </div>
        </div>
      )}

      {/* Cleaned Text */}
      {s.cleanedText && (
        <div className="border border-border rounded-xl bg-card p-6">
          <h2 className="font-semibold mb-4">Cleaned Text</h2>
          <pre className="text-sm whitespace-pre-wrap bg-secondary rounded-lg p-4 max-h-96 overflow-y-auto">
            {s.cleanedText}
          </pre>
        </div>
      )}

      {/* Raw Text */}
      {s.rawText && s.rawText !== s.cleanedText && (
        <div className="border border-border rounded-xl bg-card p-6">
          <h2 className="font-semibold mb-4 text-muted-foreground">Raw Text</h2>
          <pre className="text-xs whitespace-pre-wrap bg-secondary rounded-lg p-4 max-h-64 overflow-y-auto font-mono text-muted-foreground">
            {s.rawText}
          </pre>
        </div>
      )}

      {/* Processing Jobs */}
      {s.processingJobs?.length > 0 && (
        <div className="border border-border rounded-xl bg-card p-6">
          <h2 className="font-semibold mb-4">Processing History</h2>
          <div className="space-y-2">
            {s.processingJobs.map((job: any) => (
              <div key={job.id} className="flex items-center justify-between text-sm p-2 rounded-lg bg-secondary">
                <span className="font-mono text-xs">{job.type}</span>
                <StatusBadge status={job.status} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    COMPLETED: 'bg-green-100 text-green-700',
    PROCESSING: 'bg-yellow-100 text-yellow-700 animate-pulse',
    PENDING: 'bg-blue-100 text-blue-700',
    FAILED: 'bg-red-100 text-red-700',
    ACTIVE: 'bg-yellow-100 text-yellow-700',
  };
  return (
    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${map[status] ?? 'bg-secondary'}`}>
      {status}
    </span>
  );
}
