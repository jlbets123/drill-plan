import { RefObject, useEffect, useRef } from 'react';

/** Trap Tab inside `box` while mounted, close on Escape, and give focus back to the opener on unmount. */
export function useFocusTrap(box: RefObject<HTMLElement>, onEscape: () => void): void {
  const esc = useRef(onEscape); esc.current = onEscape;
  // Captured while rendering: by the time effects run, an autoFocus button inside the box already holds focus.
  const openerRef = useRef<Element | null>(null); if (openerRef.current === null && typeof document !== 'undefined') openerRef.current = document.activeElement;
  useEffect(() => {
    const opener = openerRef.current;
    const onKey = (e: KeyboardEvent) => {
      const el = box.current; if (!el) return;
      // A nested dialog (e.g. a confirmation) handles its own keys.
      if (el.querySelector('[role="dialog"]') || (document.activeElement && !el.contains(document.activeElement) && document.activeElement.closest('[role="dialog"]'))) return;
      if (e.key === 'Escape') { e.preventDefault(); esc.current(); return; }
      if (e.key !== 'Tab') return;
      const f = [...el.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),input:not([disabled]),[tabindex]:not([tabindex="-1"])')].filter(x => x.offsetParent !== null || x === document.activeElement);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1], cur = document.activeElement;
      if (e.shiftKey && (cur === first || !el.contains(cur))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (cur === last || !el.contains(cur))) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); if (opener instanceof HTMLElement && opener.isConnected) opener.focus(); };
  }, [box]);
}
