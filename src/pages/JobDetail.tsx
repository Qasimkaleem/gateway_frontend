import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';

function StatusBadge({ status }: { status: string }) {
  const dot = { pending: '○', processing: '◌', completed: '●', failed: '✕' }[status] ?? '○';
  return <span className={`badge ${status}`}>{dot} {status}</span>;
}

export default function JobDetail() {
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();
  const [downloadInfo, setDownloadInfo] = useState<any>(null);
  const [msg, setMsg] = useState('');

  const jobQ = useQuery({
    queryKey: ['job', id],
    queryFn: () => api.getJob(id!),
    refetchInterval: (data: any) =>
      data?.status === 'pending' || data?.status === 'processing' ? 2000 : false,
  });

  const job = jobQ.data;

  const redeliverMut = useMutation({
    mutationFn: () => api.redeliver(id!),
    onSuccess: () => setMsg('Webhook redelivery queued.'),
    onError: () => setMsg('Redeliver failed.'),
  });

  const getDownload = async () => {
    try {
      const info = await api.getDownloadLink(id!);
      setDownloadInfo(info);
    } catch {
      setMsg('Failed to get download link.');
    }
  };

  if (jobQ.isLoading) return <div className="dim">Loading…</div>;
  if (!job) return <div className="alert error">Job not found.</div>;

  return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <Link to="/dashboard" className="dim" style={{ fontSize: 13 }}>← Back to Jobs</Link>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
        <h1>Job Detail</h1>
        <StatusBadge status={job.status} />
        {(job.status === 'pending' || job.status === 'processing') && (
          <span className="spinner" />
        )}
      </div>

      {msg && <div className="alert success">{msg}</div>}

      <div className="grid2">
        <div className="card">
          <h2>Overview</h2>
          <table>
            <tbody>
              {[
                ['Job ID', <span className="mono">{job.id}</span>],
                ['Status', <StatusBadge status={job.status} />],
                ['Attachments', `${job.attachmentCount} file(s)`],
                ['Report Ready', job.reportReady ? '✓ Yes' : '—'],
                ['Webhook Delivered', job.webhookDeliveredAt
                  ? new Date(job.webhookDeliveredAt).toLocaleString()
                  : '—'],
                ['Error', job.errorMessage || '—'],
                ['Created', new Date(job.createdAt).toLocaleString()],
                ['Updated', new Date(job.updatedAt).toLocaleString()],
              ].map(([k, v]) => (
                <tr key={String(k)} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ width: 140, color: 'var(--text-dim)', paddingLeft: 0 }}>{k}</td>
                  <td style={{ paddingRight: 0 }}>{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card">
          <h2>Actions</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {job.reportReady && (
              <button className="btn" onClick={getDownload}>
                ↓ Get Download Link
              </button>
            )}
            {job.status === 'completed' && (
              <button
                className="btn secondary"
                onClick={() => redeliverMut.mutate()}
                disabled={redeliverMut.isPending}
              >
                ↩ Re-trigger Webhook
              </button>
            )}
          </div>

          {downloadInfo && (
            <div className="alert success" style={{ marginTop: 14 }}>
              <div style={{ marginBottom: 6 }}>Link expires: {new Date(downloadInfo.expiresAt).toLocaleString()}</div>
              <a
                href={`http://localhost:3000${downloadInfo.downloadUrl}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn sm"
              >
                Open Report PDF
              </a>
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <h2>Submitted Metadata</h2>
        <pre>{JSON.stringify(job.metadata, null, 2)}</pre>
      </div>
    </div>
  );
}
