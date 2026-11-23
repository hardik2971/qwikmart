'use client';

/**
 * Loads the languages and website texts managed in the admin panel (Admin → Languages):
 *  - languages/{code}: { name, is_rtl, is_default, status }  → the language pickers and text direction
 *  - translations/{code}_website: { data: { key: text } }     → texts for that language (fall back to English)
 * Both collections are publicly readable (firestore.rules). In offline demo mode nothing is loaded and the
 * built-in English / Arabic / Hindi texts are used.
 */
import { collection, doc, getDoc, getDocs } from 'firebase/firestore';
import { isUsingMock } from './api';
import { fb, FIREBASE_CONFIGURED } from './firebase';
import { useI18nStore, type LanguageOption } from './i18n';

const enabled = () => typeof window !== 'undefined' && FIREBASE_CONFIGURED && !isUsingMock();
const requested = new Set<string>();
let languagesPromise: Promise<LanguageOption[]> | null = null;

/** Active admin languages, default language first (cached for the page lifetime). */
export function loadLanguages(): Promise<LanguageOption[]> {
  if (!enabled()) return Promise.resolve([]);
  languagesPromise ??= getDocs(collection(fb().db, 'languages'))
    .then((snap) => {
      const list = snap.docs
        .filter((d) => d.get('status') === 'active' || d.get('status') === true)
        .sort((a, b) => Number(!!b.get('is_default')) - Number(!!a.get('is_default')) || a.id.localeCompare(b.id))
        .map((d) => ({ code: d.id, name: String(d.get('name') || d.id), rtl: !!d.get('is_rtl') }));
      useI18nStore.setState({ languages: list });
      return list;
    })
    .catch(() => {
      languagesPromise = null; // retry on the next call
      return [];
    });
  return languagesPromise;
}

/** Website texts of one language (translations/{code}_website); loaded once per language. */
export async function loadTranslations(code: string): Promise<void> {
  if (!enabled() || !code || requested.has(code)) return;
  requested.add(code);
  try {
    const snap = await getDoc(doc(fb().db, 'translations', `${code}_website`));
    const data = (snap.exists() ? snap.get('data') : null) as Record<string, unknown> | null;
    if (!data || typeof data !== 'object') return;
    const dict = Object.fromEntries(Object.entries(data).filter(([, v]) => typeof v === 'string' && v.trim() !== '')) as Record<string, string>;
    useI18nStore.setState((s) => ({ remote: { ...s.remote, [code]: dict } }));
  } catch {
    requested.delete(code); // retry later (e.g. offline)
  }
}
