import { Capacitor } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import * as Astronomy from 'astronomy-engine'
import type { NotificationPreferences } from '../types/resonance'
import { nextMoonSignChanges } from './ephemeris'
import { signLabel, transitTitle, type TFn } from './i18n'
import { upcomingVoidOfCourse } from './lunar'
import { computeDailyReading } from './astrology'
import { aspectNoteLabel } from './horoscope'
import { loadReadingLibrary, lookupReading, type ReadingEntry, type ReadingLibrary } from './readings'
import { practiceStreak, practicedToday } from './streak'
import { localDayKey } from './timezone'
import { moonCycle, moonNotifyTime, moonSignAt } from './moonStamps'
import { track } from './analytics'
import { useAppStore } from '../store/useAppStore'

/**
 * Local notifications, all computed on-device from the ephemeris — no server.
 * A no-op on the web; the real thing runs in the Capacitor build.
 *
 * Everything is scheduled as an **inexact** alarm (`isExactNotification: false`)
 * so Android 12+ never yanks the user to the system "Alarms & reminders" screen,
 * and `allowWhileIdle` so Doze doesn't defer them indefinitely. A morning nudge
 * landing a few minutes late is fine; reliability matters more than the second.
 */

const isNative = (): boolean => {
  try {
    return Capacitor.isNativePlatform()
  } catch {
    return false
  }
}

const CHANNEL_ID = 'resonance-default'

/** Android 8+: notifications need a channel, and its importance is fixed at
 *  creation — so make sure a HIGH one exists before scheduling anything. */
async function ensureChannel(): Promise<void> {
  if (Capacitor.getPlatform() !== 'android') return
  await LocalNotifications.createChannel({
    id: CHANNEL_ID,
    name: 'Resonance',
    description: 'Readings, wind-downs and sky events',
    importance: 4, // IMPORTANCE_HIGH — makes a sound, can pop as a heads-up
    visibility: 1,
  }).catch(() => undefined)
}

interface Scheduled {
  id: number
  title: string
  body: string
  schedule: { at: Date } | { on: { hour: number; minute: number } }
}

// Fixed id ranges so we can cancel cleanly and never collide.
const ID_CONFIRM = 99
const ID_LEGACY = [100, 101] // the old repeating morning / evening alarms
const ID_MORNING = 1000 // 1000..1013 — one per day, written from that day's sky
const ID_EVENING = 1100 // 1100..1113
const ID_BIRTHDAY = 1200
const ID_MOON_PHASE = 200 // 200..205
const ID_MOON_SIGN = 300 // 300..305
const ID_VOC = 400 // 400..402

/** How far ahead the personal messages are written. Refreshed on every app
 *  open and every finished practice, so in practice it never runs dry. */
const DAYS_AHEAD = 14
/** Never more than this many notifications on one calendar day. */
const DAILY_CAP = 2

const parseHM = (hm: string): { hour: number; minute: number } => {
  const [h, m] = hm.split(':').map(Number)
  return { hour: Number.isFinite(h) ? h : 8, minute: Number.isFinite(m) ? m : 0 }
}

const atLocal = (base: Date, dayOffset: number, hm: { hour: number; minute: number }): Date =>
  new Date(base.getFullYear(), base.getMonth(), base.getDate() + dayOffset, hm.hour, hm.minute)

interface Headline {
  /** "Venus trine your Sun" */
  label: string
  /** The hand-written entry for that contact, when the library has one. */
  entry: ReadingEntry | null
}

type Ranked = Scheduled & { priority: number }

function buildSchedule(
  prefs: NotificationPreferences,
  t: TFn,
  state: ReturnType<typeof useAppStore.getState>,
  lib: ReadingLibrary | null,
): Scheduled[] {
  const now = new Date()
  const out: Ranked[] = []
  const { profile, currentLocation, sessionLog } = state
  const covered = state.streakGuard.covered
  const hasNatal = profile != null

  // The day's strongest contact, read from the real ephemeris for that day.
  const headlines = new Map<string, Headline>()
  const headlineFor = (at: Date): Headline => {
    const key = localDayKey(at)
    const hit = headlines.get(key)
    if (hit) return hit
    const reading = computeDailyReading(profile, at, currentLocation)
    const top = reading.aspects[0]
    const h: Headline =
      hasNatal && top
        ? { label: aspectNoteLabel(top, true, t), entry: lookupReading(lib, top) }
        : { label: transitTitle(reading.transit, t), entry: null }
    headlines.set(key, h)
    return h
  }

  const birthdayMD = profile?.date.slice(5) ?? null // "MM-DD"
  const isBirthday = (d: Date): boolean => birthdayMD != null && localDayKey(d).slice(5) === birthdayMD

  if (prefs.dailyReading) {
    const hm = parseHM(prefs.dailyReadingTime)
    for (let d = 0; d < DAYS_AHEAD; d += 1) {
      const at = atLocal(now, d, hm)
      if (at <= now) continue
      if (isBirthday(at)) {
        out.push({
          id: ID_BIRTHDAY,
          title: t('notif.birthday.title'),
          body: t('notif.birthday.body'),
          schedule: { at: atLocal(now, d, { hour: Math.max(hm.hour, 9), minute: 0 }) },
          priority: 5,
        })
        continue
      }
      const h = headlineFor(at)
      out.push({
        id: ID_MORNING + d,
        title: h.entry?.title ?? t('notif.daily.title'),
        body: h.entry
          ? `${h.label} · ${h.entry.action}`
          : t('notif.daily.bodyAspect', { aspect: h.label }),
        schedule: { at },
        priority: 3,
      })
    }
  }

  if (prefs.eveningWind) {
    const hm = parseHM(prefs.eveningWindTime)
    const streak = practiceStreak(sessionLog, covered)
    const doneToday = practicedToday(sessionLog)
    for (let d = 0; d < DAYS_AHEAD; d += 1) {
      const at = atLocal(now, d, hm)
      if (at <= now) continue
      const tomorrow = headlineFor(atLocal(now, d + 1, parseHM(prefs.dailyReadingTime)))
      // only tonight can know whether today's practice is still open
      const saveStreak = d === 0 && !doneToday && streak >= 2
      out.push({
        id: ID_EVENING + d,
        title: saveStreak ? t('notif.streak.title', { n: streak }) : t('notif.teaser.title'),
        body: saveStreak
          ? t('notif.streak.body', { aspect: tomorrow.entry?.title ?? tomorrow.label })
          : tomorrow.entry
            ? `${tomorrow.label}: ${tomorrow.entry.title}`
            : t('notif.teaser.bodyFallback', { aspect: tomorrow.label }),
        schedule: { at },
        priority: 2,
      })
    }
  }

  if (prefs.moonPhases) {
    // New Moon: time to set this cycle's intention (Moon Stamp).
    // Full Moon: time to seal it, but only when an intention was set.
    const stamps = state.extras.moonStamps
    let idx = 0
    for (const deg of [0, 180]) {
      // a phase late last night still has its 9:00 slot ahead
      let search = new Date(now.getTime() - 16 * 60 * 60 * 1000)
      let pushed = 0
      for (let i = 0; i < 3 && pushed < 2; i += 1) {
        const hit = Astronomy.SearchMoonPhase(deg, search, 40)
        if (!hit) break
        search = new Date(hit.date.getTime() + 24 * 60 * 60 * 1000)
        const at = moonNotifyTime(hit.date)
        if (at <= now) continue
        const sign = signLabel(moonSignAt(hit.date), t)
        let body = t('notif.newMoon.body')
        if (deg === 180) {
          const stamp = stamps[moonCycle(new Date(hit.date.getTime() + 60_000)).key]
          body = stamp?.intention && !stamp.sealed ? t('notif.fullMoon.bodySeal') : t('notif.fullMoon.body')
        }
        out.push({
          id: ID_MOON_PHASE + idx,
          title: deg === 0 ? t('notif.newMoon.title', { sign }) : t('notif.fullMoon.title', { sign }),
          body,
          schedule: { at },
          priority: 4,
        })
        idx += 1
        pushed += 1
      }
    }
  }

  if (prefs.moonSignChange) {
    nextMoonSignChanges(now, 4).forEach((change, i) => {
      out.push({
        id: ID_MOON_SIGN + i,
        title: t('notif.moonSign.title', { sign: signLabel(change.sign, t) }),
        body: t('notif.moonSign.body'),
        schedule: { at: change.at },
        priority: 1,
      })
    })
  }

  if (prefs.voidOfCourse) {
    upcomingVoidOfCourse(now, 3).forEach((voc, i) => {
      // 30 min ahead — enough lead that a Doze-delayed inexact alarm still
      // lands before the void actually starts.
      const fireAt = new Date(voc.since.getTime() - 30 * 60_000)
      if (fireAt.getTime() <= now.getTime()) return
      out.push({
        id: ID_VOC + i,
        title: t('notif.voc.title'),
        body: t('notif.voc.body'),
        schedule: { at: fireAt },
        priority: 1,
      })
    })
  }

  // The two-a-day cap: on a crowded day the rarer, bigger moments win
  // (birthday > Moon phase > morning > evening > the minor Moon alerts).
  const byDay = new Map<string, Ranked[]>()
  for (const n of out) {
    const at = 'at' in n.schedule ? n.schedule.at : now
    const key = localDayKey(at)
    byDay.set(key, [...(byDay.get(key) ?? []), n])
  }
  return [...byDay.values()].flatMap((list) =>
    list
      .sort((a, b) => b.priority - a.priority)
      .slice(0, DAILY_CAP)
      .map(({ priority: _p, ...n }) => n),
  )
}

// ID_CONFIRM is deliberately absent: it's a fire-once "it works" toast shown
// straight after the permission grant, and `syncNotifications` runs immediately
// after that — cancelling it here would dismiss it before it's seen.
const ALL_IDS = [
  ...ID_LEGACY,
  ...Array.from({ length: DAYS_AHEAD }, (_, i) => ID_MORNING + i),
  ...Array.from({ length: DAYS_AHEAD }, (_, i) => ID_EVENING + i),
  ID_BIRTHDAY,
  ...Array.from({ length: 6 }, (_, i) => ID_MOON_PHASE + i),
  ...Array.from({ length: 6 }, (_, i) => ID_MOON_SIGN + i),
  ...Array.from({ length: 3 }, (_, i) => ID_VOC + i),
]

/**
 * Re-schedule everything to match `prefs` and the user's current chart /
 * practice log. Safe to call often. Never asks for permission itself — that
 * only happens on the onboarding step or the Settings switch, so a fresh
 * install is never ambushed by a system dialog on launch.
 */
export async function syncNotifications(
  prefs: NotificationPreferences,
  t: TFn,
): Promise<void> {
  if (!isNative()) return

  await LocalNotifications.cancel({
    notifications: ALL_IDS.map((id) => ({ id })),
  }).catch(() => undefined)

  if (!prefs.enabled) return

  const perm = await LocalNotifications.checkPermissions().catch(() => null)
  if (!perm || perm.display !== 'granted') return

  await ensureChannel()

  const state = useAppStore.getState()
  const lib = await loadReadingLibrary(state.locale)
  const items = buildSchedule(prefs, t, state, lib)
  if (items.length === 0) return

  await LocalNotifications.schedule({
    notifications: items.map((n) => ({
      id: n.id,
      title: n.title,
      body: n.body,
      channelId: CHANNEL_ID,
      schedule: {
        ...n.schedule,
        allowWhileIdle: true,
      },
      // never bounce the user to the system "Alarms & reminders" screen
      isExactNotification: false,
    })),
  }).catch(() => undefined)
}

/**
 * Turn notifications on: ask for permission, and if granted fire one straight
 * away so the user actually sees it work (the scheduled ones may be hours off).
 * Returns whether permission is granted.
 */
export async function enableNotifications(t: TFn): Promise<boolean> {
  if (!isNative()) return true
  const res = await LocalNotifications.requestPermissions().catch(() => null)
  track('notif_permission', { granted: res?.display === 'granted' })
  if (res?.display !== 'granted') return false

  await ensureChannel()
  // No `schedule` → the plugin delivers it right now, so the user sees proof
  // it works without waiting on an alarm.
  await LocalNotifications.schedule({
    notifications: [
      {
        id: ID_CONFIRM,
        title: t('notif.confirm.title'),
        body: t('notif.confirm.body'),
        channelId: CHANNEL_ID,
      },
    ],
  }).catch(() => undefined)
  return true
}
