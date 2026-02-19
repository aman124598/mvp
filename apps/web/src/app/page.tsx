'use client';

import { useQuery } from '@tanstack/react-query';
import { promptsApi, sourcesApi, outputsApi, emotionsApi } from '@/lib/api';
import { MessageSquare, FileText, Database, Brain, TrendingUp } from 'lucide-react';
import Link from 'next/link';
import { EMOTION_COLORS, EMOTION_EMOJI, formatRelativeDate } from '@/lib/utils';

export default function DashboardPage() {
  const { data: prompts } = useQuery({
    queryKey: ['prompts', { page: 1, limit: 5 }],
    queryFn: () => promptsApi.list({ page: 1, limit: 5 }),
  });

  const { data: sources } = useQuery({
    queryKey: ['sources', { page: 1, limit: 5 }],
    queryFn: () => sourcesApi.list({ page: 1, limit: 5 }),
  });

  const { data: outputs } = useQuery({
    queryKey: ['outputs', { page: 1, limit: 5 }],
    queryFn: () => outputsApi.list({ page: 1, limit: 5 }),
  });

  const { data: emotionStats } = useQuery({
    queryKey: ['emotion-stats'],
    queryFn: () => emotionsApi.stats(),
  });

  const stats = [
    {
      label: 'Prompts',
      value: (prompts as any)?.total ?? '—',
      icon: MessageSquare,
      href: '/prompts',
      color: 'text-blue-500',
      bg: 'bg-blue-50',
    },
    {
      label: 'Outputs',
      value: (outputs as any)?.total ?? '—',
      icon: FileText,
      href: '/outputs',
      color: 'text-green-500',
      bg: 'bg-green-50',
    },
    {
      label: 'Sources',
      value: (sources as any)?.total ?? '—',
      icon: Database,
      href: '/sources',
      color: 'text-purple-500',
      bg: 'bg-purple-50',
    },
    {
      label: 'Analyses',
      value: (emotionStats as any)?.byEmotion?.reduce((a: number, e: any) => a + e.count, 0) ?? '—',
      icon: Brain,
      href: '/emotions',
      color: 'text-orange-500',
      bg: 'bg-orange-50',
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground mt-1">
          Overview of your prompt & artifact workspace
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <Link
              key={s.label}
              href={s.href}
              className="p-6 rounded-xl border border-border bg-card hover:shadow-md transition-shadow"
            >
              <div className={`w-10 h-10 rounded-lg ${s.bg} flex items-center justify-center mb-4`}>
                <Icon className={`w-5 h-5 ${s.color}`} />
              </div>
              <div className="text-2xl font-bold">{String(s.value)}</div>
              <div className="text-sm text-muted-foreground">{s.label}</div>
            </Link>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Prompts */}
        <div className="rounded-xl border border-border bg-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold">Recent Prompts</h2>
            <Link href="/prompts" className="text-sm text-primary hover:underline">
              View all
            </Link>
          </div>
          <div className="space-y-3">
            {(prompts as any)?.data?.map((p: any) => (
              <Link
                key={p.id}
                href={`/prompts/${p.id}`}
                className="flex items-center justify-between p-3 rounded-lg hover:bg-accent transition-colors"
              >
                <div>
                  <div className="font-medium text-sm">{p.title}</div>
                  <div className="text-xs text-muted-foreground">
                    {p._count?.versions ?? 0} versions · {formatRelativeDate(p.updatedAt)}
                  </div>
                </div>
                <div className="flex gap-1">
                  {p.tags?.slice(0, 2).map((tag: string) => (
                    <span
                      key={tag}
                      className="text-xs bg-secondary px-2 py-0.5 rounded-full"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </Link>
            ))}
            {!(prompts as any)?.data?.length && (
              <p className="text-sm text-muted-foreground">No prompts yet.</p>
            )}
          </div>
        </div>

        {/* Emotion Distribution */}
        <div className="rounded-xl border border-border bg-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold">Emotion Distribution</h2>
            <Link href="/emotions" className="text-sm text-primary hover:underline">
              View all
            </Link>
          </div>
          <div className="space-y-3">
            {(emotionStats as any)?.byEmotion
              ?.sort((a: any, b: any) => b.count - a.count)
              .slice(0, 6)
              .map((e: any) => {
                const total = (emotionStats as any)?.byEmotion?.reduce(
                  (acc: number, x: any) => acc + x.count,
                  0,
                ) || 1;
                const pct = Math.round((e.count / total) * 100);
                return (
                  <div key={e.emotion} className="flex items-center gap-3">
                    <span className="text-lg w-6">{EMOTION_EMOJI[e.emotion] ?? '•'}</span>
                    <div className="flex-1">
                      <div className="flex justify-between text-sm mb-1">
                        <span className="capitalize">{e.emotion}</span>
                        <span className="text-muted-foreground">{e.count}</span>
                      </div>
                      <div className="h-2 bg-secondary rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: EMOTION_COLORS[e.emotion] ?? '#9CA3AF',
                          }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            {!(emotionStats as any)?.byEmotion?.length && (
              <p className="text-sm text-muted-foreground">No emotion data yet.</p>
            )}
          </div>
        </div>
      </div>

      {/* Recent Sources */}
      <div className="rounded-xl border border-border bg-card p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold">Recent Sources</h2>
          <Link href="/sources" className="text-sm text-primary hover:underline">
            View all
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-muted-foreground">
                <th className="pb-2 font-medium">Name</th>
                <th className="pb-2 font-medium">Type</th>
                <th className="pb-2 font-medium">Status</th>
                <th className="pb-2 font-medium">Words</th>
                <th className="pb-2 font-medium">Added</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {(sources as any)?.data?.map((s: any) => (
                <tr key={s.id} className="hover:bg-accent">
                  <td className="py-2 font-medium">
                    <Link href={`/sources/${s.id}`} className="hover:text-primary">
                      {s.name}
                    </Link>
                  </td>
                  <td className="py-2">
                    <span className="text-xs bg-secondary px-2 py-0.5 rounded">{s.type}</span>
                  </td>
                  <td className="py-2">
                    <StatusBadge status={s.status} />
                  </td>
                  <td className="py-2 text-muted-foreground">{s.wordCount ?? '—'}</td>
                  <td className="py-2 text-muted-foreground">{formatRelativeDate(s.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!(sources as any)?.data?.length && (
            <p className="text-sm text-muted-foreground mt-4">No sources yet.</p>
          )}
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    COMPLETED: 'bg-green-100 text-green-700',
    PROCESSING: 'bg-yellow-100 text-yellow-700',
    PENDING: 'bg-blue-100 text-blue-700',
    FAILED: 'bg-red-100 text-red-700',
  };
  return (
    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${map[status] ?? 'bg-secondary'}`}>
      {status}
    </span>
  );
}
