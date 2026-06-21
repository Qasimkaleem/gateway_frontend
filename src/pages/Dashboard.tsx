import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api, getApiKey, setApiKey } from '../api/client';

function StatusBadge({ status }: { status: string }) {
  return <span className={`badge ${status}`}>{status}</span>;
}

function ApiKeyPanel() {
  const [key, setKey] = useState(getApiKey());
  const [regForm, setRegForm] = useState({ name: '', callbackUrl: '' });
  const [regResult, setRegResult] = useState<any>(null);
  const [regError, setRegError] = useState('');

  const profileQ = useQuery({
    queryKey: ['me'],
    queryFn: api.me,
    enabled: !!key,
    retry: false,
  });

  const save = () => {
    setApiKey(key);
    window.location.reload();
  };

  const register = async () => {
    try {
      const result = await api.register(regForm.name, regForm.callbackUrl);
      setRegResult(result);
      setRegError('');
    } catch (e: any) {
      setRegError(e.response?.data?.message ?? 'Registration failed');
    }
  };

  return (
    <div className="card">
      <h2>API Access</h2>
      {profileQ.data && (
        <div className="alert success" style={{ marginBottom: 16 }}>
          ✓ Authenticated as <strong>{profileQ.data.name}</strong> ({profileQ.data.id})
        </div>
      )}
      <div className="field">
        <label>API Key</label>
        <div className="api-key-box">
          <input
            type="password"
            value={key}
            onChange={(e) => setKey(e.target.value)}
            placeholder="Enter your API key..."
            style={{ border: 'none', background: 'transparent', padding: 0 }}
          />
          <button className="btn sm" onClick={save}>Save</button>
        </div>
      </div>

      <details style={{ marginTop: 16 }}>
        <summary style={{ cursor: 'pointer', color: 'var(--text-dim)', fontSize: 12 }}>
          Register a new partner
        </summary>
        <div style={{ marginTop: 12 }}>
          <div className="grid2">
            <div className="field">
              <label>Partner Name</label>
              <input value={regForm.name} onChange={(e) => setRegForm({ ...regForm, name: e.target.value })} placeholder="Acme Insurance" />
            </div>
            <div className="field">
              <label>Callback URL</label>
              <input value={regForm.callbackUrl} onChange={(e) => setRegForm({ ...regForm, callbackUrl: e.target.value })} placeholder="https://yourapp.com/webhook" />
            </div>
          </div>
          <button className="btn sm" onClick={register}>Register</button>
          {regError && <div className="alert error" style={{ marginTop: 10 }}>{regError}</div>}
          {regResult && (
            <div className="alert success" style={{ marginTop: 10 }}>
              <div>Partner registered! Save this API key (shown once):</div>
              <pre style={{ marginTop: 8, background: 'transparent', border: 'none', padding: 0 }}>{regResult.apiKey}</pre>
            </div>
          )}
        </div>
      </details>
    </div>
  );
}

export default function Dashboard() {
  const jobsQ = useQuery({
    queryKey: ['jobs'],
    queryFn: api.listJobs,
    refetchInterval: 3000,
    enabled: !!getApiKey(),
  });

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h1>Developer Console</h1>
        <p className="dim">Monitor and manage your integration jobs.</p>
      </div>

      <ApiKeyPanel />

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h2 style={{ margin: 0 }}>Jobs</h2>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            {jobsQ.isFetching && <span className="spinner" />}
            <Link to="/playground">
              <button className="btn sm">+ Submit Test Job</button>
            </Link>
          </div>
        </div>

        {!getApiKey() ? (
          <p className="dim">Enter your API key above to view jobs.</p>
        ) : jobsQ.isLoading ? (
          <p className="dim">Loading jobs...</p>
        ) : jobsQ.error ? (
          <div className="alert error">Failed to load jobs. Check your API key.</div>
        ) : jobsQ.data?.length === 0 ? (
          <p className="dim">No jobs yet. Submit one from the Playground.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Job ID</th>
                <th>Status</th>
                <th>Created</th>
                <th>Updated</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {jobsQ.data?.map((job: any) => (
                <tr key={job.id}>
                  <td><span className="mono tag">{job.id.slice(0, 8)}…</span></td>
                  <td><StatusBadge status={job.status} /></td>
                  <td className="dim">{new Date(job.createdAt).toLocaleString()}</td>
                  <td className="dim">{new Date(job.updatedAt).toLocaleString()}</td>
                  <td>
                    <Link to={`/jobs/${job.id}`} className="link">View →</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
