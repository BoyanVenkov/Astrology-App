import { Capacitor, registerPlugin } from '@capacitor/core'
import { computeDailyReading } from './astrology'
import { aspectNoteLabel } from './horoscope'
import { phaseLabel, transitTitle, type TFn } from './i18n'
import { loadReadingLibrary, lookupReading } from './readings'
import { practiceStreak } from './streak'
import { localDayKey } from './timezone'
import { useAppStore } from '../store/useAppStore'

/**
 * The Android home-screen widget ("Resonance · Today"). The widget itself is
 * native (android/…/ResonanceWidget.java) and only displays what we hand it:
 * the next few days' hand-written headline, written here from the real sky,
 * so it stays right for a week even if the app isn't opened.
 */

interface WidgetDay {
  /** "Today · Waxing Crescent" */
  eyebrow: string
  title: string
  line: string
}

interface WidgetBridgePlugin {
  update(o: { days: string; streak: string; fallback: string }): Promise<void>
  pin(): Promise<{ requested: boolean }>
}

const WidgetBridge = registerPlugin<WidgetBridgePlugin>('WidgetBridge')

const DAYS = 7

export async function syncWidget(t: TFn): Promise<void> {
  if (Capacitor.getPlatform() !== 'android') return
  const state = useAppStore.getState()
  const { profile, currentLocation, sessionLog } = state
  const lib = await loadReadingLibrary(state.locale)
  const now = new Date()
  const days: Record<string, WidgetDay> = {}
  for (let d = 0; d < DAYS; d += 1) {
    const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, 9)
    const reading = computeDailyReading(profile, at, currentLocation)
    const top = reading.aspects[0]
    const entry = profile && top ? lookupReading(lib, top) : null
    const label = profile && top ? aspectNoteLabel(top, true, t) : transitTitle(reading.transit, t)
    days[localDayKey(at)] = {
      eyebrow: `${d === 0 ? t('common.today') : at.toLocaleDateString(state.locale, { weekday: 'long' })} · ${phaseLabel(reading.transit.moonPhase, t)}`,
      title: entry?.title ?? label,
      line: entry ? entry.action : label,
    }
  }
  const streak = practiceStreak(sessionLog, state.streakGuard.covered)
  await WidgetBridge.update({
    days: JSON.stringify(days),
    streak: streak >= 2 ? t('wid.streak', { n: streak }) : '',
    fallback: t('wid.fallback'),
  }).catch((e) => console.warn('widget: update failed', e))
}

/** The widget lives on Android only. */
export const widgetSupported = () => Capacitor.getPlatform() === 'android'

/** Ask the launcher to add the widget; false if the launcher can't (then: long-press the home screen). */
export async function pinWidget(t: TFn): Promise<boolean> {
  if (!widgetSupported()) return false
  await syncWidget(t)
  const r = await WidgetBridge.pin().catch(() => ({ requested: false }))
  return r.requested
}
