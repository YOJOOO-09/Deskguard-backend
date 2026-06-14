# DeskGuard Backend

Real-time API and WebSocket server for **DeskGuard** — a library seat-booking system
with a virtual "Next in Line" queue and smart group-booking for adjacent desks.

Built with Express, `ws`, and an in-memory store (no database required for the demo).

## Features

- Desk lifecycle: check in, check out, mark away/back, claim a reserved desk
- Virtual queue: join/leave, position tracking, "desk ready" push notifications
- Smart group booking: BFS-based search for clusters of adjacent free desks
- Background sweep: auto-releases abandoned ("away" too long) desks and expired reservations
- Live updates over WebSocket (`/ws`) for desks and queue state
- Landing page at `/` and health check at `/api/health`

## Local development

```bash
npm install
npm run dev
```

The server listens on `http://localhost:4000` by default (set `PORT` to change it).
The WebSocket endpoint is available at `ws://localhost:4000/ws`.

## Configuration

Copy `.env.example` to `.env` and adjust as needed:

| Variable      | Description                                                              | Default |
| ------------- | ------------------------------------------------------------------------ | ------- |
| `PORT`        | Port to listen on                                                         | `4000`  |
| `CORS_ORIGIN` | Comma-separated list of allowed origins (e.g. your Vercel frontend URL)   | `*`     |

## Deploying

This server uses a persistent WebSocket connection, in-memory state, and a
`setInterval` background sweep — it needs a **long-running Node process**, so it
is **not** compatible with Vercel serverless functions. Deploy it to a platform
that runs a persistent server instead:

### Render (recommended)

1. Push this repo to GitHub.
2. In Render, click **New > Web Service** and connect the repo (the included
   `render.yaml` blueprint pre-fills the build/start commands).
3. Set the `CORS_ORIGIN` environment variable to your deployed frontend URL
   (e.g. `https://deskguard.vercel.app`).
4. Deploy. Render provides the `PORT` env var automatically.

### Railway

1. Push this repo to GitHub and create a new Railway project from it.
2. Railway auto-detects `npm start`. Set `CORS_ORIGIN` in the project's variables.
3. Deploy — Railway provides a public URL and sets `PORT` automatically.

After deploying, update the frontend's `VITE_API_URL` / `VITE_WS_URL` to point at
the deployed backend URL (see the frontend README).
