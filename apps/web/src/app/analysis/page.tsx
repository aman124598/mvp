'use client';

import { useQuery } from '@tanstack/react-query';
import { promptsApi, outputsApi, sourcesApi, emotionsApi } from '@/lib/api';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { EMOTION_COLORS } from '@/lib/utils';
import { TrendingUp, FileText, Database, Brain } from 'lucide-react';

export default function AnalysisPage() {
  const { data: promptData } = useQuery({
    queryKey: ['prompts-analysis'],
    queryFn: () => promptsApi.list({ limit: 100 }),
  });

  const { data: outputData } = useQuery({
    queryKey: ['outputs-analysis'],
    queryFn: () => outputsApi.list({ limit: 100 }),
  });

  const { data: sourcesData } = useQuery({
    queryKey: ['sources-analysis'],
    queryFn: () => sourcesApi.list({ limit: 100 }),
  });

  const { data: emotionStats } = useQuery({
    queryKey: ['emotion-stats'],
    queryFn: () => emotionsApi.stats(),
  });

  const outputs: any[] = (outputData as any)?.data ?? [];
  const sources: any[] = (sourcesData as any)?.data ?? [];
  const byEmotion: any[] = (emotionStats as any)?.byEmotion ?? [];

  // Model usage from outputs
  const modelUsage: Record<string, number> = {};
  outputs.forEach((o) => {
    modelUsage[o.modelId] = (modelUsage[o.modelId] ?? 0) + 1;
  });
  const modelData = Object.entries(modelUsage).map(([name, value]) => ({ name, value }));

  // Source type distribution
  const typeUsage: Record<string, number> = {};
  sources.forEach((s) => {
    typeUsage[s.type] = (typeUsage[s.type] ?? 0) + 1;
  });
  const typeData = Object.entries(typeUsage).map(([name, value]) => ({ name, value }));

  // Score distribution
  const scored = outputs.filter((o) => o.score != null);
  const scoreGroups: Record<string, number> = { '0-1': 0, '1-2': 0, '2-3': 0, '3-4': 0, '4-5': 0 };
  scored.forEach((o) => {
    const s = o.score as number;
    if (s <= 1) scoreGroups['0-1']++;
    else if (s <= 2) scoreGroups['1-2']++;
    else if (s <= 3) scoreGroups['2-3']++;
    else if (s <= 4) scoreGroups['3-4']++;
    else scoreGroups['4-5']++;
  });
  const scoreData = Object.entries(scoreGroups).map(([range, count]) => ({ range, count }));

  const COLORS = ['#6366f1', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Analysis Workspace</h1>
        <p className="text-muted-foreground mt-1">Performance insights across your artifact library</p>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Total Prompts',
            value: (promptData as any)?.total ?? 0,
            icon: TrendingUp,
            color: 'text-blue-500',
          },
          {
            label: 'Total Outputs',
            value: (outputData as any)?.total ?? 0,
            icon: FileText,
            color: 'text-green-500',
          },
          {
            label: 'Sources Ingested',
            value: (sourcesData as any)?.total ?? 0,
            icon: Database,
            color: 'text-purple-500',
          },
          {
            label: 'Emotion Analyses',
            value: byEmotion.reduce((acc, e) => acc + e.count, 0),
            icon: Brain,
            color: 'text-orange-500',
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="border border-border rounded-xl bg-card p-5"
            >
              <Icon className={`w-5 h-5 ${kpi.color} mb-3`} />
              <div className="text-2xl font-bold">{kpi.value}</div>
              <div className="text-sm text-muted-foreground">{kpi.label}</div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Model Usage */}
        <div className="border border-border rounded-xl bg-card p-6">
          <h2 className="font-semibold mb-6">Model Usage</h2>
          {modelData.length > 0 ? (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie
                  data={modelData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={90}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  labelLine={false}
                >
                  {modelData.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-40 text-muted-foreground text-sm">
              No output data yet.
            </div>
          )}
        </div>

        {/* Score Distribution */}
        <div className="border border-border rounded-xl bg-card p-6">
          <h2 className="font-semibold mb-6">Output Score Distribution</h2>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={scoreData} margin={{ left: -20, right: 10 }}>
              <XAxis dataKey="range" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Line type="monotone" dataKey="count" stroke="#6366f1" strokeWidth={2} dot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Source Types */}
        <div className="border border-border rounded-xl bg-card p-6">
          <h2 className="font-semibold mb-6">Source Types</h2>
          {typeData.length > 0 ? (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie
                  data={typeData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={90}
                >
                  {typeData.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-40 text-muted-foreground text-sm">
              No source data yet.
            </div>
          )}
        </div>

        {/* Emotion Pie */}
        <div className="border border-border rounded-xl bg-card p-6">
          <h2 className="font-semibold mb-6">Emotion Breakdown</h2>
          {byEmotion.length > 0 ? (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie
                  data={byEmotion}
                  dataKey="count"
                  nameKey="emotion"
                  cx="50%"
                  cy="50%"
                  outerRadius={90}
                >
                  {byEmotion.map((e) => (
                    <Cell
                      key={e.emotion}
                      fill={EMOTION_COLORS[e.emotion] ?? '#9CA3AF'}
                    />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-40 text-muted-foreground text-sm">
              No emotion data yet.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
