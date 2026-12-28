import type { BirthProfile } from '../types/resonance'
import { SIGNS, eclipticLongitude } from './ephemeris'

/**
 * The constellation streak (v23): each day in a row you practise lights one
 * star of your Sun sign's constellation; the last star completes it. Shapes
 * are the familiar stick figures, drawn on a 100 × 72 sky.
 */

export interface Constellation {
  stars: [number, number][]
  lines: [number, number][]
}

export const CONSTELLATIONS: Record<string, Constellation> = {
  Aries: { stars: [[86, 20], [68, 30], [48, 38], [40, 47], [18, 54]], lines: [[0, 1], [1, 2], [2, 3], [3, 4]] },
  Taurus: {
    stars: [[38, 46], [46, 41], [54, 37], [46, 32], [40, 29], [80, 14], [84, 46], [16, 18]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [0, 6], [4, 7]],
  },
  Gemini: {
    stars: [[22, 10], [40, 8], [24, 30], [27, 48], [20, 66], [42, 28], [46, 47], [52, 64], [33, 39]],
    lines: [[0, 1], [0, 2], [2, 3], [3, 4], [1, 5], [5, 6], [6, 7], [2, 8], [8, 5]],
  },
  Cancer: { stars: [[50, 8], [48, 28], [52, 44], [26, 64], [76, 62]], lines: [[0, 1], [1, 2], [2, 3], [2, 4]] },
  Leo: {
    stars: [[18, 58], [26, 44], [27, 31], [38, 20], [50, 24], [64, 36], [90, 48], [62, 54]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [1, 5], [5, 6], [6, 7], [7, 0]],
  },
  Virgo: {
    stars: [[40, 66], [46, 50], [52, 38], [42, 30], [30, 32], [12, 34], [66, 20], [66, 46], [84, 54]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [2, 6], [1, 7], [7, 8]],
  },
  Libra: {
    stars: [[24, 46], [46, 20], [70, 34], [36, 66], [74, 62]],
    lines: [[0, 1], [1, 2], [2, 0], [0, 3], [2, 4]],
  },
  Scorpio: {
    stars: [[86, 10], [90, 24], [84, 36], [70, 36], [61, 43], [55, 53], [53, 63], [44, 69], [31, 68], [22, 60], [25, 48]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10]],
  },
  Sagittarius: {
    stars: [[14, 42], [32, 38], [44, 20], [55, 33], [73, 26], [80, 44], [63, 53], [34, 58]],
    lines: [[0, 1], [0, 7], [1, 2], [2, 3], [1, 3], [3, 4], [4, 5], [5, 6], [6, 7], [3, 6]],
  },
  Capricorn: {
    stars: [[14, 16], [21, 29], [35, 52], [48, 61], [63, 55], [77, 41], [88, 24], [73, 27], [50, 30]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 1]],
  },
  Aquarius: {
    stars: [[14, 32], [28, 22], [42, 19], [50, 28], [60, 23], [55, 40], [48, 52], [61, 62], [76, 67], [38, 64]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [3, 5], [5, 6], [6, 7], [7, 8], [6, 9]],
  },
  Pisces: {
    stars: [[28, 66], [23, 47], [19, 30], [24, 12], [33, 19], [46, 59], [62, 53], [76, 47], [84, 37], [95, 44], [87, 56]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 7]],
  },
}

/** The Sun sign for a birth profile (by the real Sun, not date ranges). */
export function sunSign(profile: BirthProfile | null): string {
  if (!profile) return 'Aries'
  const at = profile.utc ? new Date(profile.utc) : new Date(`${profile.date}T12:00:00Z`)
  const lon = eclipticLongitude('Sun', at)
  return SIGNS[Math.floor((((lon % 360) + 360) % 360) / 30)]
}

export interface ConstellationState {
  sign: string
  shape: Constellation
  total: number
  /** Stars lit by the current streak (a full figure stays lit on the day it completes). */
  lit: number
  /** Times the whole figure has been completed (from the longest streak ever). */
  completed: number
}

export function constellationState(profile: BirthProfile | null, streak: number, longest: number): ConstellationState {
  const sign = sunSign(profile)
  const shape = CONSTELLATIONS[sign] ?? CONSTELLATIONS.Aries
  const total = shape.stars.length
  const lit = streak <= 0 ? 0 : streak % total === 0 ? total : streak % total
  return { sign, shape, total, lit, completed: Math.floor(Math.max(longest, streak) / total) }
}
