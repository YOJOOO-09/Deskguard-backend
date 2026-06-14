import { DESKS_PER_SECTION, FLOORS, SECTIONS } from './config.js';

const STUDENT_NAMES = [
  'Aarav Sharma', 'Priya Patel', 'Rohan Mehta', 'Ananya Iyer', 'Vikram Rao',
  'Sneha Gupta', 'Karan Malhotra', 'Ishita Singh', 'Aditya Kumar', 'Neha Reddy',
  'Arjun Nair', 'Diya Verma', 'Siddharth Joshi', 'Pooja Desai', 'Rahul Kapoor',
];

function seededRandom(seed) {
  let value = seed;
  return () => {
    value = (value * 9301 + 49297) % 233280;
    return value / 233280;
  };
}

function buildDesks() {
  const rand = seededRandom(42);
  const desks = [];
  let counter = 1;

  FLOORS.forEach((floor, floorIndex) => {
    SECTIONS.forEach((section, row) => {
      for (let col = 0; col < DESKS_PER_SECTION; col += 1) {
        const id = `D${String(counter).padStart(2, '0')}`;
        const roll = rand();
        let status = 'available';
        if (roll < 0.35) status = 'occupied';
        else if (roll < 0.48) status = 'away';

        const desk = {
          id,
          floor,
          floorIndex,
          section,
          row,
          col,
          status,
          hasPower: rand() > 0.3,
          hasMonitor: rand() > 0.7,
          occupant: null,
          checkInTime: null,
          awaySince: null,
          reservedFor: null,
          reservedUntil: null,
          groupId: null,
        };

        if (status === 'occupied' || status === 'away') {
          const studentIdx = Math.floor(rand() * STUDENT_NAMES.length);
          const minsAgo = Math.floor(rand() * 40) + 1;
          desk.occupant = {
            name: STUDENT_NAMES[studentIdx],
            studentId: `STU${1000 + counter}`,
          };
          desk.checkInTime = new Date(Date.now() - minsAgo * 60000).toISOString();
        }

        if (status === 'away') {
          // Stagger awaySince so a couple of desks are close to the abandon threshold
          const secsAgo = Math.floor(rand() * 20);
          desk.awaySince = new Date(Date.now() - secsAgo * 1000).toISOString();
        }

        desks.push(desk);
        counter += 1;
      }
    });
  });

  return desks;
}

export const desks = buildDesks();

export const queue = []; // { studentId, name, joinedAt }

export const activityLog = [];

export function logActivity(user, action, desk) {
  activityLog.unshift({
    id: activityLog.length + 1,
    user,
    action,
    desk,
    time: new Date().toISOString(),
  });
  if (activityLog.length > 100) activityLog.pop();
}

export function getDeskStats() {
  return {
    total: desks.length,
    available: desks.filter((d) => d.status === 'available').length,
    occupied: desks.filter((d) => d.status === 'occupied').length,
    away: desks.filter((d) => d.status === 'away').length,
    reserved: desks.filter((d) => d.status === 'reserved').length,
  };
}

export function findDesk(id) {
  return desks.find((d) => d.id === id);
}
