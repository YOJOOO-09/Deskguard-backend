import { QUEUE_HOLD_SECONDS } from './config.js';
import { logActivity, queue } from './data.js';
import { broadcastQueue, sendToStudent } from './ws.js';

/**
 * Hand a freshly-freed desk to the first person in the virtual queue,
 * placing a time-limited hold on it. Returns true if the desk was reserved.
 */
export function reserveForNextInQueue(desk) {
  if (queue.length === 0) return false;

  const next = queue.shift();
  desk.status = 'reserved';
  desk.reservedFor = { studentId: next.studentId, name: next.name };
  desk.reservedUntil = new Date(Date.now() + QUEUE_HOLD_SECONDS * 1000).toISOString();

  logActivity('System', `Reserved for ${next.name} (queue)`, desk.id);
  broadcastQueue();
  sendToStudent(next.studentId, 'desk_ready', {
    deskId: desk.id,
    floor: desk.floor,
    section: desk.section,
    holdSeconds: QUEUE_HOLD_SECONDS,
    reservedUntil: desk.reservedUntil,
  });

  return true;
}

/**
 * Free up a desk entirely — give it to the next queued student if any,
 * otherwise mark it available for anyone.
 */
export function releaseDesk(desk, { toQueue = false } = {}) {
  desk.occupant = null;
  desk.checkInTime = null;
  desk.awaySince = null;
  desk.groupId = null;

  if (toQueue && reserveForNextInQueue(desk)) return;

  desk.status = 'available';
  desk.reservedFor = null;
  desk.reservedUntil = null;
}

export function queuePosition(studentId) {
  const idx = queue.findIndex((q) => q.studentId === studentId);
  return idx === -1 ? null : idx + 1;
}
