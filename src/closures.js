// Part-day office closures (Kieran, Dec 2026: "on Christmas Eve and New
// Year's Eve we close at 1:00"). A closure from /office-hours/closed-dates
// is { date, reason } for a whole day, plus start_time / end_time ("HH:MM")
// when only part of the day is closed. The API's lib/closures.js has the
// same rules: an in-office session wholly inside the closed hours is closed
// (H / Z, no note); one that only partly overlaps stays a normal session but
// is flagged on the schedule so the office fixes it.

const toMins = (t) => { const [h, m] = String(t).split(':').map(Number); return h * 60 + (m || 0); };

export const isPartialClosure = (c) => !!(c && c.start_time && c.end_time);

// "13:00" -> "1:00 PM"
export function clockText(t) {
  const m = toMins(t);
  const h = Math.floor(m / 60);
  return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}

// "1:00 PM – 6:00 PM"
export const closureHoursText = (c) => `${clockText(c.start_time)} – ${clockText(c.end_time)}`;

// The closed hours in minutes, or null for a whole day.
export const closureRange = (c) => (isPartialClosure(c) ? [toMins(c.start_time), toMins(c.end_time)] : null);

// How a closure touches a session from startMin to endMin: 'closed',
// 'partly' or null. (Whether the session is in the office is the caller's.)
export function closureOverlap(c, startMin, endMin) {
  if (!c) return null;
  const r = closureRange(c);
  if (!r) return 'closed';
  if (startMin >= r[0] && endMin <= r[1]) return 'closed';
  return startMin < r[1] && r[0] < endMin ? 'partly' : null;
}

// The conflict line for a 'closed' conflict ({ a, closed, partly }).
export function closedConflictText(name, timeText, c) {
  const why = c.closed.reason && c.closed.reason !== 'Office closed' ? ` (${c.closed.reason})` : '';
  if (!isPartialClosure(c.closed)) return `${name} is scheduled at ${timeText} on a day the office is closed${why}`;
  const hours = closureHoursText(c.closed);
  return c.partly
    ? `${name} at ${timeText} runs into the office's closed hours, ${hours}${why}`
    : `${name} is scheduled at ${timeText} while the office is closed, ${hours}${why}`;
}
