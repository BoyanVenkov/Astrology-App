import type {
  ChakraKey,
  Mood,
  MoodEntry,
  PracticeSession,
} from '../types/resonance'
import { chakraColor } from './resonanceData'
import {
  practiceStreak,
  practicedToday,
  recentPracticeDays,
} from './streak'
import { localDayKey } from './timezone'

export interface MoodMeta {
  label: string
  color: string
  phrase: string
  /** Contribution to the aura score (today = full, yesterday = half). */
  lift: number
}

export const MOOD_META: Record<Mood, MoodMeta> = {
  // the check-in grid reads in this order: 4 rows of 3, high energy → wired
  bright: { label: 'Bright', color: '#e9c469', phrase: 'Bright & energised', lift: 0.12 },
  inspired: { label: 'Inspired', color: '#fdba74', phrase: 'Inspired & creative', lift: 0.11 },
  loving: { label: 'Loving', color: '#f472b6', phrase: 'Loving & open-hearted', lift: 0.1 },
  calm: { label: 'Calm', color: '#34d399', phrase: 'Calm & settled', lift: 0.07 },
  clear: { label: 'Clear', color: '#38bdf8', phrase: 'Clear & focused', lift: 0.07 },
  grateful: { label: 'Grateful', color: '#a3e635', phrase: 'Grateful & full', lift: 0.09 },
  tired: { label: 'Tired', color: '#94a3b8', phrase: 'Tired & depleted', lift: -0.07 },
  heavy: { label: 'Heavy', color: '#7c3aed', phrase: 'Heavy or low', lift: -0.06 },
  lonely: { label: 'Lonely', color: '#5b8cff', phrase: 'Lonely or far away', lift: -0.06 },
  anxious: { label: 'Anxious', color: '#f87171', phrase: 'Anxious or wired', lift: -0.08 },
  frustrated: { label: 'Frustrated', color: '#ea580c', phrase: 'Frustrated or angry', lift: -0.07 },
  overwhelmed: { label: 'Overwhelmed', color: '#d946ef', phrase: 'Overwhelmed', lift: -0.08 },
}

export const MOOD_LIST = Object.keys(MOOD_META) as Mood[]

export interface AuraState {
  /** Overall vitality, 0–1 — drives the aura's size, glow and particle count. */
  score: number
  hue: string
  streak: number
  practicedToday: boolean
  /** Practiced days in the last 7. */
  recentDays: number
  mood: Mood | null
  /** The latest mood is from today or yesterday. */
  moodFresh: boolean
  /** Today's mood says to keep the day restorative (tired / heavy). */
  needsRest: boolean
}

const yesterdayKey = (): string => {
  const d = new Date()
  d.setDate(d.getDate() - 1)
  return localDayKey(d)
}

/**
 * Translates practice consistency + the latest mood into a single 0–1 score.
 * Consistency is the backbone; a fresh mood nudges it up or down.
 */
export function computeAura(
  focusChakra: ChakraKey,
  sessionLog: PracticeSession[],
  moodLog: MoodEntry[],
  /** Moon-Shield / relit days, which count toward the streak. */
  covered: readonly string[] = [],
): AuraState {
  const streak = practiceStreak(sessionLog, covered)
  const today = practicedToday(sessionLog)
  const recentDays = recentPracticeDays(sessionLog, 7, covered).filter(Boolean).length

  const latest = moodLog.length > 0 ? moodLog[moodLog.length - 1] : null
  const todayKey = localDayKey()
  const moodFresh =
    latest != null && (latest.day === todayKey || latest.day === yesterdayKey())
  const moodLift =
    latest && moodFresh
      ? MOOD_META[latest.mood].lift * (latest.day === todayKey ? 1 : 0.5)
      : 0

  let score = 0.22
  score += today ? 0.2 : 0
  score += Math.min(recentDays / 7, 1) * 0.26
  score += Math.min(streak / 10, 1) * 0.2
  score += moodLift
  score = Math.max(0.08, Math.min(1, score))

  const todayMood = latest && latest.day === todayKey ? latest.mood : null

  return {
    score,
    hue: chakraColor(focusChakra),
    streak,
    practicedToday: today,
    recentDays,
    mood: latest?.mood ?? null,
    moodFresh,
    needsRest: todayMood === 'tired' || todayMood === 'heavy',
  }
}

// `auraLabel` moved to `lib/i18n` (it needs the translator).
