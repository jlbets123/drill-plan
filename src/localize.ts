import { Key, Lang, translate } from './i18n';
import { ES_DRILLS, ES_SOURCES, ES_STEPS } from './content';
import { Cat, Ex, exById } from './data';
import { STEP_BY_ID, Step } from './ladders';

export const TITLE_KEYS: Record<string, Key> = { 'Strength Circuit': 'title.strength', 'Conditioning Drill': 'title.conditioning', 'Core & Stability': 'title.core', 'Endurance Ladder': 'title.endurance' };
export const CAT_KEYS: Record<Cat, Key> = { prep: 'cat.prep', conditioning: 'cat.conditioning', core: 'cat.core', stability: 'cat.stability', recovery: 'cat.recovery', strength: 'cat.strength' };
export const VIEW_KEYS: Record<string, Key> = { 'Front view': 'view.front', 'Knees swing to one side, then the other': 'view.twist', 'Seen from the head end': 'view.head', 'One leg, other leg straight out': 'view.pistol', 'Seen from the front': 'view.archer' };

/** Localized display text for a drill / ladder step. Falls back to English when a translation is missing. */
export function exTextFor(lang: Lang, ex: Pick<Ex, 'id' | 'name' | 'source' | 'how' | 'prog'>): { name: string; source: string; how: string } {
  if (lang === 'en') return { name: ex.name, source: ex.source, how: ex.how };
  const c = ex.prog ? ES_STEPS[ex.id] : ES_DRILLS[ex.id];
  const name = c?.name ?? ex.name;
  if (ex.prog) {
    return { name, source: translate(lang, 'ladder.src', { name: translate(lang, `ladder.${ex.prog.ladder}` as Key), i: ex.prog.i, n: ex.prog.n }),
      how: (c?.how ?? ex.how) + (ex.prog.tempo ? translate(lang, 'ladder.tempoHow') : '') };
  }
  return { name, source: ES_SOURCES[ex.source] ?? ex.source, how: c?.how ?? ex.how };
}
export const stepTextFor = (lang: Lang, s: Step) => (lang === 'en' ? { name: s.name, how: s.how } : { name: ES_STEPS[s.id]?.name ?? s.name, how: ES_STEPS[s.id]?.how ?? s.how });
export const nameForId = (lang: Lang, id: string, fallback = ''): string => {
  const step = STEP_BY_ID[id]; if (step) return stepTextFor(lang, step).name;
  const ex = exById(id); return ex ? exTextFor(lang, ex).name : fallback;
};

