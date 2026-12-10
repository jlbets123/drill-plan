import { useEffect, useRef, useState } from 'react';
import { useI18n } from './useI18n';
import { makeIcs, validTime } from './ics';
import { CLIP_IDS, canSaveOffline, clipBytes, clipFormat, countSaved, downloadAll } from './offline';

const download = (name: string, text: string, type: string) => {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a'); a.href = url; a.download = name; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
const uid = () => { try { return crypto.randomUUID(); } catch { return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`; } };

/** Calendar reminders: pick weekdays and a time, get a .ics file for any calendar app. Nothing is stored or sent. */
export function Reminders({ minutes }: { minutes: number }) {
  const { t, locale } = useI18n();
  const [days, setDays] = useState<number[]>([]);
  const [time, setTime] = useState('');
  const [msg, setMsg] = useState('');
  // Monday-first weekday names in the app language (2 Jan 2023 was a Monday).
  const names = Array.from({ length: 7 }, (_, i) => new Date(2023, 0, 2 + i).toLocaleDateString(locale, { weekday: 'short' }));
  const long = Array.from({ length: 7 }, (_, i) => new Date(2023, 0, 2 + i).toLocaleDateString(locale, { weekday: 'long' }));
  const ready = days.length > 0 && validTime(time);
  return <section aria-labelledby="rem-h"><h2 id="rem-h">{t('rem.h')}</h2>
    <p className="tiny muted left">{t('rem.p')}</p>
    <div className="chips" role="group" aria-label={t('rem.days')}>{names.map((n, i) => <button key={i} aria-pressed={days.includes(i)} aria-label={long[i]} className={'chip' + (days.includes(i) ? ' on' : '')} onClick={() => setDays(d => d.includes(i) ? d.filter(x => x !== i) : [...d, i])}>{n}</button>)}</div>
    <label className="duefield" htmlFor="rem-time">{t('rem.time')}<input id="rem-time" type="time" value={time} onChange={e => setTime(e.target.value)} /></label>
    <button className="ghost" disabled={!ready} onClick={() => {
      const text = makeIcs({ days, time, minutes, title: t('rem.title'), body: t('rem.body'), alarm: t('rem.alarm'), url: new URL(import.meta.env.BASE_URL, location.origin).href, uid: uid() });
      download('drill-plan-reminders.ics', text, 'text/calendar'); setMsg(t('rem.done'));
    }}>{t('rem.btn')}</button>
    {msg && <p className="note" role="status">{msg}</p>}
  </section>;
}

/** "Download all demos" for offline use, with a size estimate and a progress bar. */
export function OfflineDemos() {
  const { t, num } = useI18n();
  const fmt = clipFormat(); const total = CLIP_IDS.length; const mb = clipBytes(fmt) / 1048576;
  const [saved, setSaved] = useState<number | null>(null);
  const [prog, setProg] = useState<number | null>(null);
  const [msg, setMsg] = useState('');
  const abort = useRef<AbortController | null>(null);
  const can = canSaveOffline();
  useEffect(() => { let live = true; countSaved(fmt).then(n => { if (live) setSaved(n); }).catch(() => undefined); return () => { live = false; abort.current?.abort(); }; }, [fmt]);
  const all = saved === total;
  return <section aria-labelledby="off-h"><h2 id="off-h">{t('off.h')}</h2>
    <p className="tiny muted left">{t('set.offline')}</p>
    <p className="tiny muted left">{all ? t('off.all', { n: total }) : t('off.status', { a: saved ?? 0, n: total, mb: num(mb, 1) })}</p>
    {prog != null && <div className="progress" role="progressbar" aria-label={t('off.h')} aria-valuemin={0} aria-valuemax={total} aria-valuenow={prog}><div style={{ width: `${(prog / total) * 100}%` }} /></div>}
    {!can ? <p className="note">{t('off.notReady')}</p>
      : <button className="ghost" disabled={prog != null || all} onClick={async () => {
        setMsg(''); setProg(0); abort.current = new AbortController();
        const r = await downloadAll(fmt, d => setProg(d), abort.current.signal);
        const n = await countSaved(fmt).catch(() => saved ?? 0); setSaved(n); setProg(null);
        setMsg(r.failed ? t('off.failed', { n: r.failed }) : t('off.done'));
      }}>{prog != null ? t('off.busy', { a: prog, n: total }) : t('off.btn', { mb: num(mb, 1) })}</button>}
    {msg && <p className="note" role="status">{msg}</p>}
  </section>;
}
