'use client';

import { useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { sourcesApi } from '@/lib/api';
import { Upload, Link2, FileText, Plus, RefreshCw, Trash2, X } from 'lucide-react';
import Link from 'next/link';
import { useDropzone } from 'react-dropzone';
import { formatRelativeDate } from '@/lib/utils';

export default function SourcesPage() {
  const [activeTab, setActiveTab] = useState<'list' | 'upload' | 'url' | 'text'>('list');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterType, setFilterType] = useState('');
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['sources', { status: filterStatus, type: filterType }],
    queryFn: () => sourcesApi.list({ status: filterStatus || undefined, type: filterType || undefined, limit: 50 }),
    refetchInterval: 5000,
  });

  const reprocessMutation = useMutation({
    mutationFn: (id: string) => sourcesApi.reprocess(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['sources'] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => sourcesApi.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['sources'] }),
  });

  const sources: any[] = (data as any)?.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Sources</h1>
          <p className="text-muted-foreground mt-1">
            {(data as any)?.total ?? 0} sources ingested
          </p>
        </div>
        <div className="flex gap-2">
          {(['upload', 'url', 'text'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setActiveTab(activeTab === t ? 'list' : t)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${activeTab === t
                  ? 'bg-primary text-primary-foreground'
                  : 'border border-border hover:bg-accent'
                }`}
            >
              {t === 'upload' && <Upload className="w-4 h-4" />}
              {t === 'url' && <Link2 className="w-4 h-4" />}
              {t === 'text' && <FileText className="w-4 h-4" />}
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Upload Forms */}
      {activeTab === 'upload' && (
        <FileUploadPanel onSuccess={() => { qc.invalidateQueries({ queryKey: ['sources'] }); setActiveTab('list'); }} />
      )}
      {activeTab === 'url' && (
        <UrlPanel onSuccess={() => { qc.invalidateQueries({ queryKey: ['sources'] }); setActiveTab('list'); }} />
      )}
      {activeTab === 'text' && (
        <TextPanel onSuccess={() => { qc.invalidateQueries({ queryKey: ['sources'] }); setActiveTab('list'); }} />
      )}

      {/* Filters */}
      <div className="flex gap-3">
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="px-3 py-2 border border-border rounded-lg bg-background text-sm focus:outline-none"
        >
          <option value="">All Status</option>
          <option value="PENDING">Pending</option>
          <option value="PROCESSING">Processing</option>
          <option value="COMPLETED">Completed</option>
          <option value="FAILED">Failed</option>
        </select>
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="px-3 py-2 border border-border rounded-lg bg-background text-sm focus:outline-none"
        >
          <option value="">All Types</option>
          <option value="PDF">PDF</option>
          <option value="IMAGE">Image</option>
          <option value="URL">URL</option>
          <option value="TEXT">Text</option>
        </select>
      </div>

      {/* Source Table */}
      <div className="border border-border rounded-xl bg-card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="border-b border-border bg-secondary/50">
            <tr className="text-left text-muted-foreground">
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Type</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Words</th>
              <th className="px-4 py-3 font-medium">OCR Conf.</th>
              <th className="px-4 py-3 font-medium">Created</th>
              <th className="px-4 py-3 font-medium"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {isLoading
              ? [...Array(5)].map((_, i) => (
                <tr key={i}>
                  <td colSpan={7} className="px-4 py-3">
                    <div className="h-4 bg-secondary animate-pulse rounded" />
                  </td>
                </tr>
              ))
              : sources.map((s) => (
                <tr key={s.id} className="hover:bg-accent/50 group">
                  <td className="px-4 py-3">
                    <Link href={`/sources/${s.id}`} className="font-medium hover:text-primary">
                      {s.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-xs bg-secondary px-2 py-0.5 rounded">{s.type}</span>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={s.status} />
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{s.wordCount ?? '—'}</td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {s.ocrConfidence != null ? `${(s.ocrConfidence * 100).toFixed(0)}%` : '—'}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {formatRelativeDate(s.createdAt)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="opacity-0 group-hover:opacity-100 flex gap-1">
                      <button
                        onClick={() => reprocessMutation.mutate(s.id)}
                        className="p-1.5 rounded hover:bg-blue-100 hover:text-blue-600 transition-colors"
                        title="Reprocess"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => deleteMutation.mutate(s.id)}
                        className="p-1.5 rounded hover:bg-red-100 hover:text-red-600 transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
        {!isLoading && !sources.length && (
          <div className="text-center py-12 text-muted-foreground">
            No sources yet. Upload a file, provide a URL, or paste text.
          </div>
        )}
      </div>
    </div>
  );
}

function FileUploadPanel({ onSuccess }: { onSuccess: () => void }) {
  const [tags, setTags] = useState('');
  const [uploading, setUploading] = useState(false);

  const onDrop = useCallback(
    async (files: File[]) => {
      setUploading(true);
      for (const file of files) {
        const fd = new FormData();
        fd.append('file', file);
        fd.append('tags', tags);
        await sourcesApi.uploadFile(fd);
      }
      setUploading(false);
      onSuccess();
    },
    [tags, onSuccess],
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/pdf': ['.pdf'], 'image/*': ['.png', '.jpg', '.jpeg', '.tiff'] },
  });

  return (
    <div className="border border-border rounded-xl bg-card p-6 space-y-4">
      <h2 className="font-semibold">Upload File</h2>
      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-xl p-12 text-center cursor-pointer transition-colors ${isDragActive ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'
          }`}
      >
        <input {...getInputProps()} />
        <Upload className="w-8 h-8 mx-auto mb-3 text-muted-foreground" />
        <p className="font-medium">
          {isDragActive ? 'Drop files here' : 'Drag & drop or click to upload'}
        </p>
        <p className="text-sm text-muted-foreground mt-1">Supports PDF, PNG, JPG, TIFF</p>
        {uploading && (
          <p className="text-sm text-primary mt-2 animate-pulse">Uploading...</p>
        )}
      </div>
      <input
        value={tags}
        onChange={(e) => setTags(e.target.value)}
        placeholder="Tags (comma-separated)"
        className="w-full px-3 py-2 border border-border rounded-lg bg-background text-sm focus:outline-none"
      />
    </div>
  );
}

function UrlPanel({ onSuccess }: { onSuccess: () => void }) {
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const mutation = useMutation({ mutationFn: sourcesApi.createFromUrl, onSuccess });

  return (
    <div className="border border-border rounded-xl bg-card p-6 space-y-4">
      <h2 className="font-semibold">Add from URL</h2>
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name *" className="w-full px-3 py-2 border border-border rounded-lg bg-background text-sm focus:outline-none" />
      <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://..." className="w-full px-3 py-2 border border-border rounded-lg bg-background text-sm focus:outline-none" />
      <button onClick={() => mutation.mutate({ name, url })} disabled={!name || !url || mutation.isPending} className="px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium disabled:opacity-50">
        {mutation.isPending ? 'Fetching...' : 'Fetch & Process'}
      </button>
    </div>
  );
}

function TextPanel({ onSuccess }: { onSuccess: () => void }) {
  const [name, setName] = useState('');
  const [content, setContent] = useState('');
  const mutation = useMutation({ mutationFn: sourcesApi.createFromText, onSuccess });

  return (
    <div className="border border-border rounded-xl bg-card p-6 space-y-4">
      <h2 className="font-semibold">Paste Text</h2>
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name *" className="w-full px-3 py-2 border border-border rounded-lg bg-background text-sm focus:outline-none" />
      <textarea value={content} onChange={(e) => setContent(e.target.value)} placeholder="Paste your text here..." rows={8} className="w-full px-3 py-2 border border-border rounded-lg bg-background text-sm focus:outline-none resize-none" />
      <button onClick={() => mutation.mutate({ name, content })} disabled={!name || !content || mutation.isPending} className="px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium disabled:opacity-50">
        {mutation.isPending ? 'Saving...' : 'Save Text'}
      </button>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    COMPLETED: 'bg-green-100 text-green-700',
    PROCESSING: 'bg-yellow-100 text-yellow-700 animate-pulse',
    PENDING: 'bg-blue-100 text-blue-700',
    FAILED: 'bg-red-100 text-red-700',
  };
  return (
    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${map[status] ?? 'bg-secondary'}`}>
      {status}
    </span>
  );
}
