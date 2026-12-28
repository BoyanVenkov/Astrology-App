import type { Extras, Mood, MoodEntry, PracticeSession, Progress } from '../types/resonance'
import { lightOnDay } from './progress'
import { isBright } from './moodPatterns'
import { weekDays, weekStart } from './weekly'
import { localDayKey } from './timezone'

/**
 * The weekly review (v25): every Sunday (and on Monday, for the week just
 * gone) — moods, practice, cards drawn and Light, as one card you can share.
 */

export interface WeekReview {
  monday: string
  days: string[]
  checkIns: number
  topMood: Mood | null
  brightShare: number
  /** One mood (or null) per day, Monday → Sunday. */
  moodByDay: (Mood | null)[]
  practices: number
  minutes: number
  cards: string[]
  light: number
}

/** Which week to review today: this one on Sunday, last week on Monday, otherwise none. */
export function reviewWeek(today: string = localDayKey()): string | null {
  const wd = new Date(`${today}T12:00:00`).getDay()
  const monday = weekStart(today)
  if (wd === 0) return monday
  if (wd === 1) {
    const d = new Date(`${monday}T12:00:00Z`)
    d.setUTCDate(d.getUTCDate() - 7)
    return d.toISOString().slice(0, 10)
  }
  return null
}

export function weekReview(
  monday: string,
  s: { progress: Progress; moodLog: MoodEntry[]; sessionLog: PracticeSession[]; extras: Extras },
): WeekReview {
  const days = weekDays(monday)
  const set = new Set(days)
  const moods = s.moodLog.filter((m) => set.has(m.day))
  const counts = new Map<Mood, number>()
  for (const m of moods) counts.set(m.mood, (counts.get(m.mood) ?? 0) + 1)
  const topMood = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null
  const sessions = s.sessionLog.filter((x) => x.completed && set.has(x.day))
  return {
    monday,
    days,
    checkIns: moods.length,
    topMood,
    brightShare: moods.length ? moods.filter((m) => isBright(m.mood)).length / moods.length : 0,
    moodByDay: days.map((d) => moods.filter((m) => m.day === d).at(-1)?.mood ?? null),
    practices: sessions.length,
    minutes: sessions.reduce((n, x) => n + x.minutes, 0),
    cards: days.map((d) => s.extras.draws[d]?.tarot).filter((c): c is string => !!c),
    light: days.reduce((n, d) => n + lightOnDay(s.progress, d), 0) + (s.progress.weekly?.[monday] ?? 0),
  }
}
