import { EN } from './en';
import { ZH } from './zh';
import type { Locale, TranslationDict } from './types';

export { ZH } from './zh';
export { EN } from './en';
export type {
  Locale,
  TranslationDict,
  LocalizedText,
  CharacterText,
  DangerText,
  AchievementText,
  UiStrings,
  StatText,
} from './types';

export function getTranslations(locale: Locale): TranslationDict {
  return locale === 'en' ? EN : ZH;
}
