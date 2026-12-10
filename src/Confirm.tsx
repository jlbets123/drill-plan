import { useEffect, useId, useRef, type ReactNode } from 'react';
import { useI18n } from './useI18n';

/**
 * Small in-app confirmation for destructive actions (not window.confirm).
 * Cancel is focused first; Escape and a tap on the backdrop cancel. Focus is trapped inside the dialog
 * and returns to the button that opened it when it closes.
 */
export function Confirm({ title, body, onConfirm, onCancel, okLabel, danger = true }: { title: string; body: ReactNode; onConfirm: () => void; onCancel: () => void; okLabel?: string; danger?: boolean }) {
  const { t } = useI18n();
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const cancelBtn = useRef<HTMLButtonElement>(null);
  const cancelRef = useRef(onCancel); cancelRef.current = onCancel;

  useEffect(() => {
    const opener = document.activeElement;
    cancelBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cancelRef.current(); return; }
      if (e.key !== 'Tab' || !box.current) return;
      const f = [...box.current.querySelectorAll<HTMLElement>('button:not([disabled])')];
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1], cur = document.activeElement;
      if (e.shiftKey && (cur === first || !box.current.contains(cur))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (cur === last || !box.current.contains(cur))) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey, true);
    const prevOverflow = document.body.style.overflow; document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey, true);
      document.body.style.overflow = prevOverflow;
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
    };
  }, []);

  return <div className="cbackdrop" onPointerDown={e => { if (e.target === e.currentTarget) onCancel(); }}>
    <div className="cdialog" role="dialog" aria-modal="true" aria-labelledby={`${id}-t`} aria-describedby={`${id}-b`} ref={box}>
      <h2 id={`${id}-t`}>{title}</h2>
      <p id={`${id}-b`} className="muted">{body}</p>
      <div className="cacts">
        <button ref={cancelBtn} className="ghost" onClick={onCancel}>{t('confirm.cancel')}</button>
        <button className={danger ? 'ghost danger solid' : 'ghost solid primary'} onClick={onConfirm}>{okLabel ?? t('confirm.delete')}</button>
      </div>
    </div>
  </div>;
}
