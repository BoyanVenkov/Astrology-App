import { useEffect, useMemo } from 'react'
import { useAppStore } from '../store/useAppStore'
import {
  LEVELS,
  levelFor,
  lightOnDay,
  ritualDone,
  ritualSteps,
  roman,
  totalLight,
  type Level,
} from './progress'
import { localDayKey } from './timezone'
import type { TFn } from './i18n'
import type { MessageKey } from './locales/en'
import type { ChakraKey } from '../types/resonance'

/** Everything the screens need about the user's path, for today. */
export function usePath() {
  const progress = useAppStore((s) => s.progress)
  return useMemo(() => {
    const day = localDayKey()
    const light = totalLight(progress)
    const level = levelFor(light)
    const today = progress.days[day]
    return {
      light,
      level,
      steps: ritualSteps(today),
      ritualDone: ritualDone(today),
      gift: progress.gifts[day] ?? 0,
      todayLight: lightOnDay(progress, day),
      quests: progress.quests,
    }
  }, [progress])
}

export const chakraName = (key: ChakraKey, t: TFn): string => t(`chakra.${key}` as MessageKey)

/** "Healer", or "Luminary II" past Crown. */
export const levelTitle = (level: Level, t: TFn): string =>
  level.luminary
    ? `${t('path.title.luminary')} ${roman(level.luminary)}`
    : t(`path.title.${level.index}` as MessageKey)

/** The name of the next stage ("Throat", or "Luminary III"). */
export const nextName = (level: Level, t: TFn): string => {
  const i = level.index + 1
  if (i < LEVELS.length) return chakraName(LEVELS[i].chakra, t)
  return `${t('path.title.luminary')} ${roman(i - LEVELS.length + 1)}`
}

/** Record Beginner's Path quests as soon as they're met. */
export function useQuestSync(): void {
  const syncQuests = useAppStore((s) => s.syncQuests)
  const profile = useAppStore((s) => s.profile)
  const sessions = useAppStore((s) => s.sessionLog.length)
  const moods = useAppStore((s) => s.moodLog.length)
  const notif = useAppStore((s) => s.notifications.enabled)
  const progress = useAppStore((s) => s.progress)
  const syncCollect = useAppStore((s) => s.syncCollect)
  const collection = useAppStore((s) => s.collection)
  useEffect(() => {
    syncQuests()
  }, [syncQuests, profile, sessions, moods, notif, progress.days])
  // weekly challenges + badges: after the quests, and whenever a find lands
  useEffect(() => {
    syncCollect()
  }, [syncCollect, profile, sessions, moods, progress.days, progress.quests, collection])
}
