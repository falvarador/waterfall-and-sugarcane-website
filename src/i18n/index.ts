import es from './es';
import en from './en';

const dictionaries = { es, en };
export type Locale = keyof typeof dictionaries;
export const useTranslations = (lang: Locale) => dictionaries[lang];
export function localePath(path: string, lang: Locale) {
  const route = path.replace(/^\/en(?=\/|$)/, '') || '/';
  return lang === 'es' ? route : '/en' + route;
}
