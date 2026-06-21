# Integration Gateway — Frontend

React developer console for the Integration Gateway platform. Lets partners register, manage API keys, monitor jobs, download reports, and test the full pipeline interactively.

---

## Tech Stack

| Package | Purpose |
|---|---|
| `react` + `react-dom` | UI framework |
| `react-router-dom` | Client-side routing |
| `@tanstack/react-query` | Server state, caching, auto-polling |
| `axios` | HTTP client |
| `vite` | Build tool and dev server |
| `typescript` | Type safety |

---

## Project Structure

```
frontend/
├── src/
│   ├── main.tsx                # React root, router setup, QueryClient
│   ├── index.css               # Dark theme design system (CSS variables)
│   ├── api/
│   │   └── client.ts           # Axios client, API key storage, all API calls
│   └── pages/
│       ├── Dashboard.tsx       # Job list (live polling) + partner registration + API key
│       ├── JobDetail.tsx       # Single job view, download link, webhook redeliver
│       └── Playground.tsx      # Submit test job with live event log
├── index.html
├── vite.config.ts
├── tsconfig.json
├── .env
├── .env.example
└── package.json
```

---

## Setup

### Prerequisites
- Node.js 18+
- Backend running on port 3000 (see [backend README](../backend/README.md))

### Install and run

```bash
npm install
npm run dev
```

Open **http://localhost:5173** in your browser.

---

## Environment Variables

The frontend reads from a `.env` file in the `frontend/` folder.

`.env` (already included):
```env
VITE_API_URL=http://localhost:3000
```

> Vite only exposes variables that start with `VITE_` to the browser.
> If your backend runs on a different port, change this value and restart `npm run dev`.

---

## Pages

### Dashboard (`/`)

The main page. Has two steps:

**Step 1 — Register a Partner**
- Enter a name and a callback URL for webhooks
- For local testing use `http://localhost:3000/webhook/receive` as the callback URL
- Click **Register Partner**
- Your API key appears once — copy it immediately

**Step 2 — Enter Your API Key**
- Paste the key from Step 1
- Click **Save & Connect**
- The page confirms authentication with ✓ Authenticated as [name]

Once authenticated, the jobs table appears below and polls for updates every 3 seconds automatically.

---

### Job Detail (`/jobs/:id`)

Shows full details for a single job:
- Current status with live updates while pending or processing
- Submitted metadata
- Number of attachments
- **Get Download Link** button — generates a signed 1-hour link to the PDF report
- **Re-trigger Webhook** button — re-queues webhook delivery for completed jobs

---

### Playground (`/playground`)

Interactive job submission with a live event log:

1. Edit the metadata JSON (pre-filled with a sample)
2. Optionally attach image or PDF files
3. Click **▶ Submit Job**
4. Watch the event log update in real time: `pending → processing → completed`
5. After completion, click **View Full Job →** to see the report

---

## How the API Key Works

The API key is stored in the browser's `localStorage` under the key `api_key`.

Every request automatically includes it as a header:
```
X-Api-Key: <your_api_key>
```

This is handled transparently by the Axios interceptor in `src/api/client.ts`. You enter the key once on the Dashboard and it persists across page reloads.

**To switch partners:** Register a new partner in Step 1, then paste the new key in Step 2 and click Save & Connect.

**To clear your key:** Open browser DevTools → Application → Local Storage → delete the `api_key` entry.

---

## How Webhooks Work (for local testing)

When you register a partner with:
```
callbackUrl: http://localhost:3000/webhook/receive
```

The backend delivers completed job webhooks back to itself. You will see them printed in the **backend terminal** like this:

```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📬 WEBHOOK RECEIVED
   Event:     job.completed
   Job ID:    abc-123
   Status:    completed
   Download:  http://localhost:3000/v1/jobs/abc-123/download
   Signature: a3f9c1b2... (present ✓)
   ✓ Processed successfully
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

No external server or tunnelling tool (like ngrok) is needed during development.

---

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start dev server at http://localhost:5173 |
| `npm run build` | Build for production into `dist/` |
| `npm run preview` | Preview the production build locally |

---

## Common Issues

**Blank page / nothing loads**
Make sure the backend is running first: `cd backend && npm run start:dev`

**"Failed to load jobs" or 401 error**
- Check your API key is saved (F12 → Application → Local Storage → `api_key`)
- Make sure there are no extra spaces in the key
- Try registering a new partner to get a fresh key

**CORS error in browser console**
- Confirm the backend's `FRONTEND_URL` env var matches `http://localhost:5173`
- Restart the backend after changing `.env`

**Jobs stuck on pending**
- The backend worker runs in the same process as the API
- Check the backend terminal for error messages
- Confirm Redis is running: `redis-cli ping` should return `PONG`
# gateway_frontend
