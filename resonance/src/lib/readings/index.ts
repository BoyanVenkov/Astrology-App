import { useEffect, useState } from 'react'
import type { Locale } from '../../types/resonance'
import type { Aspect } from '../astrology'
import { useAppStore } from '../../store/useAppStore'
import { comboKey, type MoodLines, type ReadingEntry, type ReadingLibrary } from './types'

export type { Element, MoodLines, ReadingEntry, ReadingLibrary } from './types'
export { elementOf } from './types'

/**
 * The hand-written reading library, one chunk per language, fetched on
 * demand (main.tsx prefetches the active one before the first frame). A
 * language without its own file — or a combination not written yet — returns
 * null, and the caller falls back to the composed reading it had before.
 */
const LOADERS: Partial<Record<Locale, () => Promise<ReadingLibrary>>> = {
  en: () => import('./en/index').then((m) => m.library),
  bg: () => import('./bg/index').then((m) => m.library),
  ja: () => import('./ja/index').then((m) => m.library),
  zh: () => import('./zh/index').then((m) => m.library),
  sw: () => import('./sw/index').then((m) => m.library),
  hi: () => import('./hi/index').then((m) => m.library),
  ar: () => import('./ar/index').then((m) => m.library),
  tr: () => import('./tr/index').then((m) => m.library),
  pl: () => import('./pl/index').then((m) => m.library),
  sv: () => import('./sv/index').then((m) => m.library),
  pt: () => import('./pt/index').then((m) => m.library),
  de: () => import('./de/index').then((m) => m.library),
  fr: () => import('./fr/index').then((m) => m.library),
  it: () => import('./it/index').then((m) => m.library),
  es: () => import('./es/index').then((m) => m.library),
}

const cache = new Map<Locale, ReadingLibrary>()

export async function loadReadingLibrary(locale: Locale): Promise<ReadingLibrary | null> {
  const hit = cache.get(locale)
  if (hit) return hit
  const load = LOADERS[locale]
  if (!load) return null
  try {
    const lib = await load()
    cache.set(locale, lib)
    return lib
  } catch (e) {
    console.warn('readings: could not load library', locale, e)
    return null
  }
}

/** The active language's library (null while loading or if there isn't one). */
export function useReadingLibrary(): ReadingLibrary | null {
  const locale = useAppStore((s) => s.locale)
  const [lib, setLib] = useState<ReadingLibrary | null>(() => cache.get(locale) ?? null)
  useEffect(() => {
    let live = true
    void loadReadingLibrary(locale).then((l) => {
      if (live) setLib(l)
    })
    return () => {
      live = false
    }
  }, [locale])
  return cache.get(locale) ?? lib
}

/** The written entry for a transit-to-natal contact, if there is one. */
export const lookupReading = (
  lib: ReadingLibrary | null,
  a: Pick<Aspect, 'transiting' | 'other' | 'def'>,
): ReadingEntry | null => lib?.[comboKey(a.transiting, a.def.name, a.other)] ?? null

/* ---------------------------------------------------------- mood answers */

// the mood lines ship in the same chunk as the readings (same import)
const MOOD_LOADERS: Partial<Record<Locale, () => Promise<MoodLines>>> = {
  en: () => import('./en/index').then((m) => m.moodLines),
  bg: () => import('./bg/index').then((m) => m.moodLines),
  es: () => import('./es/moods').then((m) => m.moodLines),
  it: () => import('./it/moods').then((m) => m.moodLines),
  fr: () => import('./fr/moods').then((m) => m.moodLines),
  de: () => import('./de/moods').then((m) => m.moodLines),
  pt: () => import('./pt/moods').then((m) => m.moodLines),
  sv: () => import('./sv/moods').then((m) => m.moodLines),
  pl: () => import('./pl/moods').then((m) => m.moodLines),
  tr: () => import('./tr/moods').then((m) => m.moodLines),
  ar: () => import('./ar/moods').then((m) => m.moodLines),
  hi: () => import('./hi/moods').then((m) => m.moodLines),
  sw: () => import('./sw/moods').then((m) => m.moodLines),
  zh: () => import('./zh/moods').then((m) => m.moodLines),
  ja: () => import('./ja/moods').then((m) => m.moodLines),
}
const moodCache = new Map<Locale, MoodLines>()

/** The written mood answers for a language — falls back to English. */
export function useMoodLines(): MoodLines | null {
  const locale = useAppStore((s) => s.locale)
  const key: Locale = MOOD_LOADERS[locale] ? locale : 'en'
  const [lines, setLines] = useState<MoodLines | null>(() => moodCache.get(key) ?? null)
  useEffect(() => {
    let live = true
    const load = MOOD_LOADERS[key]
    if (!load) return
    void load()
      .then((l) => {
        moodCache.set(key, l)
        if (live) setLines(l)
      })
      .catch(() => undefined)
    return () => {
      live = false
    }
  }, [key])
  return moodCache.get(key) ?? lines
}
