'use client';

import { useQuery } from '@tanstack/react-query';
import { emotionsApi } from '@/lib/api';
import {
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { EMOTION_COLORS, EMOTION_EMOJI } from '@/lib/utils';

export default function EmotionsPage() {
  const { data: stats } = useQuery({
    queryKey: ['emotion-stats'],
    queryFn: () => emotionsApi.stats(),
  });

  const { data: aggregateOutputs } = useQuery({
    queryKey: ['emotion-aggregate-outputs'],
    queryFn: () => emotionsApi.aggregate('OUTPUT'),
  });

  const { data: aggregateSources } = useQuery({
    queryKey: ['emotion-aggregate-sources'],
    queryFn: () => emotionsApi.aggregate('SOURCE'),
  });

  const { data: allAnalyses } = useQuery({
    queryKey: ['emotions-list'],
    queryFn: () => emotionsApi.list({ limit: 100 }),
  });

  const byEmotion: any[] = (stats as any)?.byEmotion ?? [];
  const byLanguage: any[] = (stats as any)?.byLanguage ?? [];

  const radarData = Object.entries((aggregateOutputs as any) ?? {}).map(([key, value]) => ({
    emotion: key,
    value: typeof value === 'number' ? Number(value.toFixed(3)) : 0,
  }));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Emotion Analysis</h1>
        <p className="text-muted-foreground mt-1">
          Insights from your outputs and sources
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {byEmotion
          .sort((a, b) => b.count - a.count)
          .slice(0, 4)
          .map((e) => (
            <div
              key={e.emotion}
              className="border border-border rounded-xl bg-card p-5 text-center"
            >
              <div className="text-3xl mb-2">{EMOTION_EMOJI[e.emotion] ?? '•'}</div>
              <div className="font-bold text-xl">{e.count}</div>
              <div className="text-sm text-muted-foreground capitalize">{e.emotion}</div>
              <div className="text-xs text-muted-foreground mt-1">
                avg conf. {((e.avgConfidence ?? 0) * 100).toFixed(0)}%
              </div>
            </div>
          ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Bar Chart - Emotion Distribution */}
        <div className="border border-border rounded-xl bg-card p-6">
          <h2 className="font-semibold mb-6">Emotion Distribution</h2>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={byEmotion} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <XAxis dataKey="emotion" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                {byEmotion.map((e) => (
                  <Cell
                    key={e.emotion}
                    fill={EMOTION_COLORS[e.emotion] ?? '#9CA3AF'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Radar Chart - Average Vector for Outputs */}
        <div className="border border-border rounded-xl bg-card p-6">
          <h2 className="font-semibold mb-6">Avg. Emotion Vector (Outputs)</h2>
          {radarData.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <RadarChart data={radarData}>
                <PolarGrid />
                <PolarAngleAxis dataKey="emotion" tick={{ fontSize: 11 }} />
                <PolarRadiusAxis angle={30} domain={[0, 1]} tick={{ fontSize: 10 }} />
                <Radar
                  name="Emotion"
                  dataKey="value"
                  stroke="#6366f1"
                  fill="#6366f1"
                  fillOpacity={0.3}
                />
              </RadarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-64 text-muted-foreground text-sm">
              No output emotion data yet.
            </div>
          )}
        </div>
      </div>

      {/* Language Distribution */}
      <div className="border border-border rounded-xl bg-card p-6">
        <h2 className="font-semibold mb-4">Language Distribution</h2>
        <div className="flex flex-wrap gap-3">
          {byLanguage.map((l) => (
            <div
              key={l.language}
              className="flex items-center gap-2 bg-secondary px-3 py-1.5 rounded-full text-sm"
            >
              <span className="font-mono uppercase text-xs font-bold">{l.language}</span>
              <span className="text-muted-foreground">{l.count}</span>
            </div>
          ))}
          {!byLanguage.length && (
            <p className="text-sm text-muted-foreground">No language data yet.</p>
          )}
        </div>
      </div>

      {/* Recent Analyses */}
      <div className="border border-border rounded-xl bg-card overflow-hidden">
        <div className="p-6 border-b border-border">
          <h2 className="font-semibold">Recent Analyses</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-border bg-secondary/50">
              <tr className="text-left text-muted-foreground">
                <th className="px-4 py-3 font-medium">Type</th>
                <th className="px-4 py-3 font-medium">Language</th>
                <th className="px-4 py-3 font-medium">Dominant Emotion</th>
                <th className="px-4 py-3 font-medium">Confidence</th>
                <th className="px-4 py-3 font-medium">Joy</th>
                <th className="px-4 py-3 font-medium">Sadness</th>
                <th className="px-4 py-3 font-medium">Anger</th>
                <th className="px-4 py-3 font-medium">Fear</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {((allAnalyses as any)?.data ?? []).map((a: any) => (
                <tr key={a.id} className="hover:bg-accent/50">
                  <td className="px-4 py-3">
                    <span className="text-xs bg-secondary px-2 py-0.5 rounded">{a.targetType}</span>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs uppercase">{a.language}</td>
                  <td className="px-4 py-3">
                    <span
                      className="text-xs font-medium px-2 py-0.5 rounded-full"
                      style={{
                        backgroundColor: EMOTION_COLORS[a.dominantEmotion] + '33',
                        color: EMOTION_COLORS[a.dominantEmotion],
                      }}
                    >
                      {EMOTION_EMOJI[a.dominantEmotion]} {a.dominantEmotion}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {(a.confidence * 100).toFixed(0)}%
                  </td>
                  <td className="px-4 py-3 text-yellow-600">{a.joy?.toFixed(2)}</td>
                  <td className="px-4 py-3 text-blue-400">{a.sadness?.toFixed(2)}</td>
                  <td className="px-4 py-3 text-red-400">{a.anger?.toFixed(2)}</td>
                  <td className="px-4 py-3 text-purple-400">{a.fear?.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
