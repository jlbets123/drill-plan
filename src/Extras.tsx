import { useEffect, useRef, useState } from 'react';
import { useI18n } from './useI18n';
import { exById } from './data';
import { CLIP_IDS, canSaveOffline, clipBytes, clipFormat, countSaved, downloadAll } from './offline';

/** "Download all demos" for offline use, with a size estimate and a progress bar. */
export function OfflineDemos() {
  const { t, num } = useI18n();
  const fmt = clipFormat(); const total = CLIP_IDS.length; const ex = CLIP_IDS.filter(id => !!exById(id)).length; const st = total - ex; const mb = clipBytes(fmt) / 1048576;
  const [saved, setSaved] = useState<number | null>(null);
  const [prog, setProg] = useState<number | null>(null);
  const [msg, setMsg] = useState('');
  const abort = useRef<AbortController | null>(null);
  const can = canSaveOffline();
  useEffect(() => { let live = true; countSaved(fmt).then(n => { if (live) setSaved(n); }).catch(() => undefined); return () => { live = false; abort.current?.abort(); }; }, [fmt]);
  const all = saved === total;
  return <section aria-labelledby="off-h"><h2 id="off-h">{t('off.h')}</h2>
    <p className="tiny muted left">{t('set.offline')}</p>
    <p className="tiny muted left">{all ? t('off.all', { n: total, ex, st }) : t('off.status', { a: saved ?? 0, n: total, ex, st, mb: num(mb, 1) })}</p>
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
