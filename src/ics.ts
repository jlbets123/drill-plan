/**
 * Calendar reminders as a local .ics file (RFC 5545): one weekly repeating event on the chosen weekdays and time,
 * with a 10-minute alert. Generated on the device; nothing is sent anywhere and no calendar account is needed.
 */
export const WEEKDAYS = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'] as const; // index 0 = Monday
export interface IcsInput { days: number[]; time: string; minutes: number; title: string; body: string; alarm: string; url: string; uid: string; now?: Date }

/** Escape TEXT values: backslash, semicolon, comma and newlines. */
export const icsText = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
/** Fold content lines longer than 75 octets (UTF-8), continuing with a space. */
export function fold(line: string): string {
  const enc = new TextEncoder(); const out: string[] = []; let cur = ''; let n = 0;
  for (const ch of line) { const b = enc.encode(ch).length; if (n + b > (out.length ? 74 : 75)) { out.push(cur); cur = ''; n = 0; } cur += ch; n += b; }
  out.push(cur); return out.join('\r\n ');
}
const pad = (n: number) => String(n).padStart(2, '0');
const stamp = (d: Date) => `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;
export const validTime = (t: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t);

export function makeIcs(o: IcsInput): string {
  const days = [...new Set(o.days.filter(d => Number.isInteger(d) && d >= 0 && d <= 6))].sort();
  if (!days.length || !validTime(o.time)) throw new Error('days and time are required');
  const now = o.now ?? new Date(); const [h, m] = o.time.split(':').map(Number);
  // First occurrence: the next chosen weekday (today counts if the time hasn't passed), in floating local time.
  const start = new Date(now); start.setHours(h, m, 0, 0);
  for (let i = 0; i < 8; i++) { const wd = (start.getDay() + 6) % 7; if (days.includes(wd) && start > now) break; start.setDate(start.getDate() + 1); start.setHours(h, m, 0, 0); }
  const local = `${start.getFullYear()}${pad(start.getMonth() + 1)}${pad(start.getDate())}T${pad(h)}${pad(m)}00`;
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Drill Plan//Reminders//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT', `UID:${o.uid}@drill-plan`, `DTSTAMP:${stamp(now)}`, `DTSTART:${local}`, `DURATION:PT${Math.max(5, Math.min(180, Math.round(o.minutes)))}M`,
    `RRULE:FREQ=WEEKLY;BYDAY=${days.map(d => WEEKDAYS[d]).join(',')}`, `SUMMARY:${icsText(o.title)}`, `DESCRIPTION:${icsText(o.body)}`, `URL:${o.url}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsText(o.alarm)}`, 'TRIGGER:-PT10M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'];
  return lines.map(fold).join('\r\n') + '\r\n';
}
