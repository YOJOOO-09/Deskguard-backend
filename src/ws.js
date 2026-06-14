import { WebSocketServer } from 'ws';
import { desks, queue } from './data.js';

// Map<WebSocket, studentId>
const clients = new Map();

export function setupWebSocket(server) {
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws, req) => {
    const url = new URL(req.url, 'http://localhost');
    const studentId = url.searchParams.get('studentId') || null;
    clients.set(ws, studentId);

    // Send initial snapshot
    ws.send(JSON.stringify({ type: 'init', desks, queue }));

    ws.on('close', () => clients.delete(ws));
    ws.on('error', () => clients.delete(ws));
  });

  return wss;
}

export function broadcast(type, payload) {
  const message = JSON.stringify({ type, ...payload });
  for (const client of clients.keys()) {
    if (client.readyState === 1) client.send(message);
  }
}

export function sendToStudent(studentId, type, payload) {
  const message = JSON.stringify({ type, ...payload });
  for (const [client, id] of clients.entries()) {
    if (id === studentId && client.readyState === 1) client.send(message);
  }
}

export function broadcastDesks() {
  broadcast('desks_update', { desks });
}

export function broadcastQueue() {
  broadcast('queue_update', { queue });
}
