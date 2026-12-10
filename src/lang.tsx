import { ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import { Key, Lang, Vars, htmlLangOf, localeOf, readLang, saveLang, translate, translateN } from './i18n';
import { CAT_KEYS, TITLE_KEYS, VIEW_KEYS, exTextFor, nameForId, stepTextFor } from './localize';
import { Ctx, I18n } from './useI18n';

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => readLang(typeof localStorage === 'undefined' ? null : localStorage, typeof navigator === 'undefined' ? null : (navigator.languages?.length ? navigator.languages : navigator.language)));
  useEffect(() => { document.documentElement.lang = htmlLangOf(lang); }, [lang]);
  const setLang = useCallback((l: Lang) => { saveLang(typeof localStorage === 'undefined' ? null : localStorage, l); setLangState(l); }, []);
  const value = useMemo<I18n>(() => {
    const locale = localeOf(lang);
    const t = (key: Key, v?: Vars) => translate(lang, key, v);
    return {
      lang, setLang, locale, t, tn: (b, n, v) => translateN(lang, b, n, v),
      ex: e => exTextFor(lang, e), step: s => stepTextFor(lang, s), nameOf: (id, f) => nameForId(lang, id, f),
      ladderName: id => t(`ladder.${id}` as Key), cat: c => t(CAT_KEYS[c]), view: v => (VIEW_KEYS[v] ? t(VIEW_KEYS[v]) : v),
      dayTitle: d => d.ladders ? t('title.prog', { ladders: d.ladders.map(l => t(`ladder.${l}` as Key)).join(' · ') }) : TITLE_KEYS[d.title] ? t(TITLE_KEYS[d.title]) : d.title,
      date: (ms, o) => new Date(ms).toLocaleDateString(locale, o), dateTime: ms => new Date(ms).toLocaleString(locale),
      num: (n, digits = 0) => n.toLocaleString(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits }),
      upper: s => s, // minimal design: kickers are sentence case now (kept as a hook so callers stay unchanged)
    };
  }, [lang, setLang]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

