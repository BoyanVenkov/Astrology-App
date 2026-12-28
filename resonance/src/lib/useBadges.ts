import { useMemo } from 'react'
import { useAppStore } from '../store/useAppStore'
import { badgeProgress, type BadgeProgress } from './badges'

/** Everything the badge rules read, straight from the store. */
export function useBadges(): { have: Record<string, string>; met: Record<string, BadgeProgress> } {
  const progress = useAppStore((s) => s.progress)
  const sessionLog = useAppStore((s) => s.sessionLog)
  const moodLog = useAppStore((s) => s.moodLog)
  const completedSessions = useAppStore((s) => s.completedSessions)
  const longestStreakEver = useAppStore((s) => s.longestStreakEver)
  const collection = useAppStore((s) => s.collection)
  const profile = useAppStore((s) => s.profile)
  const met = useMemo(
    () =>
      badgeProgress({ progress, sessionLog, moodLog, completedSessions, longestStreakEver, collection, profile }),
    [progress, sessionLog, moodLog, completedSessions, longestStreakEver, collection, profile],
  )
  return { have: progress.badges ?? {}, met }
}
