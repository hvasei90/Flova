import { Language } from '../types/flowtask';
import { en, type TranslationDict } from './en';
import { fa } from './fa';

export type { TranslationDict };

export function getTranslations(lang: Language): TranslationDict {
  return lang === 'fa' ? fa : en;
}

export function formatTemplate(template: string, vars: Record<string, string | number>): string {
  let out = template;
  for (const [key, val] of Object.entries(vars)) {
    out = out.replaceAll(`{${key}}`, String(val));
  }
  return out;
}
