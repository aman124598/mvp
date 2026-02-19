'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { promptsApi } from '@/lib/api';
import { Plus, Search, Tag, Clock, Code2, ChevronRight, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { formatRelativeDate } from '@/lib/utils';
import { CreatePromptModal } from '@/components/prompts/create-prompt-modal';

export default function PromptsPage() {
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['prompts', { search }],
    queryFn: () => promptsApi.list({ search, limit: 50 }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => promptsApi.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['prompts'] }),
  });

  const prompts: any[] = (data as any)?.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Prompts</h1>
          <p className="text-muted-foreground mt-1">
            {(data as any)?.total ?? 0} prompts · Version-controlled
          </p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Prompt
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <input
          type="text"
          placeholder="Search prompts..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-9 pr-4 py-2 border border-border rounded-lg bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
        />
      </div>

      {/* List */}
      {isLoading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-24 bg-secondary animate-pulse rounded-xl" />
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {prompts.map((prompt) => (
            <div
              key={prompt.id}
              className="border border-border rounded-xl bg-card p-5 hover:shadow-sm transition-shadow group"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <Link
                    href={`/prompts/${prompt.id}`}
                    className="font-semibold hover:text-primary flex items-center gap-2"
                  >
                    {prompt.title}
                    <ChevronRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </Link>
                  {prompt.description && (
                    <p className="text-sm text-muted-foreground mt-1 truncate">
                      {prompt.description}
                    </p>
                  )}
                  <div className="flex items-center gap-4 mt-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Code2 className="w-3 h-3" />
                      {prompt._count?.versions ?? 0} versions
                    </span>
                    {prompt.versions?.[0]?.modelId && (
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {prompt.versions[0].modelId}
                      </span>
                    )}
                    <span>{formatRelativeDate(prompt.updatedAt)}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <div className="flex gap-1">
                    {prompt.tags?.slice(0, 3).map((tag: string) => (
                      <span
                        key={tag}
                        className="text-xs bg-secondary px-2 py-0.5 rounded-full"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                  <button
                    onClick={() => deleteMutation.mutate(prompt.id)}
                    className="opacity-0 group-hover:opacity-100 p-1.5 rounded-md hover:bg-destructive/10 hover:text-destructive transition-all"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
          {!prompts.length && (
            <div className="text-center py-16 text-muted-foreground">
              <MessageSquareIcon />
              <p className="mt-2">No prompts found. Create your first one!</p>
            </div>
          )}
        </div>
      )}

      {showCreate && <CreatePromptModal onClose={() => setShowCreate(false)} />}
    </div>
  );
}

function MessageSquareIcon() {
  return (
    <div className="mx-auto w-12 h-12 rounded-full bg-secondary flex items-center justify-center">
      <Plus className="w-6 h-6 text-muted-foreground" />
    </div>
  );
}
