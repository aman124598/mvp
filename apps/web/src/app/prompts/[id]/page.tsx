'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { promptsApi } from '@/lib/api';
import { Plus, Clock, Code2, Tag, ArrowLeft, GitBranch } from 'lucide-react';
import Link from 'next/link';
import { formatDate, formatRelativeDate } from '@/lib/utils';
import { CreateVersionModal } from '@/components/prompts/create-version-modal';

interface PageProps {
  params: { id: string };
}

export default function PromptDetailPage({ params }: PageProps) {
  const [showCreateVersion, setShowCreateVersion] = useState(false);
  const [selectedVersion, setSelectedVersion] = useState<string | null>(null);

  const { data: prompt, isLoading } = useQuery({
    queryKey: ['prompt', params.id],
    queryFn: () => promptsApi.get(params.id),
  });

  const p = prompt as any;

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-64 bg-secondary animate-pulse rounded" />
        <div className="h-4 w-48 bg-secondary animate-pulse rounded" />
      </div>
    );
  }

  if (!p) return <div>Prompt not found.</div>;

  const activeVersion = selectedVersion
    ? p.versions?.find((v: any) => v.id === selectedVersion)
    : p.versions?.[0];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <Link
          href="/prompts"
          className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Prompts
        </Link>
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold">{p.title}</h1>
            {p.description && (
              <p className="text-muted-foreground mt-1">{p.description}</p>
            )}
            <div className="flex gap-2 mt-2">
              {p.tags?.map((tag: string) => (
                <span
                  key={tag}
                  className="text-xs bg-secondary px-2 py-0.5 rounded-full"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
          <button
            onClick={() => setShowCreateVersion(true)}
            className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
          >
            <Plus className="w-4 h-4" />
            New Version
          </button>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-6">
        {/* Version List */}
        <div className="col-span-3">
          <div className="border border-border rounded-xl bg-card overflow-hidden">
            <div className="p-4 border-b border-border flex items-center gap-2 font-medium text-sm">
              <GitBranch className="w-4 h-4" />
              Versions ({p.versions?.length ?? 0})
            </div>
            <div className="divide-y divide-border">
              {p.versions?.map((v: any) => (
                <button
                  key={v.id}
                  onClick={() => setSelectedVersion(v.id)}
                  className={`w-full text-left p-3 hover:bg-accent transition-colors ${activeVersion?.id === v.id ? 'bg-accent' : ''
                    }`}
                >
                  <div className="text-sm font-medium">v{v.versionNumber}</div>
                  {v.modelId && (
                    <div className="text-xs text-muted-foreground">{v.modelId}</div>
                  )}
                  <div className="text-xs text-muted-foreground mt-1">
                    {formatRelativeDate(v.createdAt)}
                  </div>
                </button>
              ))}
              {!p.versions?.length && (
                <div className="p-4 text-sm text-muted-foreground">
                  No versions yet.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Version Detail */}
        <div className="col-span-9 space-y-4">
          {activeVersion ? (
            <>
              <div className="border border-border rounded-xl bg-card p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-semibold">v{activeVersion.versionNumber} · Prompt Content</h2>
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    {activeVersion.modelId && <span>Model: {activeVersion.modelId}</span>}
                    {activeVersion.temperature != null && (
                      <span>Temp: {activeVersion.temperature}</span>
                    )}
                    {activeVersion.maxTokens && (
                      <span>Max tokens: {activeVersion.maxTokens}</span>
                    )}
                  </div>
                </div>
                {activeVersion.systemMessage && (
                  <div className="mb-4 p-3 bg-secondary rounded-lg">
                    <div className="text-xs font-medium text-muted-foreground mb-1">
                      SYSTEM MESSAGE
                    </div>
                    <pre className="text-sm whitespace-pre-wrap">{activeVersion.systemMessage}</pre>
                  </div>
                )}
                <pre className="text-sm whitespace-pre-wrap bg-secondary rounded-lg p-4 font-mono">
                  {activeVersion.content}
                </pre>
              </div>

              {/* Outputs for this version */}
              {activeVersion.outputs?.length > 0 && (
                <div className="border border-border rounded-xl bg-card p-6">
                  <h3 className="font-medium mb-4">
                    Recent Outputs ({activeVersion.outputs.length})
                  </h3>
                  <div className="space-y-2">
                    {activeVersion.outputs.map((o: any) => (
                      <Link
                        key={o.id}
                        href={`/outputs/${o.id}`}
                        className="flex items-center justify-between p-3 rounded-lg hover:bg-accent transition-colors"
                      >
                        <span className="text-sm">{o.modelId}</span>
                        <div className="flex items-center gap-3 text-xs text-muted-foreground">
                          {o.score != null && <span>Score: {o.score}/5</span>}
                          <span>{formatRelativeDate(o.createdAt)}</span>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Linked Sources */}
              {activeVersion.sources?.length > 0 && (
                <div className="border border-border rounded-xl bg-card p-6">
                  <h3 className="font-medium mb-4">
                    Linked Sources ({activeVersion.sources.length})
                  </h3>
                  <div className="space-y-2">
                    {activeVersion.sources.map((vs: any) => (
                      <Link
                        key={vs.source.id}
                        href={`/sources/${vs.source.id}`}
                        className="flex items-center gap-3 p-3 rounded-lg hover:bg-accent transition-colors"
                      >
                        <span className="text-xs bg-secondary px-2 py-0.5 rounded">
                          {vs.source.type}
                        </span>
                        <span className="text-sm">{vs.source.name}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="border border-border rounded-xl bg-card p-12 text-center text-muted-foreground">
              <p>Select a version or create one to get started.</p>
            </div>
          )}
        </div>
      </div>

      {showCreateVersion && (
        <CreateVersionModal promptId={params.id} onClose={() => setShowCreateVersion(false)} />
      )}
    </div>
  );
}
