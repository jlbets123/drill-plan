import { createContext, useContext } from 'react';
import { Key, Lang, Vars, translateN } from './i18n';
import type { Cat, Ex } from './data';
import type { LadderId, Step } from './ladders';
import type { Day } from './plan';

type PluralArg = Parameters<typeof translateN>[1];
export interface I18n {
  lang: Lang; setLang: (l: Lang) => void; locale: string | undefined;
  t: (key: Key, v?: Vars) => string; tn: (base: PluralArg, n: number, v?: Vars) => string;
  ex: (e: Ex) => { name: string; source: string; how: string };
  step: (s: Step) => { name: string; how: string };
  nameOf: (id: string, fallback?: string) => string;
  ladderName: (id: LadderId) => string; cat: (c: Cat) => string; view: (v: string) => string;
  dayTitle: (d: Pick<Day, 'title' | 'ladders'>) => string;
  date: (ms: number | Date, o?: Intl.DateTimeFormatOptions) => string; dateTime: (ms: number) => string; num: (n: number, digits?: number) => string;
  upper: (s: string) => string;
}

export const Ctx = createContext<I18n | null>(null);


export function useI18n(): I18n {
  const v = useContext(Ctx);
  if (!v) throw new Error('useI18n must be used inside <LangProvider>');
  return v;
}
