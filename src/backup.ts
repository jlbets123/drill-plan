import { KEY, SESSION_KEY, sanitizeState } from './state';
import { PROG_KEY, sanitizeProg } from './progression';
import { THEME_KEY, THEMES, migratePref } from './theme';
import { LANG_KEY, isLang } from './i18n';
import { PREFS_KEY, sanitizePrefs } from './cues';
import { LOG_KEY, sanitizeLog } from './log';

/**
 * Backup file: every drillplan.* setting in one JSON file. Import is strict: a wrong app/format, an unknown key,
 * a value of the wrong type or a file over 512 KB is rejected as a whole, and every value is rebuilt by the same
 * sanitizers used for localStorage (unknown fields dropped). The in-progress workout is not part of a backup.
 */
export const BACKUP_APP = 'drill-plan';
export const BACKUP_FORMAT = 1;
export const MAX_BACKUP_BYTES = 512 * 1024;
const JSON_KEYS = [KEY, PROG_KEY, PREFS_KEY, LOG_KEY] as const;
const STR_KEYS = [THEME_KEY, LANG_KEY] as const;
export const BACKUP_KEYS: string[] = [...JSON_KEYS, ...STR_KEYS];
/** Keys of features that were removed (e.g. calendar reminders). A backup holding one still imports; the field is ignored. */
const REMOVED_KEY = /^drillplan\.(reminders?|ics)(\.v\d+)?$/;

type Store = Pick<Storage, 'getItem'>;
type Data = Record<string, unknown>;
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const validTheme = (v: unknown) => typeof v === 'string' && ([...THEMES, 'system', 'light'] as string[]).includes(v);

export function makeBackup(store: Store, maxStep: number, now = new Date()): { app: string; format: number; exportedAt: string; data: Data } {
  const data: Data = {};
  const read = (k: string) => { try { return store.getItem(k); } catch { return null; } };
  const parse = (k: string) => { const r = read(k); if (r == null) return undefined; try { return JSON.parse(r); } catch { return undefined; } };
  const st = parse(KEY); if (st !== undefined) data[KEY] = sanitizeState(st, maxStep);
  const pr = parse(PROG_KEY); if (pr !== undefined) data[PROG_KEY] = sanitizeProg(pr);
  const pf = parse(PREFS_KEY); if (pf !== undefined) data[PREFS_KEY] = sanitizePrefs(pf);
  const lg0 = parse(LOG_KEY); if (lg0 !== undefined) data[LOG_KEY] = sanitizeLog(lg0);
  const th = read(THEME_KEY); if (th != null && validTheme(th)) data[THEME_KEY] = migratePref(th);
  const lg = read(LANG_KEY); if (isLang(lg)) data[LANG_KEY] = lg;
  return { app: BACKUP_APP, format: BACKUP_FORMAT, exportedAt: now.toISOString(), data };
}

export type ImportError = 'size' | 'json' | 'format' | 'keys' | 'content';
export type Parsed = { ok: true; exportedAt: string; values: Record<string, string> } | { ok: false; error: ImportError };

/** Validate a backup file's text. On success, `values` holds the exact strings to write for each key. */
export function parseBackup(text: string, maxStep: number): Parsed {
  if (typeof text !== 'string' || text.length > MAX_BACKUP_BYTES) return { ok: false, error: 'size' };
  let j: unknown;
  try { j = JSON.parse(text); } catch { return { ok: false, error: 'json' }; }
  if (!isObj(j) || Object.keys(j).some(k => !['app', 'format', 'exportedAt', 'data'].includes(k))) return { ok: false, error: 'format' };
  if (j.app !== BACKUP_APP || j.format !== BACKUP_FORMAT || typeof j.exportedAt !== 'string' || Number.isNaN(Date.parse(j.exportedAt)) || !isObj(j.data)) return { ok: false, error: 'format' };
  const d = j.data;
  if (Object.keys(d).some(k => !BACKUP_KEYS.includes(k) && !REMOVED_KEY.test(k)) || !(KEY in d)) return { ok: false, error: 'keys' };
  const values: Record<string, string> = {};
  // drillplan.v2 must look like app state (an object with answers); then it is rebuilt field by field.
  if (!isObj(d[KEY]) || !isObj(d[KEY].a)) return { ok: false, error: 'content' };
  values[KEY] = JSON.stringify(sanitizeState(d[KEY], maxStep));
  if (PROG_KEY in d) { const p = d[PROG_KEY]; if (!isObj(p) || p.version !== 1 || ('ladders' in p && !isObj(p.ladders))) return { ok: false, error: 'content' }; values[PROG_KEY] = JSON.stringify(sanitizeProg(p)); }
  if (PREFS_KEY in d) { if (!isObj(d[PREFS_KEY])) return { ok: false, error: 'content' }; values[PREFS_KEY] = JSON.stringify(sanitizePrefs(d[PREFS_KEY])); }
  // History / bests / tests / goals: must be a version-1 object with arrays where arrays belong; then rebuilt entry by entry.
  if (LOG_KEY in d) { const g = d[LOG_KEY]; if (!isObj(g) || g.version !== 1 || ['sessions', 'tests', 'goals'].some(k => k in g && !Array.isArray(g[k])) || ('pbs' in g && !isObj(g.pbs))) return { ok: false, error: 'content' }; values[LOG_KEY] = JSON.stringify(sanitizeLog(g)); }
  if (THEME_KEY in d) { if (!validTheme(d[THEME_KEY])) return { ok: false, error: 'content' }; values[THEME_KEY] = migratePref(d[THEME_KEY] as string); }
  if (LANG_KEY in d) { if (!isLang(d[LANG_KEY])) return { ok: false, error: 'content' }; values[LANG_KEY] = d[LANG_KEY] as string; }
  return { ok: true, exportedAt: new Date(Date.parse(j.exportedAt)).toISOString(), values };
}

/** Replace this device's data with a parsed backup. Keys missing from the backup (ladder progress) are cleared; theme/language are kept if absent. */
export function applyBackup(store: Pick<Storage, 'setItem' | 'removeItem'>, values: Record<string, string>): void {
  // A backup from before the history log: the log is cleared and rebuilt from the imported sessions and ladders on load.
  for (const k of [KEY, PROG_KEY, PREFS_KEY, LOG_KEY]) if (!(k in values)) store.removeItem(k);
  store.removeItem(SESSION_KEY);
  for (const [k, v] of Object.entries(values)) store.setItem(k, v);
}

/** File name with the local date (an evening export in the US must not show tomorrow's UTC date). */
export const localDate = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const backupFileName = (now = new Date()) => `drill-plan-backup-${localDate(now)}.json`;
