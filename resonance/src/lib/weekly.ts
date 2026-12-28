import type { DayLight, Progress } from '../types/resonance'
import { ritualDone } from './progress'

/**
 * Weekly challenges (v23): three a week, the same for everyone in a given
 * week, refreshed every Monday. Each is counted straight from the days the
 * user already logs, so nothing extra is tracked, and each pays Light; doing
 * all three adds a bonus and counts towards the "Week Complete" badge.
 */

export type ChallengeId =
  | 'checkin5'
  | 'cards5'
  | 'reading4'
  | 'rune3'
  | 'practice3'
  | 'minutes30'
  | 'ritual3'
  | 'note2'

interface ChallengeDef {
  id: ChallengeId
  target: number
  light: number
  /** easy = one tap a day; practice = time on the mat; any = the rest. */
  group: 'easy' | 'practice' | 'any'
  /** How much one day adds towards the target. */
  count: (d: DayLight) => number
}

const DEFS: ChallengeDef[] = [
  { id: 'checkin5', target: 5, light: 40, group: 'easy', count: (d) => (d.mood ? 1 : 0) },
  { id: 'cards5', target: 5, light: 30, group: 'easy', count: (d) => (d.card ? 1 : 0) },
  { id: 'reading4', target: 4, light: 30, group: 'easy', count: (d) => (d.reading ? 1 : 0) },
  { id: 'rune3', target: 3, light: 25, group: 'easy', count: (d) => (d.rune ? 1 : 0) },
  { id: 'practice3', target: 3, light: 40, group: 'practice', count: (d) => ((d.min ?? 0) >= 1 ? 1 : 0) },
  { id: 'minutes30', target: 30, light: 50, group: 'practice', count: (d) => d.min ?? 0 },
  { id: 'ritual3', target: 3, light: 60, group: 'practice', count: (d) => (ritualDone(d) ? 1 : 0) },
  { id: 'note2', target: 2, light: 30, group: 'any', count: (d) => (d.note ? 1 : 0) },
]

/** Bonus Light for finishing all three. */
export const WEEK_BONUS = 50

const isoDay = (d: Date) => d.toISOString().slice(0, 10)

/** The Monday (`YYYY-MM-DD`) of the week a local day falls in. */
export function weekStart(day: string): string {
  const d = new Date(`${day}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7))
  return isoDay(d)
}

/** The seven local days of the week starting `monday`. */
export function weekDays(monday: string): string[] {
  const d = new Date(`${monday}T12:00:00Z`)
  return Array.from({ length: 7 }, (_, i) => {
    const x = new Date(d)
    x.setUTCDate(d.getUTCDate() + i)
    return isoDay(x)
  })
}

const hash = (s: string): number => {
  let h = 0x811c9dc5
  for (const ch of s) {
    h ^= ch.charCodeAt(0)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

/** This week's three: one quick daily tap, one practice goal, one more of either. */
export function weekChallenges(monday: string): ChallengeDef[] {
  const pick = (pool: ChallengeDef[], salt: string) => pool[hash(`${monday}|${salt}`) % pool.length]
  const easy = pick(DEFS.filter((d) => d.group === 'easy'), 'easy')
  const practice = pick(DEFS.filter((d) => d.group === 'practice'), 'practice')
  const third = pick(DEFS.filter((d) => d !== easy && d !== practice), 'third')
  return [easy, practice, third]
}

export interface ChallengeState {
  id: ChallengeId
  target: number
  light: number
  value: number
  done: boolean
}

export interface WeekState {
  monday: string
  challenges: ChallengeState[]
  allDone: boolean
  /** Light earned so far this week from challenges (bonus included). */
  earned: number
}

export function weekState(progress: Progress, monday: string): WeekState {
  const days = weekDays(monday)
  const challenges = weekChallenges(monday).map((c) => {
    const value = days.reduce((n, day) => n + (progress.days[day] ? c.count(progress.days[day]) : 0), 0)
    return { id: c.id, target: c.target, light: c.light, value: Math.min(value, c.target), done: value >= c.target }
  })
  const allDone = challenges.every((c) => c.done)
  const earned = challenges.reduce((n, c) => n + (c.done ? c.light : 0), 0) + (allDone ? WEEK_BONUS : 0)
  return { monday, challenges, allDone, earned }
}

/** Pay out every week's finished challenges (idempotent; same object back if nothing changed). */
export function recordWeekly(progress: Progress): Progress {
  const weeks = new Set(Object.keys(progress.days).map(weekStart))
  let weekly = progress.weekly ?? {}
  let changed = false
  for (const wk of weeks) {
    const earned = weekState(progress, wk).earned
    if (earned > (weekly[wk] ?? 0)) {
      if (!changed) weekly = { ...weekly }
      weekly[wk] = earned
      changed = true
    }
  }
  return changed ? { ...progress, weekly } : progress
}

/** How many weeks had all three challenges done. */
export const weeksComplete = (progress: Progress): number =>
  Object.keys(progress.weekly ?? {}).filter((wk) => weekState(progress, wk).allDone).length
