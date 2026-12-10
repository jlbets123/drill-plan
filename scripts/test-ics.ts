// Calendar reminders (.ics): structure, recurrence, escaping, folding, first occurrence, bad input.
import { makeIcs, icsText, fold, validTime } from '../src/ics';
let fails = 0;
const eq = (n: string, a: unknown, b: unknown) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${n}${ok ? '' : ` — got ${JSON.stringify(a)}, want ${JSON.stringify(b)}`}`); };
const base = { minutes: 20, title: 'Drill Plan workout', body: 'Time, today; go\\now', alarm: 'In 10 min', url: 'https://jlbets123.github.io/drill-plan/', uid: 'abc' };
const now = new Date(2026, 11, 9, 20, 0); // Wed 9 Dec 2026, 20:00 local
const ics = makeIcs({ ...base, days: [4, 0, 2, 2], time: '18:30', now });
const lines = ics.split('\r\n');
eq('CRLF line endings, ends with CRLF', ics.endsWith('\r\n') && !/[^\r]\n/.test(ics), true);
eq('calendar wrapper', [lines[0], lines[lines.length - 2]], ['BEGIN:VCALENDAR', 'END:VCALENDAR']);
eq('weekly on Mon, Wed, Fri', lines.find(l => l.startsWith('RRULE')), 'RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR');
eq('first occurrence: Fri 11 Dec 18:30 (Wed 18:30 already passed)', lines.find(l => l.startsWith('DTSTART')), 'DTSTART:20261211T183000');
eq('today counts if the time is still ahead', makeIcs({ ...base, days: [2], time: '21:15', now }).includes('DTSTART:20261209T211500'), true);
eq('10-minute alarm', ics.includes('TRIGGER:-PT10M') && ics.includes('BEGIN:VALARM'), true);
eq('duration from minutes', ics.includes('DURATION:PT20M'), true);
eq('text escaped', icsText('a,b;c\\d\ne'), 'a\\,b\\;c\\\\d\\ne');
eq('description escaped', ics.includes('DESCRIPTION:Time\\, today\\; go\\\\now'), true);
const long = fold('DESCRIPTION:' + 'ñ'.repeat(80));
eq('folded to <= 75 octets', long.split('\r\n').every(l => new TextEncoder().encode(l).length <= 75), true);
eq('fold keeps text', long.split('\r\n ').join(''), 'DESCRIPTION:' + 'ñ'.repeat(80));
eq('time validation', [validTime('07:05'), validTime('24:00'), validTime('7:5'), validTime('')], [true, false, false, false]);
let threw = 0; for (const bad of [{ days: [], time: '07:00' }, { days: [9], time: '07:00' }, { days: [1], time: 'x' }]) { try { makeIcs({ ...base, ...bad, now }); } catch { threw++; } }
eq('bad input rejected', threw, 3);
if (fails) { console.log(`\n${fails} FAILED`); process.exit(1); } else console.log('\nall ics tests passed');
