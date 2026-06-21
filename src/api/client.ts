import axios from 'axios';

const BASE = 'http://localhost:3000';

export function getApiKey(): string {
  return localStorage.getItem('api_key') ?? '';
}

export function setApiKey(key: string) {
  localStorage.setItem('api_key', key);
}

const client = axios.create({ baseURL: BASE });

client.interceptors.request.use((config) => {
  const key = getApiKey();
  if (key) config.headers['X-Api-Key'] = key;
  return config;
});

export const api = {
  // Partners
  register: (name: string, callbackUrl: string) =>
    client.post('/v1/partners/register', { name, callbackUrl }).then((r) => r.data),

  me: () => client.get('/v1/partners/me').then((r) => r.data),

  // Jobs
  listJobs: () => client.get('/v1/jobs').then((r) => r.data),

  getJob: (id: string) => client.get(`/v1/jobs/${id}`).then((r) => r.data),

  submitJob: (metadata: object, files: File[], idempotencyKey: string) => {
    const form = new FormData();
    form.append('metadata', JSON.stringify(metadata));
    files.forEach((f) => form.append('files', f));
    return client.post('/v1/jobs', form, {
      headers: { 'Idempotency-Key': idempotencyKey },
    }).then((r) => r.data);
  },

  getDownloadLink: (jobId: string) =>
    client.get(`/v1/jobs/${jobId}/download`).then((r) => r.data),

  redeliver: (jobId: string) =>
    client.post(`/v1/jobs/${jobId}/redeliver`).then((r) => r.data),
};
