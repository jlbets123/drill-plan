import { htmlLangOf, localeOf, DICT, EN, ES, Key, LANG_KEY, detectLang, readLang, saveLang, translate, translateN, Lang } from '../src/i18n';
import { ES_DRILLS, ES_SOURCES, ES_STEPS } from '../src/content';
import { LIB } from '../src/data';
import { LADDERS } from '../src/ladders';
import { SVG_DEMOS } from '../src/demos';
import { placementTests } from '../src/placement';
import { CAT_KEYS, TITLE_KEYS, VIEW_KEYS, exTextFor, nameForId } from '../src/localize';

let fails = 0;
const eq = (name: string, a: unknown, b: unknown) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok ? '' : ` — got ${JSON.stringify(a)}, want ${JSON.stringify(b)}`}`); };
const vars = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort();

// --- dictionaries: no missing keys either way, no empty strings, same {placeholders}
const en = Object.keys(EN) as Key[], es = Object.keys(ES) as Key[];
eq('every en key has an es key', en.filter(k => !(k in ES)), []);
eq('every es key has an en key', es.filter(k => !(k in EN)), []);
eq('no empty strings', en.filter(k => !EN[k].trim() || !ES[k].trim()), []);
eq('same {placeholders} in en and es', en.filter(k => JSON.stringify(vars(EN[k])) !== JSON.stringify(vars(ES[k]))), []);
eq('plural keys come in one/other pairs (en)', en.filter(k => k.endsWith('.one') && !(`${k.slice(0, -4)}.other` in EN)), []);
eq('plural keys come in one/other pairs (es)', es.filter(k => k.endsWith('.other') && !(`${k.slice(0, -6)}.one` in ES)), []);
eq('es differs from en for most keys (it is really translated)', en.filter(k => EN[k] === ES[k]).length < en.length * 0.12, true);

// --- drill / ladder content: every id translated, nothing orphaned
const steps = Object.values(LADDERS).flatMap(l => l.steps);
eq('every drill has a Spanish name and how', LIB.filter(e => !ES_DRILLS[e.id]?.name || !ES_DRILLS[e.id]?.how).map(e => e.id), []);
eq('every ladder step has a Spanish name and how', steps.filter(s => !ES_STEPS[s.id]?.name || !ES_STEPS[s.id]?.how).map(s => s.id), []);
eq('no orphan drill translations', Object.keys(ES_DRILLS).filter(id => !LIB.some(e => e.id === id)), []);
eq('no orphan step translations', Object.keys(ES_STEPS).filter(id => !steps.some(s => s.id === id)), []);
eq('every drill source label is translated', [...new Set(LIB.map(e => e.source))].filter(s => !ES_SOURCES[s]), []);
eq('Spanish how-to text is not the English text', [...LIB.filter(e => ES_DRILLS[e.id].how === e.how).map(e => e.id), ...steps.filter(s => ES_STEPS[s.id].how === s.how).map(s => s.id)], []);
eq('every ladder id has a name key', Object.keys(LADDERS).filter(id => !(`ladder.${id}` in EN)), []);
eq('every category has a key', Object.values(CAT_KEYS).filter(k => !(k in EN)), []);
eq('every plan title has a key', Object.values(TITLE_KEYS).filter(k => !(k in EN)), []);
eq('plan title keys cover the generated titles', Object.keys(TITLE_KEYS).sort(), ['Conditioning Drill', 'Core & Stability', 'Endurance Ladder', 'Strength Circuit']);
const views = [...new Set(Object.values(SVG_DEMOS).map(d => d.view).filter(Boolean))] as string[];
eq('every drawn-demo caption is translated', views.filter(v => !VIEW_KEYS[v]), []);
eq('caption keys exist', Object.values(VIEW_KEYS).filter(k => !(k in EN)), []);
const ptKeys = [...placementTests(true, 0), ...placementTests(false, 5)].map(t => t.key);
eq('every placement test has name/cue/how keys', ptKeys.flatMap(k => (['name', 'cue', 'how'] as const).map(f => `pt.${k}.${f}`)).filter(k => !(k in EN)), []);
eq('dynamic key families exist', [...['today', 'library', 'progress', 'settings'].map(t => `nav.${t}`), ...['chest', 'arms', 'back', 'core', 'legs', 'cardio'].map(f => `focus.${f}`),
  ...['beginner', 'intermediate', 'advanced'].map(l => `lvl.${l}`), ...['white', 'slate', 'dark', 'sand', 'system'].map(t => `theme.${t}`), ...['rate.easy', 'rate.right', 'rate.hard', 'rate.easyD', 'rate.rightD', 'rate.hardD']].filter(k => !(k in EN)), []);

// --- language detection
eq('es-MX -> es', detectLang('es-MX'), 'es');
eq('es -> es', detectLang('es'), 'es');
eq('es-419 -> es', detectLang('es-419'), 'es');
eq('ES_us uppercase/underscore -> es', detectLang('ES_us'), 'es');
eq('en-US -> en', detectLang('en-US'), 'en');
eq('fr-FR falls back to en', detectLang('fr-FR'), 'en');
eq('first supported of the list wins (fr, es)', detectLang(['fr-FR', 'es-ES', 'en']), 'es');
eq('first supported of the list wins (en, es)', detectLang(['en-GB', 'es']), 'en');
eq('missing navigator -> en', detectLang(undefined), 'en');

eq('html lang for Spanish is es-ES', htmlLangOf('es'), 'es-ES');
eq('html lang for English is en', htmlLangOf('en'), 'en');
eq('date/number locale for Spanish is es-ES', localeOf('es'), 'es-ES');
// --- persistence: the toggle saves under drillplan.lang and nothing else
const mem = () => { const m = new Map<string, string>(); const writes: string[] = []; return { m, writes, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { writes.push(k); m.set(k, v); } }; };
const st = mem();
st.m.set('drillplan.v2', '{"stage":"app"}'); st.m.set('drillplan.prog.v1', '{"enabled":true}');
eq('first load follows the browser (es)', readLang(st, 'es-MX'), 'es');
eq('first load follows the browser (en)', readLang(st, 'en-US'), 'en');
saveLang(st, 'es');
eq('saved under drillplan.lang', [LANG_KEY, st.m.get(LANG_KEY)], ['drillplan.lang', 'es']);
eq('saved choice beats the browser language', readLang(st, 'en-US'), 'es');
saveLang(st, 'en');
eq('switching back persists', readLang(st, 'es-MX'), 'en');
eq('only drillplan.lang was written', [...new Set(st.writes)], ['drillplan.lang']);
eq('progress keys untouched by a language switch', [st.m.get('drillplan.v2'), st.m.get('drillplan.prog.v1')], ['{"stage":"app"}', '{"enabled":true}']);
st.m.set(LANG_KEY, 'klingon');
eq('invalid stored value is ignored', readLang(st, 'es-MX'), 'es');
eq('storage that throws does not crash', readLang({ getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('denied'); } }, 'es'), 'es');
saveLang({ getItem: () => null, setItem: () => { throw new Error('denied'); } }, 'es'); eq('saveLang swallows storage errors', true, true);
eq('null storage -> detect', readLang(null, 'es'), 'es');

// --- "Reset everything" removes only the progress keys (drillplan.v2, drillplan.prog.v1), so the language choice survives and the onboarding toggle shows it
const st3 = mem();
st3.m.set('drillplan.v2', 'x'); st3.m.set('drillplan.prog.v1', 'y'); st3.m.set('drillplan.theme', 'dark'); saveLang(st3, 'es');
for (const k of ['drillplan.v2', 'drillplan.prog.v1']) st3.m.delete(k); // what Settings > "Reset everything" removes
eq('reset everything keeps the saved language', readLang(st3, 'en-US'), 'es');
eq('reset everything keeps the theme', st3.m.get('drillplan.theme'), 'dark');

// --- translate / plurals / localized content
eq('placeholder fill', translate('en', 'res.week', { w: 3 }), 'Week 3');
eq('placeholder fill es', translate('es', 'res.week', { w: 3 }), 'Semana 3');
eq('plural one (en)', translateN('en', 'n.days', 1), '1 day');
eq('plural other (en)', translateN('en', 'n.days', 3), '3 days');
eq('plural one (es)', translateN('es', 'n.days', 1), '1 día');
eq('plural other (es)', translateN('es', 'n.days', 4), '4 días');
eq('plural zero is "other"', translateN('es', 'today.drills', 0), '0 ejercicios');
eq('ids are language independent', exTextFor('es', LIB[0]).name === LIB[0].name, false);
eq('en returns the source text', exTextFor('en', LIB[0]), { name: LIB[0].name, source: LIB[0].source, how: LIB[0].how });
const prog = { id: 'push_incline', name: 'Incline Push-Up', cat: 'strength' as const, source: 'Push ladder · step 2/8', focus: [], level: 2 as const, how: 'x.', prog: { ladder: 'push', i: 2, n: 8, tempo: false } };
eq('ladder item source is localized', exTextFor('es', prog).source, 'Escalera de Empuje · paso 2/8');
eq('ladder item source en', exTextFor('en', prog).source, 'Push ladder · step 2/8');
eq('tempo note appended in es', exTextFor('es', { ...prog, prog: { ...prog.prog, tempo: true } }).how.includes('sesiones de puente'), true);
eq('nameForId finds a drill', nameForId('es', 'burpee'), 'Burpee');
eq('nameForId finds a step', nameForId('es', 'bar_pullup'), 'Dominada');
eq('required fitness terms', ['sentadilla', 'flexi', 'plancha', 'zancada', 'dominada'].filter(w => !Object.values(DICT.es).concat(Object.values(ES_DRILLS).map(d => d.name), Object.values(ES_STEPS).map(d => d.name)).join(' ').toLowerCase().includes(w)), []);
const langs: Lang[] = ['en', 'es'];
eq('translate never returns an unreplaced key', langs.flatMap(l => en.filter(k => translate(l, k) === k)), []);


// --- Castilian (Spain) wording: Latin-American terms and the old feature name must not come back
const esAll = [...Object.values(ES), ...Object.values(ES_DRILLS).flatMap(d => [d.name, d.how]), ...Object.values(ES_STEPS).flatMap(d => [d.name, d.how]), ...Object.values(ES_SOURCES)];
const L = '\\p{L}';
const banned = new RegExp(`(?<!${L})(remero|jal[oó]n\\w*|jal(?:a|ar|as|e|es|ando)|piso|manijas?|barandal|trabad[oa]|ingres\\w*|agreg\\w*|sost[eé]n|ampárate|ustedes|meta|promedio|cuarto pequeño|barraca|párate|tempo|video|modo progresi[oó]n|modo progreso)(?!${L})`, 'iu');
eq('no Latin-American terms or "modo progresión" in Spanish text', esAll.map(t => t.replace(/\{\w+\}/g, '')).filter(t => banned.test(t)), []);
eq('feature is called "entrenamiento progresivo"', ['offer.b', 'offer.btn', 'ps.h', 'title.prog'].filter(k => !/entrenamiento progresivo/i.test(ES[k as Key])), []);

console.log(fails ? `\n${fails} FAILED` : '\nall i18n tests passed');
process.exit(fails ? 1 : 0);
