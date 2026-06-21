import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, getApiKey } from '../api/client';
import { v4 as uuidv4 } from 'uuid';

const DEFAULT_METADATA = JSON.stringify({
  claimId: 'CLM-2024-001',
  type: 'insurance_claim',
  applicantName: 'Jane Doe',
  submittedBy: 'agent-007',
  priority: 'high',
}, null, 2);

type Stage = 'idle' | 'submitting' | 'pending' | 'processing' | 'completed' | 'failed';

export default function Playground() {
  const navigate = useNavigate();
  const [metadata, setMetadata] = useState(DEFAULT_METADATA);
  const [files, setFiles] = useState<File[]>([]);
  const [stage, setStage] = useState<Stage>('idle');
  const [jobId, setJobId] = useState('');
  const [jobData, setJobData] = useState<any>(null);
  const [error, setError] = useState('');
  const [log, setLog] = useState<string[]>([]);

  const appendLog = (line: string) => {
    setLog((prev) => [...prev, `[${new Date().toLocaleTimeString()}] ${line}`]);
  };

  const submit = async () => {
    if (!getApiKey()) {
      setError('Set your API key in the Dashboard first.');
      return;
    }

    let parsed: object;
    try { parsed = JSON.parse(metadata); }
    catch { setError('Metadata must be valid JSON.'); return; }

    setError('');
    setLog([]);
    setStage('submitting');
    const idempotencyKey = uuidv4();
    appendLog(`Submitting job with idempotency key: ${idempotencyKey}`);

    try {
      const result = await api.submitJob(parsed, files, idempotencyKey);
      setJobId(result.jobId);
      appendLog(`Job created: ${result.jobId} (status: ${result.status})`);
      appendLog('Polling for updates every 2s...');
      setStage('pending');
      pollJob(result.jobId);
    } catch (e: any) {
      setError(e.response?.data?.message ?? JSON.stringify(e.response?.data) ?? 'Submission failed');
      setStage('idle');
    }
  };

  const pollJob = (id: string) => {
    const interval = setInterval(async () => {
      try {
        const data = await api.getJob(id);
        setJobData(data);
        appendLog(`Status: ${data.status}`);

        if (data.status === 'completed' || data.status === 'failed') {
          clearInterval(interval);
          setStage(data.status);
          appendLog(data.status === 'completed' ? '✓ Job completed! Report ready.' : `✗ Job failed: ${data.errorMessage}`);
        }
      } catch {
        clearInterval(interval);
        setStage('failed');
        appendLog('Polling error.');
      }
    }, 2000);
  };

  const stageColors: Record<Stage, string> = {
    idle: 'var(--text-dim)', submitting: 'var(--warning)',
    pending: 'var(--pending)', processing: 'var(--warning)',
    completed: 'var(--success)', failed: 'var(--error)',
  };

  const stageLabel: Record<Stage, string> = {
    idle: 'Ready', submitting: 'Submitting…', pending: 'Pending',
    processing: 'Processing…', completed: 'Completed', failed: 'Failed',
  };

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h1>API Playground</h1>
        <p className="dim">Submit a test job and watch it move through the pipeline in real time.</p>
      </div>

      <div className="grid2">
        {/* Left: input form */}
        <div>
          <div className="card">
            <h2>Job Metadata</h2>
            <div className="field">
              <label>JSON Payload</label>
              <textarea
                value={metadata}
                onChange={(e) => setMetadata(e.target.value)}
                rows={12}
                style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}
                disabled={stage !== 'idle'}
              />
            </div>
            <div className="field">
              <label>Attachments (images or PDFs, up to 25 MB each)</label>
              <input
                type="file"
                multiple
                accept=".jpg,.jpeg,.png,.webp,.pdf"
                onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
                disabled={stage !== 'idle'}
              />
              {files.length > 0 && (
                <div style={{ marginTop: 6, display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                  {files.map((f) => <span key={f.name} className="tag">{f.name}</span>)}
                </div>
              )}
            </div>

            {error && <div className="alert error">{error}</div>}

            <button
              className="btn"
              onClick={submit}
              disabled={stage !== 'idle'}
              style={{ width: '100%' }}
            >
              {stage === 'idle' ? '▶ Submit Job' : <><span className="spinner" /> {stageLabel[stage]}</>}
            </button>
          </div>
        </div>

        {/* Right: live status */}
        <div>
          <div className="card" style={{ marginBottom: 16 }}>
            <h2>Pipeline Status</h2>
            {['pending', 'processing', 'completed'].map((s) => {
              const isCurrent = stage === s || (s === 'completed' && stage === 'failed');
              const isPast =
                (s === 'pending' && ['processing', 'completed', 'failed'].includes(stage)) ||
                (s === 'processing' && ['completed', 'failed'].includes(stage));
              const color =
                stage === 'failed' && s === 'completed' ? 'var(--error)'
                : isCurrent ? stageColors[stage as Stage]
                : isPast ? 'var(--success)'
                : 'var(--border)';

              return (
                <div key={s} style={{
                  display: 'flex', alignItems: 'center', gap: 12,
                  padding: '10px 0', borderBottom: s !== 'completed' ? '1px solid var(--border)' : 'none',
                }}>
                  <div style={{
                    width: 10, height: 10, borderRadius: '50%',
                    background: color, flexShrink: 0,
                  }} />
                  <span style={{ textTransform: 'capitalize', color: isPast ? 'var(--text)' : 'var(--text-dim)' }}>
                    {s}
                  </span>
                  {isCurrent && stage !== 'completed' && stage !== 'failed' && <span className="spinner" />}
                  {isCurrent && (stage === 'completed' || stage === 'failed') && (
                    <span style={{ color, fontSize: 12 }}>{stage === 'completed' ? '✓' : '✗'}</span>
                  )}
                </div>
              );
            })}
          </div>

          {jobId && (
            <div className="card" style={{ marginBottom: 16 }}>
              <div style={{ marginBottom: 8, color: 'var(--text-dim)', fontSize: 12 }}>Job ID</div>
              <span className="mono tag">{jobId}</span>
              {(stage === 'completed' || stage === 'failed') && (
                <div style={{ marginTop: 12 }}>
                  <button className="btn sm secondary" onClick={() => navigate(`/jobs/${jobId}`)}>
                    View Full Job →
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
              <h2 style={{ margin: 0 }}>Event Log</h2>
              {log.length > 0 && (
                <button className="btn sm secondary" onClick={() => { setStage('idle'); setLog([]); setJobId(''); setJobData(null); }}>
                  Reset
                </button>
              )}
            </div>
            {log.length === 0
              ? <p className="dim" style={{ fontSize: 12 }}>Events will appear here after submission.</p>
              : <pre style={{ maxHeight: 200, overflowY: 'auto' }}>{log.join('\n')}</pre>
            }
          </div>
        </div>
      </div>
    </div>
  );
}
