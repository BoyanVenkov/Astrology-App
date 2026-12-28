import * as Astronomy from 'astronomy-engine'
import { findAspects } from './astrology'
import { SIGNS, bodyPosition, chartPositions, eclipticLongitude, type BodyName, type BodyPosition } from './ephemeris'
import { comboKey, type ComboKey } from './readings/types'

/**
 * The monthly letter (v25, Pro): on the 1st, the month ahead from the real
 * sky — its biggest slow transits to your chart (each with its hand-written
 * reading) and the dates that matter: lunations, eclipses, Mercury stations,
 * the Sun's change of sign, solstices and equinoxes.
 */

export interface LetterTheme {
  key: ComboKey
  transiting: BodyName
  natal: BodyName
  aspect: string
}

export type LetterDateKind = 'new' | 'full' | 'eclipse-solar' | 'eclipse-lunar' | 'merc-rx' | 'merc-direct' | 'sun-sign' | 'solstice' | 'equinox'

export interface LetterDate {
  at: Date
  kind: LetterDateKind
  sign?: string
}

export interface MonthLetter {
  month: string
  start: Date
  themes: LetterTheme[]
  dates: LetterDate[]
}

const DAY = 86_400_000
const SLOW: BodyName[] = ['Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto']
const signAt = (body: BodyName, at: Date) => SIGNS[Math.floor((((eclipticLongitude(body, at) % 360) + 360) % 360) / 30)]

export const monthKey = (d: Date = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`

export function monthLetter(natal: BodyPosition[], d: Date = new Date()): MonthLetter {
  const start = new Date(d.getFullYear(), d.getMonth(), 1, 12)
  const end = new Date(d.getFullYear(), d.getMonth() + 1, 1, 12)
  const mid = new Date(d.getFullYear(), d.getMonth(), 15, 12)

  // the month's biggest themes: slow movers touching your chart mid-month, tightest first
  const moving = chartPositions(mid).filter((p) => SLOW.includes(p.body))
  const seen = new Set<string>()
  const themes: LetterTheme[] = []
  for (const a of findAspects(moving, natal).filter((x) => x.orbDelta <= 3)) {
    const key = comboKey(a.transiting, a.def.name, a.other)
    if (seen.has(key) || a.transiting === a.other) continue
    seen.add(key)
    themes.push({ key, transiting: a.transiting, natal: a.other, aspect: a.def.name })
    if (themes.length === 3) break
  }

  const dates: LetterDate[] = []
  for (const [deg, kind] of [[0, 'new'], [180, 'full']] as const) {
    let t = Astronomy.SearchMoonPhase(deg, new Date(start.getTime() - DAY), 40)
    while (t && t.date < end) {
      if (t.date >= start) dates.push({ at: t.date, kind, sign: signAt('Moon', t.date) })
      t = Astronomy.SearchMoonPhase(deg, new Date(t.date.getTime() + DAY), 40)
    }
  }
  const lunar = Astronomy.SearchLunarEclipse(start)
  if (lunar.peak.date < end) dates.push({ at: lunar.peak.date, kind: 'eclipse-lunar', sign: signAt('Moon', lunar.peak.date) })
  const solar = Astronomy.SearchGlobalSolarEclipse(start)
  if (solar.peak.date < end) dates.push({ at: solar.peak.date, kind: 'eclipse-solar', sign: signAt('Sun', solar.peak.date) })

  let rx = bodyPosition('Mercury', new Date(start.getTime() - DAY)).retrograde
  let sunSign = signAt('Sun', start)
  for (let t = start.getTime(); t < end.getTime(); t += DAY) {
    const at = new Date(t)
    const r = bodyPosition('Mercury', at).retrograde
    if (r !== rx) dates.push({ at, kind: r ? 'merc-rx' : 'merc-direct', sign: signAt('Mercury', at) })
    rx = r
    const s = signAt('Sun', at)
    if (s !== sunSign) dates.push({ at, kind: 'sun-sign', sign: s })
    sunSign = s
  }
  const seasons = Astronomy.Seasons(start.getFullYear())
  for (const [at, kind] of [
    [seasons.mar_equinox.date, 'equinox'],
    [seasons.jun_solstice.date, 'solstice'],
    [seasons.sep_equinox.date, 'equinox'],
    [seasons.dec_solstice.date, 'solstice'],
  ] as const)
    if (at >= start && at < end) {
      // the solstice/equinox *is* the Sun's change of sign — one line, not two
      const sign = signAt('Sun', new Date(at.getTime() + 3_600_000))
      const dup = dates.findIndex((x) => x.kind === 'sun-sign' && Math.abs(x.at.getTime() - at.getTime()) < 2 * DAY)
      if (dup >= 0) dates.splice(dup, 1)
      dates.push({ at, kind, sign })
    }

  dates.sort((a, b) => a.at.getTime() - b.at.getTime())
  return { month: monthKey(start), start, themes, dates }
}
