import { useEffect, useState } from 'react'
import type { Locale } from '../../types/resonance'
import type { Aspect } from '../astrology'
import { useAppStore } from '../../store/useAppStore'
import { comboKey, type ReadingEntry, type ReadingLibrary } from './types'

export type { ReadingEntry, ReadingLibrary } from './types'

/**
 * The hand-written reading library, one chunk per language, fetched on
 * demand (main.tsx prefetches the active one before the first frame). A
 * language without its own file — or a combination not written yet — returns
 * null, and the caller falls back to the composed reading it had before.
 */
const LOADERS: Partial<Record<Locale, () => Promise<ReadingLibrary>>> = {
  en: () => import('./en/index').then((m) => m.library),
  bg: () => import('./bg/index').then((m) => m.library),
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
