import { useEffect } from 'react'
import { Capacitor } from '@capacitor/core'
import { useAppStore } from '../store/useAppStore'
import { practiceStreak } from './streak'
import { track } from './analytics'
import { localDayKey } from './timezone'

/** The streak that earns the ask: a week in a row means the app is working for them. */
export const REVIEW_STREAK = 7

/**
 * Ask for a Play rating once — the moment a 7-day practice streak is
 * reached (a good moment, never after something went wrong). Google's
 * in-app review sheet decides itself whether to show; we never gate it
 * behind a "do you like us?" question (Play policy).
 */
export function useReviewPrompt() {
  const sessionLog = useAppStore((s) => s.sessionLog)
  const covered = useAppStore((s) => s.streakGuard.covered)
  const asked = useAppStore((s) => s.extras.reviewAsked)
  const patch = useAppStore((s) => s.patchExtras)

  useEffect(() => {
    if (asked || !Capacitor.isNativePlatform()) return
    if (practiceStreak(sessionLog, covered) < REVIEW_STREAK) return
    // let the session-complete moment land first
    const id = window.setTimeout(() => {
      patch((e) => ({ ...e, reviewAsked: localDayKey() }))
      track('review_prompt')
      void import('@capawesome/capacitor-app-review')
        .then(({ AppReview }) => AppReview.requestReview())
        .catch((e) => console.warn('review: request failed', e))
    }, 2500)
    return () => window.clearTimeout(id)
  }, [asked, sessionLog, covered, patch])
}
