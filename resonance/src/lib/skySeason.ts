import * as Astronomy from 'astronomy-engine'
import { bodyPosition } from './ephemeris'

/**
 * Sky seasons (v24): the real sky's rare stretches — Mercury retrograde,
 * eclipse season, solstices and equinoxes. Each has its own badge and card
 * back, and the Today banner only shows while one is actually happening.
 */

export type SeasonKind = 'eclipse' | 'mercury' | 'solstice' | 'equinox'

export interface SkySeason {
  kind: SeasonKind
  /** The day it peaks / ends (eclipse day, the station direct, the solstice). */
  at: Date
  /** true while it is happening (Mercury retrograde now), false = coming up. */
  now: boolean
  /** For eclipses: solar or lunar. */
  detail?: 'solar' | 'lunar'
  /** Badge it pays. */
  badge: string
}

const DAY = 86_400_000
let cached: { hour: string; season: SkySeason | null } | null = null

function mercury(now: Date): SkySeason | null {
  const rx = bodyPosition('Mercury', now).retrograde
  if (rx) {
    let d = new Date(now)
    for (let i = 0; i < 30 && bodyPosition('Mercury', d).retrograde; i++) d = new Date(d.getTime() + DAY)
    return { kind: 'mercury', at: d, now: true, badge: 'merc-rx' }
  }
  for (let i = 1; i <= 5; i++) {
    const d = new Date(now.getTime() + i * DAY)
    if (bodyPosition('Mercury', d).retrograde) return { kind: 'mercury', at: d, now: false, badge: 'merc-rx' }
  }
  return null
}

function eclipse(now: Date): SkySeason | null {
  const from = new Date(now.getTime() - 2 * DAY)
  const lunar = Astronomy.SearchLunarEclipse(from).peak.date
  const solar = Astronomy.SearchGlobalSolarEclipse(from).peak.date
  const [at, detail] = lunar < solar ? [lunar, 'lunar' as const] : [solar, 'solar' as const]
  const days = (at.getTime() - now.getTime()) / DAY
  return days >= -1 && days <= 10 ? { kind: 'eclipse', at, now: days <= 0, detail, badge: 'eclipse' } : null
}

function turning(now: Date): SkySeason | null {
  for (const year of [now.getFullYear(), now.getFullYear() + 1]) {
    const s = Astronomy.Seasons(year)
    const points: [Date, SeasonKind][] = [
      [s.mar_equinox.date, 'equinox'],
      [s.jun_solstice.date, 'solstice'],
      [s.sep_equinox.date, 'equinox'],
      [s.dec_solstice.date, 'solstice'],
    ]
    for (const [at, kind] of points) {
      const days = (at.getTime() - now.getTime()) / DAY
      if (days >= -1 && days <= 5) return { kind, at, now: days <= 0, badge: kind }
    }
  }
  return null
}

/** The sky season happening now (or within a few days), if any — rarest first. */
export function currentSkySeason(now: Date = new Date()): SkySeason | null {
  const hour = now.toISOString().slice(0, 13)
  if (cached?.hour === hour) return cached.season
  const season = eclipse(now) ?? mercury(now) ?? turning(now)
  cached = { hour, season }
  return season
}
