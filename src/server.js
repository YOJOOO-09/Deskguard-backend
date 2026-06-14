import http from 'http';
import express from 'express';
import cors from 'cors';
import { nanoid } from 'nanoid';

import { AWAY_TO_ABANDONED_SECONDS, CORS_ORIGINS, PORT, SWEEP_INTERVAL_MS } from './config.js';
import { activityLog, desks, findDesk, getDeskStats, logActivity, queue } from './data.js';
import { findBestCluster } from './cluster.js';
import { queuePosition, releaseDesk, reserveForNextInQueue } from './queue.js';
import { broadcastDesks, broadcastQueue, setupWebSocket } from './ws.js';
import { landingPage } from './landing.js';

const START_TIME = Date.now();

const app = express();
app.use(cors({ origin: CORS_ORIGINS }));
app.use(express.json());

// ---- Landing / health -------------------------------------------------------

app.get('/', (req, res) => {
  res.type('html').send(landingPage());
});

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    uptimeSeconds: Math.floor((Date.now() - START_TIME) / 1000),
    desks: desks.length,
    queueLength: queue.length,
  });
});

// ---- Desks ----------------------------------------------------------------

app.get('/api/desks', (req, res) => {
  res.json({ desks, stats: getDeskStats() });
});

app.get('/api/activity', (req, res) => {
  res.json({ activity: activityLog.slice(0, 30) });
});

app.post('/api/desks/:id/checkin', (req, res) => {
  const desk = findDesk(req.params.id);
  if (!desk) return res.status(404).json({ error: 'Desk not found' });
  if (desk.status !== 'available') return res.status(409).json({ error: 'Desk is not available' });

  const { studentId, name } = req.body;
  desk.status = 'occupied';
  desk.occupant = { studentId, name };
  desk.checkInTime = new Date().toISOString();

  logActivity(name ?? studentId, 'Checked in', desk.id);
  broadcastDesks();
  res.json({ desk });
});

app.post('/api/desks/:id/checkout', (req, res) => {
  const desk = findDesk(req.params.id);
  if (!desk) return res.status(404).json({ error: 'Desk not found' });

  const occupantName = desk.occupant?.name ?? 'Student';
  releaseDesk(desk);

  logActivity(occupantName, 'Ended session', desk.id);
  broadcastDesks();
  res.json({ desk });
});

app.post('/api/desks/:id/away', (req, res) => {
  const desk = findDesk(req.params.id);
  if (!desk) return res.status(404).json({ error: 'Desk not found' });
  if (desk.status !== 'occupied') return res.status(409).json({ error: 'Desk is not occupied' });

  desk.status = 'away';
  desk.awaySince = new Date().toISOString();

  logActivity(desk.occupant?.name ?? 'Student', 'Marked away', desk.id);
  broadcastDesks();
  res.json({ desk });
});

app.post('/api/desks/:id/back', (req, res) => {
  const desk = findDesk(req.params.id);
  if (!desk) return res.status(404).json({ error: 'Desk not found' });
  if (desk.status !== 'away') return res.status(409).json({ error: 'Desk is not marked away' });

  desk.status = 'occupied';
  desk.awaySince = null;

  logActivity(desk.occupant?.name ?? 'Student', 'Returned', desk.id);
  broadcastDesks();
  res.json({ desk });
});

// Scan-to-claim a desk that the queue system reserved for this student
app.post('/api/desks/:id/claim', (req, res) => {
  const desk = findDesk(req.params.id);
  if (!desk) return res.status(404).json({ error: 'Desk not found' });
  if (desk.status !== 'reserved') return res.status(409).json({ error: 'Desk is not reserved' });

  const { studentId, name } = req.body;
  if (desk.reservedFor?.studentId !== studentId) {
    return res.status(403).json({ error: 'This desk is reserved for someone else' });
  }
  if (new Date(desk.reservedUntil).getTime() < Date.now()) {
    return res.status(410).json({ error: 'Reservation has expired' });
  }

  desk.status = 'occupied';
  desk.occupant = { studentId, name: name ?? desk.reservedFor.name };
  desk.checkInTime = new Date().toISOString();
  desk.reservedFor = null;
  desk.reservedUntil = null;

  logActivity(desk.occupant.name, 'Claimed reserved desk', desk.id);
  broadcastDesks();
  res.json({ desk });
});

// ---- Virtual queue ("Next in Line") ---------------------------------------

app.get('/api/queue', (req, res) => {
  const { studentId } = req.query;
  res.json({ queue, position: studentId ? queuePosition(studentId) : null });
});

app.post('/api/queue/join', (req, res) => {
  const { studentId, name } = req.body;
  if (!studentId || !name) return res.status(400).json({ error: 'studentId and name are required' });

  if (!queue.some((q) => q.studentId === studentId)) {
    queue.push({ studentId, name, joinedAt: new Date().toISOString() });
    logActivity(name, 'Joined virtual queue', null);
    broadcastQueue();
  }

  res.json({ queue, position: queuePosition(studentId) });
});

app.post('/api/queue/leave', (req, res) => {
  const { studentId } = req.body;
  const idx = queue.findIndex((q) => q.studentId === studentId);
  if (idx !== -1) {
    const [removed] = queue.splice(idx, 1);
    logActivity(removed.name, 'Left virtual queue', null);
    broadcastQueue();
  }
  res.json({ queue });
});

// ---- Smart group booking ----------------------------------------------------

app.post('/api/group-booking/find', (req, res) => {
  const { count, floorIndex } = req.body;
  const n = Number(count);
  if (!Number.isInteger(n) || n < 1 || n > 12) {
    return res.status(400).json({ error: 'count must be an integer between 1 and 12' });
  }

  const result = findBestCluster(n, floorIndex ?? null);
  if (!result) {
    return res.status(404).json({ error: 'No adjacent cluster of that size is currently available' });
  }
  res.json(result);
});

app.post('/api/group-booking/reserve', (req, res) => {
  const { deskIds, members } = req.body;
  if (!Array.isArray(deskIds) || deskIds.length === 0) {
    return res.status(400).json({ error: 'deskIds is required' });
  }

  const targetDesks = deskIds.map((id) => findDesk(id));
  if (targetDesks.some((d) => !d || d.status !== 'available')) {
    return res.status(409).json({ error: 'One or more desks are no longer available' });
  }

  const groupId = nanoid(8);
  const now = new Date().toISOString();
  const memberList = Array.isArray(members) && members.length > 0 ? members : [{ name: 'Group member' }];

  targetDesks.forEach((desk, i) => {
    const member = memberList[i % memberList.length];
    desk.status = 'occupied';
    desk.occupant = { studentId: member.studentId ?? `GRP-${groupId}-${i}`, name: member.name };
    desk.checkInTime = now;
    desk.groupId = groupId;
  });

  logActivity(memberList[0].name, `Group check-in (${targetDesks.length} desks)`, deskIds.join(', '));
  broadcastDesks();
  res.json({ desks: targetDesks, groupId });
});

// ---- Cron sweep: reclaim abandoned desks & expire reservations -------------

function sweep() {
  const now = Date.now();
  let changed = false;

  desks.forEach((desk) => {
    if (desk.status === 'away' && desk.awaySince) {
      const idleMs = now - new Date(desk.awaySince).getTime();
      if (idleMs > AWAY_TO_ABANDONED_SECONDS * 1000) {
        releaseDesk(desk, { toQueue: true });
        logActivity(
          'System',
          desk.status === 'reserved' ? 'Auto-released (abandoned) → queue' : 'Auto-released (abandoned)',
          desk.id,
        );
        changed = true;
      }
    } else if (desk.status === 'reserved' && desk.reservedUntil) {
      if (now > new Date(desk.reservedUntil).getTime()) {
        const expiredFor = desk.reservedFor?.name ?? 'previous student';
        desk.reservedFor = null;
        desk.reservedUntil = null;
        if (!reserveForNextInQueue(desk)) {
          desk.status = 'available';
        }
        logActivity('System', `Hold expired for ${expiredFor} → desk recycled`, desk.id);
        changed = true;
      }
    }
  });

  if (changed) broadcastDesks();
}

setInterval(sweep, SWEEP_INTERVAL_MS);

// ---- Boot -------------------------------------------------------------------

const server = http.createServer(app);
setupWebSocket(server);

server.listen(PORT, () => {
  console.log(`DeskGuard backend listening on http://localhost:${PORT}`);
  console.log(`WebSocket available at ws://localhost:${PORT}/ws`);
});
