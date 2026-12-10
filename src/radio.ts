import type { KeyboardEvent } from 'react';

/** Arrow-key handling for a `role=radiogroup` (roving tabindex): Left/Up and Right/Down move and select, Home/End jump. */
export function radioKeys(e: KeyboardEvent<HTMLElement>): void {
  const k = e.key; if (!['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End'].includes(k)) return;
  const rs = [...e.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]:not([disabled])')]; if (!rs.length) return;
  const cur = rs.indexOf(document.activeElement as HTMLElement); const fwd = k === 'ArrowRight' || k === 'ArrowDown';
  const n = k === 'Home' ? 0 : k === 'End' ? rs.length - 1 : (cur + (fwd ? 1 : -1) + rs.length) % rs.length;
  e.preventDefault(); rs[n].focus(); rs[n].click();
}
/** tabIndex for a radio: the checked one (or the first when none is checked) is the only tab stop. */
export const radioTab = (checked: boolean, i: number, anyChecked: boolean): 0 | -1 => (checked || (!anyChecked && i === 0) ? 0 : -1);
