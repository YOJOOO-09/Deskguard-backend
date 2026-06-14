const ENDPOINTS = [
  { method: 'GET', path: '/api/health', desc: 'Service health & uptime' },
  { method: 'GET', path: '/api/desks', desc: 'All desks + live occupancy stats' },
  { method: 'GET', path: '/api/activity', desc: 'Recent activity log' },
  { method: 'POST', path: '/api/desks/:id/checkin', desc: 'Check in to a desk' },
  { method: 'POST', path: '/api/desks/:id/checkout', desc: 'End a session' },
  { method: 'POST', path: '/api/desks/:id/away', desc: 'Mark a desk away' },
  { method: 'POST', path: '/api/desks/:id/back', desc: 'Return from away' },
  { method: 'POST', path: '/api/desks/:id/claim', desc: 'Claim a reserved desk' },
  { method: 'GET', path: '/api/queue', desc: 'Virtual queue + your position' },
  { method: 'POST', path: '/api/queue/join', desc: 'Join the virtual queue' },
  { method: 'POST', path: '/api/queue/leave', desc: 'Leave the virtual queue' },
  { method: 'POST', path: '/api/group-booking/find', desc: 'Find a cluster of adjacent desks' },
  { method: 'POST', path: '/api/group-booking/reserve', desc: 'Reserve a cluster for a group' },
  { method: 'WS', path: '/ws', desc: 'Real-time desk & queue updates' },
];

export function landingPage() {
  const rows = ENDPOINTS.map(
    (e) => `
        <tr>
          <td><span class="method method-${e.method.toLowerCase()}">${e.method}</span></td>
          <td><code>${e.path}</code></td>
          <td>${e.desc}</td>
        </tr>`,
  ).join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>DeskGuard API</title>
  <style>
    :root {
      --canvas: #000000;
      --surface-card: #1a1a1a;
      --surface-soft: #0d0d0d;
      --hairline: #3c3c3c;
      --ink: #ffffff;
      --body: #bbbbbb;
      --muted: #7e7e7e;
      --primary: #1c69d4;
      --success: #0fa336;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
      background: var(--canvas);
      color: var(--ink);
      -webkit-font-smoothing: antialiased;
    }
    .m-stripe { background: linear-gradient(to right, #0066b1, #1c69d4, #e22718); height: 4px; }
    header {
      padding: 48px 24px 32px;
      max-width: 880px;
      margin: 0 auto;
    }
    .badge {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      border: 1px solid var(--success);
      background: rgba(15, 163, 54, 0.12);
      color: #4ade80;
      font-size: 12px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 1.5px;
      padding: 6px 12px;
    }
    .badge .dot {
      width: 8px; height: 8px; border-radius: 999px; background: var(--success);
    }
    h1 {
      font-size: 40px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 1px;
      margin: 20px 0 8px;
    }
    h1 span { color: var(--primary); }
    p.lead {
      color: var(--body);
      font-size: 16px;
      line-height: 1.6;
      max-width: 640px;
    }
    main { max-width: 880px; margin: 0 auto; padding: 0 24px 64px; }
    .section-title {
      text-transform: uppercase;
      letter-spacing: 1.5px;
      font-size: 12px;
      font-weight: 700;
      color: var(--muted);
      margin: 40px 0 12px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      border: 1px solid var(--hairline);
      background: var(--surface-card);
    }
    th, td {
      text-align: left;
      padding: 12px 16px;
      border-bottom: 1px solid var(--hairline);
      font-size: 14px;
    }
    th {
      text-transform: uppercase;
      letter-spacing: 1.5px;
      font-size: 11px;
      color: var(--muted);
      background: var(--surface-soft);
    }
    tr:last-child td { border-bottom: none; }
    code { color: #93c5fd; font-family: 'SF Mono', 'Fira Code', monospace; font-size: 13px; }
    td { color: var(--body); }
    .method {
      display: inline-block;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 1px;
      padding: 2px 8px;
      border: 1px solid var(--hairline);
      color: var(--ink);
    }
    .method-get { border-color: #0fa336; color: #4ade80; }
    .method-post { border-color: #1c69d4; color: #60a5fa; }
    .method-ws { border-color: #e22718; color: #f87171; }
    footer {
      max-width: 880px;
      margin: 0 auto;
      padding: 24px;
      color: var(--muted);
      font-size: 12px;
      border-top: 1px solid var(--hairline);
    }
  </style>
</head>
<body>
  <div class="m-stripe"></div>
  <header>
    <span class="badge"><span class="dot"></span> API Online</span>
    <h1>DESK<span>GUARD</span> API</h1>
    <p class="lead">
      Real-time backend powering DeskGuard's library seat-booking, virtual queue,
      and smart group-booking system. REST endpoints for desk lifecycle management
      plus a WebSocket channel for live occupancy and queue updates.
    </p>
  </header>
  <main>
    <div class="section-title">Endpoints</div>
    <table>
      <thead>
        <tr><th>Method</th><th>Path</th><th>Description</th></tr>
      </thead>
      <tbody>${rows}
      </tbody>
    </table>
  </main>
  <footer>DeskGuard &mdash; Library Seat Booking &amp; Anti-Hoarding System</footer>
</body>
</html>`;
}
