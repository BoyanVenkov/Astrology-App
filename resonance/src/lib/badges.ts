import type {
  BirthProfile,
  Collection,
  MoodEntry,
  PracticeSession,
  Progress,
} from '../types/resonance'
import * as Astronomy from 'astronomy-engine'
import { CABINET_CRYSTALS } from '../data/esoteric'
import { bodyPosition, eclipticLongitude } from './ephemeris'
import { levelFor, totalLight } from './progress'
import { RUNE_KEYS } from './runes'
import { weeksComplete } from './weekly'
import { CONSTELLATIONS, sunSign } from './constellations'

/**
 * The badge cabinet (v23). Every badge is worked out from what the user has
 * really done — practices, streaks, check-ins, finds, and the real sky on the
 * days they showed up — then recorded with the day it was earned, so a badge
 * never re-locks when an old log rolls off.
 */

export type BadgeGroup = 'practice' | 'streak' | 'mood' | 'collect' | 'explore' | 'sky' | 'path'

export interface BadgeDef {
  id: string
  group: BadgeGroup
  /** What the medallion shows: a glyph, a number, or a rune (drawn as SVG).
   *  Glyphs avoid the zodiac/emoji ranges, which Android draws as colour emoji. */
  mark: string
  rune?: (typeof RUNE_KEYS)[number]
  /** Only Pro users can earn it (gilded cards). */
  pro?: boolean
}

export const BADGE_GROUPS: BadgeGroup[] = ['practice', 'streak', 'mood', 'collect', 'explore', 'sky', 'path']

export const BADGES: BadgeDef[] = [
  { id: 'first-practice', group: 'practice', mark: '✦' },
  { id: 'p10', group: 'practice', mark: '10' },
  { id: 'p50', group: 'practice', mark: '50' },
  { id: 'p100', group: 'practice', mark: '100' },
  { id: 'p250', group: 'practice', mark: '250' },
  { id: 'm60', group: 'practice', mark: '1h' },
  { id: 'm300', group: 'practice', mark: '5h' },
  { id: 'm1000', group: 'practice', mark: '1000′' },

  { id: 's3', group: 'streak', mark: '3' },
  { id: 's7', group: 'streak', mark: '7' },
  { id: 's30', group: 'streak', mark: '30' },
  { id: 's100', group: 'streak', mark: '100' },
  { id: 's365', group: 'streak', mark: '365' },
  { id: 'constellation', group: 'streak', mark: '✷' },

  { id: 'mood1', group: 'mood', mark: '◐' },
  { id: 'mood30', group: 'mood', mark: '30' },
  { id: 'mood100', group: 'mood', mark: '100' },
  { id: 'mood-all', group: 'mood', mark: '12' },

  { id: 'card1', group: 'collect', mark: '✧' },
  { id: 'major', group: 'collect', mark: 'XXII' },
  { id: 'wands', group: 'collect', mark: '▲' },
  { id: 'cups', group: 'collect', mark: '▼' },
  { id: 'swords', group: 'collect', mark: '△' },
  { id: 'pentacles', group: 'collect', mark: '▽' },
  { id: 'deck', group: 'collect', mark: '78' },
  { id: 'gilded', group: 'collect', mark: '✦', pro: true },
  { id: 'runes', group: 'collect', mark: '', rune: 'othala' },
  { id: 'crystals12', group: 'collect', mark: '◆' },
  { id: 'crystals-all', group: 'collect', mark: '❖' },

  { id: 'all-kinds', group: 'explore', mark: '✧' },
  { id: 'rainbow', group: 'explore', mark: '◉' },

  { id: 'merc-rx', group: 'sky', mark: '☿' },
  { id: 'eclipse', group: 'sky', mark: '◑' },
  { id: 'solstice', group: 'sky', mark: '☉' },
  { id: 'equinox', group: 'sky', mark: '◒' },
  { id: 'moon-ritual', group: 'sky', mark: '☽' },
  { id: 'birthday', group: 'sky', mark: '✶' },

  { id: 'lvl-heart', group: 'path', mark: '♡' },
  { id: 'lvl-crown', group: 'path', mark: '♔' },
  { id: 'week1', group: 'path', mark: 'I' },
  { id: 'week4', group: 'path', mark: 'IV' },
  { id: 'light1k', group: 'path', mark: '1k' },
  { id: 'light10k', group: 'path', mark: '10k' },
]

/**
 * Days with a solar or lunar eclipse (UT dates), worked out by
 * astronomy-engine for the years the user has been active in — computed
 * once, then kept.
 */
let eclipseDays: Set<string> | null = null
function eclipses(fromYear: number): Set<string> {
  if (eclipseDays) return eclipseDays
  const out = new Set<string>()
  const start = new Date(Date.UTC(fromYear, 0, 1))
  const end = new Date(Date.UTC(new Date().getUTCFullYear() + 1, 0, 1))
  const day = (t: Astronomy.AstroTime) => t.date.toISOString().slice(0, 10)
  for (let e = Astronomy.SearchLunarEclipse(start); e.peak.date < end; e = Astronomy.NextLunarEclipse(e.peak))
    out.add(day(e.peak))
  for (let e = Astronomy.SearchGlobalSolarEclipse(start); e.peak.date < end; e = Astronomy.NextGlobalSolarEclipse(e.peak))
    out.add(day(e.peak))
  eclipseDays = out
  return out
}

export interface BadgeInput {
  progress: Progress
  sessionLog: PracticeSession[]
  moodLog: MoodEntry[]
  completedSessions: number
  longestStreakEver: number
  collection: Collection
  profile: BirthProfile | null
}

/** Where a badge stands: met, or how far along (for "7/30" under a locked one). */
export interface BadgeProgress {
  met: boolean
  value?: number
  target?: number
}

const noon = (day: string) => new Date(`${day}T12:00:00Z`)
const skyCache = new Map<string, { rx: boolean; solstice: boolean; equinox: boolean }>()

/** The sky on one day: Mercury retrograde, and whether the Sun crossed a solstice/equinox point. */
function skyOn(day: string) {
  const hit = skyCache.get(day)
  if (hit) return hit
  const at = noon(day)
  const a = eclipticLongitude('Sun', new Date(at.getTime() - 43_200_000))
  const b = eclipticLongitude('Sun', new Date(at.getTime() + 43_200_000))
  const crossed = (deg: number) => {
    const da = (a - deg + 360) % 360
    const db = (b - deg + 360) % 360
    return da > 300 && db < 60
  }
  const out = {
    rx: bodyPosition('Mercury', at).retrograde,
    solstice: crossed(90) || crossed(270),
    equinox: crossed(0) || crossed(180),
  }
  skyCache.set(day, out)
  return out
}

/** Showing up through a Mercury retrograde: 3+ days inside it, and still here once it turns direct. */
function mercurySurvived(active: string[]): { met: boolean; value: number } {
  let run = 0
  let best = 0
  let pending = false
  for (const day of active) {
    if (skyOn(day).rx) {
      run += 1
      pending = run >= 3
    } else {
      if (pending) return { met: true, value: 3 }
      run = 0
    }
    best = Math.max(best, run)
  }
  return { met: false, value: Math.min(best, 3) }
}

export function badgeProgress(input: BadgeInput): Record<string, BadgeProgress> {
  const { progress, sessionLog, moodLog, collection, profile } = input
  const days = Object.entries(progress.days)
  const active = days.filter(([, d]) => Object.keys(d).length > 0).map(([k]) => k).sort()
  const completed = sessionLog.filter((s) => s.completed)
  const practices = Math.max(input.completedSessions, completed.length)
  const minutes = days.reduce((n, [, d]) => n + (d.min ?? 0), 0)
  const best = input.longestStreakEver
  const moodDays = days.filter(([, d]) => d.mood).length
  const moodsFelt = new Set(moodLog.map((m) => m.mood)).size
  const cards = Object.keys(collection.tarot)
  const suit = (s: string) => cards.filter((c) => c.startsWith(`${s}-`)).length
  const runes = Object.keys(collection.rune).length
  const crystals = CABINET_CRYSTALS.filter((c) => collection.crystal[c.name]).length
  const kinds = new Set(completed.map((s) => s.kind)).size
  const chakras = new Set(completed.map((s) => s.chakra)).size
  const light = totalLight(progress)
  const level = levelFor(light).index
  const weeks = weeksComplete(progress)
  const birthMD = profile?.date.slice(5)

  const n = (value: number, target: number): BadgeProgress => ({
    met: value >= target,
    value: Math.min(value, target),
    target,
  })
  const merc = mercurySurvived(active)

  return {
    'first-practice': n(practices, 1),
    p10: n(practices, 10),
    p50: n(practices, 50),
    p100: n(practices, 100),
    p250: n(practices, 250),
    m60: n(minutes, 60),
    m300: n(minutes, 300),
    m1000: n(minutes, 1000),
    s3: n(best, 3),
    s7: n(best, 7),
    s30: n(best, 30),
    s100: n(best, 100),
    s365: n(best, 365),
    constellation: n(best, (CONSTELLATIONS[sunSign(profile)] ?? CONSTELLATIONS.Aries).stars.length),
    mood1: n(moodDays, 1),
    mood30: n(moodDays, 30),
    mood100: n(moodDays, 100),
    'mood-all': n(moodsFelt, 12),
    card1: n(cards.length, 1),
    major: n(suit('major'), 22),
    wands: n(suit('wands'), 14),
    cups: n(suit('cups'), 14),
    swords: n(suit('swords'), 14),
    pentacles: n(suit('pentacles'), 14),
    deck: n(cards.length, 78),
    gilded: { met: Object.values(collection.tarot).some((c) => c.gilded) },
    runes: n(runes, RUNE_KEYS.length),
    crystals12: n(crystals, 12),
    'crystals-all': n(crystals, CABINET_CRYSTALS.length),
    'all-kinds': n(progress.quests['all-practices'] ? 4 : kinds, 4),
    rainbow: n(chakras, 7),
    'merc-rx': { met: merc.met, value: merc.value, target: 3 },
    eclipse: { met: active.length > 0 && active.some((d) => eclipses(Number(active[0].slice(0, 4))).has(d)) },
    solstice: { met: active.some((d) => skyOn(d).solstice) },
    equinox: { met: active.some((d) => skyOn(d).equinox) },
    'moon-ritual': { met: days.some(([, d]) => d.moon) },
    birthday: { met: !!birthMD && active.some((d) => d.slice(5) === birthMD) },
    'lvl-heart': n(level + 1, 4),
    'lvl-crown': n(level + 1, 7),
    week1: n(weeks, 1),
    week4: n(weeks, 4),
    light1k: n(light, 1000),
    light10k: n(light, 10000),
  }
}

/** Record newly met badges with today's date (same object back if none are new). */
export function recordBadges(progress: Progress, met: Record<string, BadgeProgress>, day: string): Progress {
  const have = progress.badges ?? {}
  const fresh = BADGES.filter((b) => met[b.id]?.met && !have[b.id])
  if (!fresh.length) return progress
  const badges = { ...have }
  for (const b of fresh) badges[b.id] = day
  return { ...progress, badges }
}

/** Is Mercury retrograde right now? (for the live "you're in one" hint) */
export const mercuryRetrogradeNow = (): boolean => bodyPosition('Mercury', new Date()).retrograde
