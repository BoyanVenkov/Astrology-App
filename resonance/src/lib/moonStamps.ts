import * as Astronomy from 'astronomy-engine'
import type { MoonStamp } from '../types/resonance'
import { SIGNS, eclipticLongitude } from './ephemeris'
import { localDayKey } from './timezone'

/**
 * Moon Stamps (v23): one per lunar cycle. From the new Moon until the full
 * Moon you can set an intention; from the full Moon until the next new Moon
 * you look back on it, which seals the stamp. About 13 a year.
 */

export interface MoonCycle {
  /** Local day of the new Moon (the stamp's key). */
  key: string
  newMoon: Date
  fullMoon: Date
  nextNew: Date
  /** Sign the new Moon fell in. */
  sign: string
  /** Sign the next new Moon falls in (for the "coming up" card). */
  nextSign: string
  /** intent = waxing (set an intention); lookback = waning (seal it). */
  phase: 'intent' | 'lookback'
}

const DAY = 86_400_000
const cache = new Map<string, MoonCycle>()

/** Sign of the Moon at a given moment (a new or full Moon). */
export function moonSignAt(date: Date): string {
  const lon = eclipticLongitude('Moon', date)
  return SIGNS[Math.floor((((lon % 360) + 360) % 360) / 30)]
}

/**
 * When a Moon-phase notification should fire: just after the exact phase, so
 * the step it invites (set or seal) is already open when it is tapped, but
 * never in the night. Before 9:00 it waits for 9:00; after 21:30 it waits
 * for 9:00 the next morning. The window stays open for two weeks anyway.
 */
export function moonNotifyTime(exact: Date): Date {
  const at = new Date(exact.getTime() + 5 * 60_000)
  const morning = new Date(at.getFullYear(), at.getMonth(), at.getDate(), 9, 0)
  if (at < morning) return morning
  const late = new Date(at.getFullYear(), at.getMonth(), at.getDate(), 21, 30)
  if (at > late) return new Date(at.getFullYear(), at.getMonth(), at.getDate() + 1, 9, 0)
  return at
}

/** The lunar cycle `now` falls in. */
export function moonCycle(now: Date = new Date()): MoonCycle {
  const hour = now.toISOString().slice(0, 13)
  const hit = cache.get(hour)
  if (hit) return hit
  let start = Astronomy.SearchMoonPhase(0, new Date(now.getTime() - 31 * DAY), 32)!
  for (;;) {
    const next = Astronomy.SearchMoonPhase(0, new Date(start.date.getTime() + DAY), 32)!
    if (next.date > now) {
      const full = Astronomy.SearchMoonPhase(180, start.date, 20)!
      const cycle: MoonCycle = {
        key: localDayKey(start.date),
        newMoon: start.date,
        fullMoon: full.date,
        nextNew: next.date,
        sign: moonSignAt(start.date),
        nextSign: moonSignAt(next.date),
        phase: now < full.date ? 'intent' : 'lookback',
      }
      cache.set(hour, cycle)
      return cycle
    }
    start = next
  }
}

/** What the Today card should offer for this cycle, if anything. */
export type StampStep = 'set' | 'waiting' | 'seal' | 'sealed' | 'missed'

export function stampStep(cycle: MoonCycle, stamp: MoonStamp | undefined): StampStep {
  if (stamp?.sealed) return 'sealed'
  if (cycle.phase === 'intent') return stamp?.intention ? 'waiting' : 'set'
  return stamp?.intention ? 'seal' : 'missed'
}

/** Sealed stamps, newest first (the Moon Stamps album). */
export const sealedStamps = (stamps: Record<string, MoonStamp>): MoonStamp[] =>
  Object.values(stamps)
    .filter((s) => s.intention)
    .sort((a, b) => (a.newMoon < b.newMoon ? 1 : -1))
