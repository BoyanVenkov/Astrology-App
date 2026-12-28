import { useEffect } from 'react'
import { App as CapApp } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { supabase } from './supabase'
import { localDayKey } from './timezone'
import { useAppStore } from '../store/useAppStore'
import type { TabKey } from '../types/resonance'

/**
 * Anonymous usage stats, stored in our own Supabase (`app_events`).
 *
 * - Each install gets a random id. No account id, name, email, birth data or
 *   location is ever sent: only the event name and a few counters.
 * - Collected only in the real Android app (never in the browser or dev
 *   builds) and only while "Anonymous usage stats" is on in Settings.
 * - Events queue on the device and go up in small batches, so the app works
 *   the same offline; if the table is missing the queue simply waits (capped).
 *
 * The SQL that creates the table is in `supabase/app_events.sql`.
 */

type Props = Record<string, string | number | boolean | null>

interface QueuedEvent {
  device_id: string
  name: string
  props: Props
  app_version: string | null
  locale: string
  created_at: string
}

const DEVICE_KEY = 'resonance-device'
const QUEUE_KEY = 'resonance-events'
const INSTALL_KEY = 'resonance-install-day'
const MAX_QUEUE = 300
const BATCH = 50
/** A return to the app after this long counts as a new open. */
const NEW_OPEN_MS = 30 * 60 * 1000

let appVersion: string | null = null
let flushTimer: number | undefined
let flushing = false
let lastOpenAt = 0

const enabled = (): boolean =>
  import.meta.env.PROD && Capacitor.isNativePlatform() && !useAppStore.getState().statsOff

const store = {
  get(key: string): string | null {
    try {
      return localStorage.getItem(key)
    } catch {
      return null
    }
  },
  set(key: string, value: string): void {
    try {
      localStorage.setItem(key, value)
    } catch {
      /* storage full or blocked: stats are best-effort */
    }
  },
}

function deviceId(): string {
  let id = store.get(DEVICE_KEY)
  if (!id) {
    id =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
            const r = (Math.random() * 16) | 0
            return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16)
          })
    store.set(DEVICE_KEY, id)
  }
  return id
}

/**
 * The day this install started. People who used the app before stats existed
 * get the earliest day in their own history, so day-N numbers stay honest.
 */
function installDay(): string {
  const saved = store.get(INSTALL_KEY)
  if (saved) return saved
  const s = useAppStore.getState()
  const days = [
    localDayKey(),
    ...s.sessionLog.slice(0, 1).map((x) => localDayKey(new Date(x.at))),
    ...s.moodLog.slice(0, 1).map((x) => x.day),
  ].sort()
  store.set(INSTALL_KEY, days[0])
  return days[0]
}

const daysBetween = (a: string, b: string): number =>
  Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86_400_000)

function readQueue(): QueuedEvent[] {
  try {
    const q = JSON.parse(store.get(QUEUE_KEY) ?? '[]')
    return Array.isArray(q) ? q : []
  } catch {
    return []
  }
}
const writeQueue = (q: QueuedEvent[]): void => store.set(QUEUE_KEY, JSON.stringify(q.slice(-MAX_QUEUE)))

async function flush(): Promise<void> {
  if (flushing || !enabled()) return
  const queue = readQueue()
  if (!queue.length) return
  flushing = true
  try {
    const batch = queue.slice(0, BATCH)
    const { error } = await supabase().from('app_events').insert(batch)
    if (!error) {
      // events tracked while the request was in flight stay queued
      writeQueue(readQueue().slice(batch.length))
      if (readQueue().length) scheduleFlush(2000)
    }
  } catch {
    /* offline: try again later */
  } finally {
    flushing = false
  }
}

function scheduleFlush(ms = 15_000): void {
  window.clearTimeout(flushTimer)
  flushTimer = window.setTimeout(() => void flush(), ms)
}

/** Record one anonymous event (a no-op outside the Android app or when switched off). */
export function track(name: string, props: Props = {}): void {
  if (!enabled()) return
  const q = readQueue()
  q.push({
    device_id: deviceId(),
    name,
    props,
    app_version: appVersion,
    locale: useAppStore.getState().locale,
    created_at: new Date().toISOString(),
  })
  writeQueue(q)
  scheduleFlush()
}

function trackOpen(): void {
  const s = useAppStore.getState()
  lastOpenAt = Date.now()
  track('app_open', {
    dsi: daysBetween(installDay(), localDayKey()),
    tier: s.tier,
    practices: s.completedSessions,
    chart: !!s.profile,
    notif: s.notifications.enabled,
  })
}

/**
 * Mount once in App: logs opens and the key actions by watching the store, so
 * feature code doesn't need tracking calls sprinkled through it.
 */
export function useAnalytics(screen: string): void {
  useEffect(() => {
    if (!enabled()) return
    let live = true
    void CapApp.getInfo()
      .then((info) => {
        appVersion = `${info.version} (${info.build})`
      })
      .catch(() => undefined)
      .finally(() => {
        if (!live) return
        trackOpen()
        void flush()
      })

    const handle = CapApp.addListener('appStateChange', ({ isActive }) => {
      if (isActive) {
        if (Date.now() - lastOpenAt > NEW_OPEN_MS) trackOpen()
      } else {
        void flush()
      }
    })

    const unsub = useAppStore.subscribe((s, prev) => {
      // compare the newest entry (the log is capped, so its length can stay
      // flat), and skip entries that arrived old through cloud sync
      const last = s.sessionLog[s.sessionLog.length - 1]
      const prevLast = prev.sessionLog[prev.sessionLog.length - 1]
      if (last && last.at !== prevLast?.at && Date.now() - Date.parse(last.at) < 10 * 60_000) {
        track('practice_done', {
            kind: last.kind,
            minutes: last.minutes,
            completed: last.completed,
          })
      }
      const today = localDayKey()
      const mood = s.moodLog.find((m) => m.day === today)
      const prevMood = prev.moodLog.find((m) => m.day === today)
      if (mood && mood.mood !== prevMood?.mood) track('mood_checkin', { mood: mood.mood })
      if (s.tarotDrawnDay !== prev.tarotDrawnDay) track('tarot_draw')
      if (s.runeDrawnDay !== prev.runeDrawnDay) track('rune_draw')
      if (s.onboardingComplete && !prev.onboardingComplete)
        track('onboarding_done', { chart: !!s.profile })
      if (s.tier !== prev.tier) track('tier_change', { tier: s.tier })
      if (s.locale !== prev.locale) track('language', { locale: s.locale })
      if (s.notifications.enabled !== prev.notifications.enabled)
        track('notif_toggle', { on: s.notifications.enabled })
    })

    return () => {
      live = false
      void handle.then((h) => h.remove())
      unsub()
    }
  }, [])

  useEffect(() => {
    track('screen', { name: screen })
  }, [screen])
}

/** Screen name for stats: the pushed screen if any, else the tab. */
export const screenName = (tab: TabKey, sub: string | null): string => sub ?? tab
