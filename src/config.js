export const FLOORS = ['Ground Floor', 'First Floor', 'Second Floor'];
export const SECTIONS = ['Reading Hall', 'Quiet Zone', 'Group Study', 'Computer Lab'];
export const DESKS_PER_SECTION = 6;

// Tuned short for demo purposes so the cron sweep + queue flow is visible quickly.
export const AWAY_TO_ABANDONED_SECONDS = 25;
export const QUEUE_HOLD_SECONDS = 90;
export const SWEEP_INTERVAL_MS = 5000;

export const PORT = process.env.PORT || 4000;

// Comma-separated list of allowed origins for CORS, e.g. "https://deskguard.vercel.app".
// Falls back to "*" (allow all) when unset, which is fine for demos.
export const CORS_ORIGINS = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map((o) => o.trim())
  : '*';
