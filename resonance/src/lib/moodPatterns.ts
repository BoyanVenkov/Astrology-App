import * as Astronomy from 'astronomy-engine'
import type { Mood, MoodEntry } from '../types/resonance'

/**
 * Mood patterns (v23): what your check-ins say over time. Free: your most
 * common moods and your brightest weekday. Pro: how your moods move with the
 * Moon's phase.
 */

export const PATTERNS_UNLOCK = 14

const BRIGHT: Mood[] = ['bright', 'inspired', 'loving', 'calm', 'clear', 'grateful']
export const isBright = (m: Mood) => BRIGHT.includes(m)

export type MoonQuarter = 'new' | 'waxing' | 'full' | 'waning'
export const QUARTERS: MoonQuarter[] = ['new', 'waxing', 'full', 'waning']

const quarterOf = (at: string): MoonQuarter => {
  const a = Astronomy.MoonPhase(new Date(at))
  return a < 45 || a >= 315 ? 'new' : a < 135 ? 'waxing' : a < 225 ? 'full' : 'waning'
}

export interface MoodPatterns {
  total: number
  unlocked: boolean
  top: { mood: Mood; n: number; share: number }[]
  /** 0 = Sunday … 6 = Saturday; null until a weekday has 2+ check-ins. */
  brightestDay: number | null
  brightShare: number
  /** Share of bright check-ins in each Moon quarter (null = no data). */
  byQuarter: Record<MoonQuarter, number | null>
  bestQuarter: MoonQuarter | null
  hardestQuarter: MoonQuarter | null
}

export function moodPatterns(log: MoodEntry[]): MoodPatterns {
  const total = log.length
  const counts = new Map<Mood, number>()
  for (const e of log) counts.set(e.mood, (counts.get(e.mood) ?? 0) + 1)
  const top = [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([mood, n]) => ({ mood, n, share: total ? n / total : 0 }))

  const days = Array.from({ length: 7 }, () => ({ n: 0, bright: 0 }))
  const quarters: Record<MoonQuarter, { n: number; bright: number }> = {
    new: { n: 0, bright: 0 },
    waxing: { n: 0, bright: 0 },
    full: { n: 0, bright: 0 },
    waning: { n: 0, bright: 0 },
  }
  for (const e of log) {
    const b = isBright(e.mood) ? 1 : 0
    const wd = new Date(`${e.day}T12:00:00`).getDay()
    days[wd].n += 1
    days[wd].bright += b
    const q = quarters[quarterOf(e.at)]
    q.n += 1
    q.bright += b
  }
  let brightestDay: number | null = null
  let best = -1
  days.forEach((d, i) => {
    if (d.n < 2) return
    const share = d.bright / d.n
    if (share > best) {
      best = share
      brightestDay = i
    }
  })
  const byQuarter = Object.fromEntries(
    QUARTERS.map((q) => [q, quarters[q].n >= 2 ? quarters[q].bright / quarters[q].n : null]),
  ) as Record<MoonQuarter, number | null>
  const ranked = QUARTERS.filter((q) => byQuarter[q] != null).sort((a, b) => byQuarter[b]! - byQuarter[a]!)

  return {
    total,
    unlocked: total >= PATTERNS_UNLOCK,
    top,
    brightestDay,
    brightShare: total ? log.filter((e) => isBright(e.mood)).length / total : 0,
    byQuarter,
    bestQuarter: ranked.length >= 2 ? ranked[0] : null,
    hardestQuarter: ranked.length >= 2 ? ranked[ranked.length - 1] : null,
  }
}
