const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

export function startOfDay(at: number): number {
  const d = new Date(at);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function formatClock(at: number): string {
  return new Date(at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

/** "just now", "45 s ago", "12 min ago", "3 h ago", then a clock time. */
export function formatAgo(at: number, now: number): string {
  const diff = Math.max(0, now - at);
  if (diff < 5_000) return 'just now';
  if (diff < MINUTE) return `${Math.floor(diff / 1000)} s ago`;
  if (diff < HOUR) return `${Math.floor(diff / MINUTE)} min ago`;
  if (diff < 12 * HOUR) return `${Math.floor(diff / HOUR)} h ago`;
  return formatClock(at);
}

/** "for 40 s", "for 6 min", "for 2 h". */
export function formatDuration(ms: number): string {
  const safe = Math.max(0, ms);
  if (safe < MINUTE) return `${Math.max(1, Math.floor(safe / 1000))} s`;
  if (safe < HOUR) return `${Math.floor(safe / MINUTE)} min`;
  return `${Math.floor(safe / HOUR)} h`;
}

export function formatDayLabel(dayStart: number, now: number): string {
  const today = startOfDay(now);
  const yesterday = startOfDay(today - 1);
  if (dayStart === today) return 'Today';
  if (dayStart === yesterday) return 'Yesterday';
  return new Date(dayStart).toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' });
}
