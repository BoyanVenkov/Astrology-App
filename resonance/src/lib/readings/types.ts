import type { BodyName } from '../ephemeris'
import type { Mood } from '../../types/resonance'

/**
 * The hand-written reading library: one entry per moving planet × natal
 * planet × kind of contact. Written once, shipped in the app, no AI and no
 * server — each language lives in its own file and is loaded on demand.
 *
 * Contacts are grouped by how they feel, not by geometry:
 *  - meet    → conjunction (the two energies fuse)
 *  - tension → square and opposition (friction that forces change)
 *  - flow    → trine and sextile (an easy opening)
 * so each text must read true for every aspect in its family.
 */
export type AspectFamily = 'meet' | 'tension' | 'flow'

export interface ReadingEntry {
  /** 2-6 words — the headline (also used in notifications). */
  title: string
  /** 3-4 sentences: how it shows up in the reader's real life. */
  body: string
  /** One concrete thing to do with it today. */
  action: string
}

export type ComboKey = `${BodyName}-${AspectFamily}-${BodyName}`

export type ReadingLibrary = Partial<Record<ComboKey, ReadingEntry>>

export const familyOf = (aspectName: string): AspectFamily =>
  aspectName === 'conjunction'
    ? 'meet'
    : aspectName === 'square' || aspectName === 'opposition'
      ? 'tension'
      : 'flow'

export const comboKey = (
  transiting: BodyName,
  aspectName: string,
  natal: BodyName,
): ComboKey => `${transiting}-${familyOf(aspectName)}-${natal}`

/** The four elements, for the Moon's sign today. */
export type Element = 'fire' | 'earth' | 'air' | 'water'

/** The written answer to a mood check-in, keyed `${mood}-${element}`. */
export type MoodLines = Record<`${Mood}-${Element}`, string>

const ELEMENT_OF: Record<string, Element> = {
  Aries: 'fire',
  Leo: 'fire',
  Sagittarius: 'fire',
  Taurus: 'earth',
  Virgo: 'earth',
  Capricorn: 'earth',
  Gemini: 'air',
  Libra: 'air',
  Aquarius: 'air',
  Cancer: 'water',
  Scorpio: 'water',
  Pisces: 'water',
}

export const elementOf = (sign: string): Element => ELEMENT_OF[sign] ?? 'water'
