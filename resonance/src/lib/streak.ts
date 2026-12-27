import type { PracticeSession } from '../types/resonance'
import { localDayKey } from './timezone'

/**
 * Days that count toward a streak: every day with a completed practice, plus
 * any `covered` day — one the Moon Shield protected or a relight restored.
 */
export const streakDays = (
  log: PracticeSession[],
  covered: readonly string[] = [],
): Set<string> => {
  const days = new Set(log.filter((s) => s.completed).map((s) => s.day))
  for (const d of covered) days.add(d)
  return days
}

/** Consecutive days (ending today, or yesterday if today isn't done yet) with a completed practice. */
export function practiceStreak(
  log: PracticeSession[],
  covered: readonly string[] = [],
): number {
  const days = streakDays(log, covered)
  if (days.size === 0) return 0

  const cursor = new Date()
  if (!days.has(localDayKey(cursor))) cursor.setDate(cursor.getDate() - 1)

  let streak = 0
  while (days.has(localDayKey(cursor))) {
    streak += 1
    cursor.setDate(cursor.getDate() - 1)
  }
  return streak
}

/** A real practice today (shielded days don't count here). */
export function practicedToday(log: PracticeSession[]): boolean {
  return streakDays(log).has(localDayKey())
}

/** The `YYYY-MM-DD` key `n` days from `key` (negative = earlier). */
export const shiftDay = (key: string, n: number): string => {
  const [y, m, d] = key.split('-').map(Number)
  return localDayKey(new Date(y, m - 1, d + n))
}

/** The Monday that starts `key`'s week — the Moon Shield refills weekly. */
export const weekKey = (key: string): string => {
  const [y, m, d] = key.split('-').map(Number)
  const offset = (new Date(y, m - 1, d).getDay() + 6) % 7
  return shiftDay(key, -offset)
}

/** Length of the run of streak days that ends exactly on `key`. */
export function streakEndingAt(days: Set<string>, key: string): number {
  let n = 0
  let cursor = key
  while (days.has(cursor)) {
    n += 1
    cursor = shiftDay(cursor, -1)
  }
  return n
}

/** A `YYYY-MM-DD` key as a day count, for calendar-safe adjacency checks. */
const dayOrdinal = (key: string): number => {
  const [y, m, d] = key.split('-').map(Number)
  return Math.round(Date.UTC(y, m - 1, d) / 86_400_000)
}

/** The longest run of consecutive completed-practice days ever recorded. */
export function longestStreak(
  log: PracticeSession[],
  covered: readonly string[] = [],
): number {
  const days = [...streakDays(log, covered)].sort()
  if (days.length === 0) return 0

  let best = 1
  let run = 1
  for (let i = 1; i < days.length; i += 1) {
    run = dayOrdinal(days[i]) - dayOrdinal(days[i - 1]) === 1 ? run + 1 : 1
    if (run > best) best = run
  }
  return best
}

/** Distinct practiced days within the last `n` days, for a mini calendar. */
export function recentPracticeDays(
  log: PracticeSession[],
  n = 7,
  covered: readonly string[] = [],
): boolean[] {
  const days = streakDays(log, covered)
  const out: boolean[] = []
  const cursor = new Date()
  cursor.setDate(cursor.getDate() - (n - 1))
  for (let i = 0; i < n; i += 1) {
    out.push(days.has(localDayKey(cursor)))
    cursor.setDate(cursor.getDate() + 1)
  }
  return out
}
