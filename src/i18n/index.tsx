import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react';
import type { Lang, Text } from '../engine/types';
import { en, type DictKey } from './en';
import { hi } from './hi';

const dicts: Record<Lang, Record<string, string>> = { en, hi };

/** Translate a key. A var value starting with "$" is itself a key to translate. */
export function translate(lang: Lang, key: string, vars?: Record<string, string | number>): string {
  let s = dicts[lang][key] ?? dicts.en[key] ?? key;
  if (vars) {
    s = s.replace(/\{(\w+)\}/g, (_, name: string) => {
      const v = vars[name];
      if (v === undefined) return `{${name}}`;
      if (typeof v === 'string' && v.startsWith('$')) return translate(lang, v.slice(1));
      return String(v);
    });
  }
  return s;
}

interface I18n {
  lang: Lang;
  t: (key: DictKey | (string & {}), vars?: Record<string, string | number>) => string;
  /** translate a Text object produced by a question generator */
  tx: (text: Text) => string;
}

const Ctx = createContext<I18n | null>(null);

export function I18nProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  const t = useCallback<I18n['t']>((key, vars) => translate(lang, key, vars), [lang]);
  const tx = useCallback<I18n['tx']>((text) => translate(lang, text.key, text.vars), [lang]);
  const value = useMemo(() => ({ lang, t, tx }), [lang, t, tx]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n(): I18n {
  const v = useContext(Ctx);
  if (!v) throw new Error('useI18n must be used inside I18nProvider');
  return v;
}
