import { RANGES, convertUnits, hasWeights, measError, quizMeasuresOk, sanitizeMeasures } from '../src/measures';
import { generate, SCHEDULE_DEFAULTS, withScheduleDefaults, type Answers } from '../src/plan';
let fails = 0;
const eq = (n: string, a: unknown, b: unknown) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${n}${ok ? '' : ` — got ${JSON.stringify(a)}, want ${JSON.stringify(b)}`}`); };
const base: Answers = { goal: 'fit', age: '30-39', level: 'intermediate', place: 'home', days: 3, minutes: 20, focus: ['core'], units: 'imperial', height: null, weight: null, target: null };

eq('new quiz: measurements empty', [base.height, base.weight, base.target], [null, null, null]);
eq('empty measurements are allowed', quizMeasuresOk(base), true);
eq('metric height range 100–250', RANGES.metric.height, [100, 250]);
eq('metric weight range 30–300', RANGES.metric.weight, [30, 300]);
eq('cm 99 invalid', measError('height', 99, 'metric'), true);
eq('cm 100 valid', measError('height', 100, 'metric'), false);
eq('cm 250 valid', measError('height', 250, 'metric'), false);
eq('cm 251 invalid', measError('height', 251, 'metric'), true);
eq('kg 29 invalid', measError('weight', 29, 'metric'), true);
eq('kg 301 invalid', measError('target', 301, 'metric'), true);
eq('in 39 invalid', measError('height', 39, 'imperial'), true);
eq('in 70 valid', measError('height', 70, 'imperial'), false);
eq('lb 65 invalid', measError('weight', 65, 'imperial'), true);
eq('lb 185 valid', measError('weight', 185, 'imperial'), false);
eq('NaN (typed junk) is an error', measError('weight', NaN, 'metric'), true);
eq('one bad field blocks Build', quizMeasuresOk({ ...base, units: 'metric', height: 300 }), false);

const m = convertUnits({ ...base, height: 70, weight: null, target: 175 }, 'metric');
eq('unit switch converts filled values only (one decimal)', [m.units, m.height, m.weight, m.target], ['metric', 177.8, null, 79.4]);
const back = convertUnits(convertUnits({ ...base, height: null, weight: null, target: null }, 'metric'), 'imperial');
eq('unit switch on empty stays empty', [back.height, back.weight, back.target], [null, null, null]);

eq('saved 0 / junk -> empty', (() => { const s = sanitizeMeasures({ ...base, height: 0, weight: NaN, target: '170' as unknown as number }); return [s.height, s.weight, s.target]; })(), [null, null, null]);
eq('saved real values kept (editing)', (() => { const s = sanitizeMeasures({ ...base, height: 70, weight: 185, target: 175 }); return [s.height, s.weight, s.target]; })(), [70, 185, 175]);

eq('chart needs both weights', [hasWeights(base), hasWeights({ ...base, weight: 185 }), hasWeights({ ...base, weight: 185, target: 175 })], [false, false, true]);
if (fails) { console.log(`${fails} failed`); process.exit(1); }

// --- schedule (days/minutes) defaults
eq('skip schedule defaults are 3 days / 20 min', SCHEDULE_DEFAULTS, { days: 3, minutes: 20 });
const noSched: Answers = { ...base, days: null, minutes: null };
eq('withScheduleDefaults fills 3/20', [withScheduleDefaults(noSched).days, withScheduleDefaults(noSched).minutes], [3, 20]);
eq('withScheduleDefaults keeps chosen values', [withScheduleDefaults({ ...base, days: 5, minutes: 45 }).days, withScheduleDefaults({ ...base, days: 5, minutes: 45 }).minutes], [5, 45]);
const g0 = generate(noSched), g3 = generate({ ...base, days: 3, minutes: 20 });
eq('plan with unanswered schedule == plan with 3/20', JSON.stringify(g0) === JSON.stringify(g3), true);
eq('plan has 4 weeks x 3 days', g0.length, 12);
const nums = g0.flatMap(d => d.items.flatMap(i => [i.sets, i.reps, i.secs])).filter(v => v !== undefined);
eq('all sets/reps/secs are finite numbers', nums.length > 0 && nums.every(v => typeof v === 'number' && Number.isFinite(v)), true);
