import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import type {
  Collection,
  Extras,
  MoonStamp,
  Progress,
  AstrologicalTransit,
  AudioMode,
  AudioPreferences,
  BiometricReading,
  BirthProfile,
  BreathPatternKey,
  ChakraState,
  Crystal,
  GeoPoint,
  Locale,
  MoodEntry,
  NotificationPreferences,
  OracleReadingCache,
  PracticeSession,
  PremiumTier,
  ResonanceSession,
  SavedPerson,
  StreakGuard,
  SolfeggioFrequency,
} from '../types/resonance'
import { computeDailyReading, type Aspect } from '../lib/astrology'
import type { BodyName, BodyPosition } from '../lib/ephemeris'
import type { ChartAngles } from '../lib/houses'
import {
  longestStreak,
  shiftDay,
  streakDays,
  streakEndingAt,
  weekKey,
} from '../lib/streak'
import { localDayKey } from '../lib/timezone'
import { recordWeekly } from '../lib/weekly'
import { EMPTY_EXTRAS, logDraw, mergeExtras, normalizeExtras } from '../lib/extras'
import { badgeProgress, recordBadges } from '../lib/badges'
import {
  EMPTY_COLLECTION,
  collect,
  collectMany,
  isGildedDraw,
  mergeCollections,
  normalizeCollection,
} from '../lib/collection'
import {
  EMPTY_PROGRESS,
  backfillProgress,
  mergeProgress,
  noteDay,
  questsMet,
  recordQuests,
  ritualDone,
  rollGift,
} from '../lib/progress'

const DEFAULT_AUDIO: AudioPreferences = {
  masterVolume: 0.5,
  ambientPadEnabled: true,
  ambientPadLevel: 0.12,
  fadeSeconds: 2,
  breathVoice: true,
}

const DEFAULT_NOTIFICATIONS: NotificationPreferences = {
  // on by default — Android 13+ still asks once, on the onboarding step
  enabled: true,
  dailyReading: true,
  dailyReadingTime: '08:00',
  moonPhases: true,
  moonSignChange: false,
  // off by default for new users: it would break the two-a-day cap
  voidOfCourse: false,
  eveningWind: true,
  eveningWindTime: '21:00',
}

const SESSION_LOG_CAP = 120

const EMPTY_GUARD: StreakGuard = {
  covered: [],
  shieldWeek: null,
  relight: null,
  relightMonth: null,
  notice: null,
}

const newSessionId = (): string =>
  globalThis.crypto?.randomUUID?.() ?? `session_${Date.now().toString(36)}`

/** Derived sky data — recomputed on every load + on the live-sky ticker, never persisted. */
export interface SkyState {
  aspects: Aspect[]
  sky: BodyPosition[]
  natal: BodyPosition[]
  natalAspects: Aspect[]
  angles: ChartAngles | null
  nowAngles: ChartAngles | null
  transitHouses: Partial<Record<BodyName, number>>
  hasLocation: boolean
  hasNatal: boolean
  /** epoch ms — when the sky/transit/reading was last computed. */
  skyComputedAt: number
}

/** Everything the daily transit computation produces, ready to spread into state. */
interface ReadingSlice extends SkyState {
  transit: AstrologicalTransit
  chakra: ChakraState
  dailyCrystals: Crystal[]
  suggestedPattern: BreathPatternKey
}

const readingSlice = (
  profile: BirthProfile | null,
  currentLocation: GeoPoint | null,
): ReadingSlice => {
  const reading = computeDailyReading(profile, new Date(), currentLocation)
  return {
    transit: reading.transit,
    chakra: reading.chakra,
    dailyCrystals: reading.crystals,
    suggestedPattern: reading.suggestedPattern,
    aspects: reading.aspects,
    sky: reading.sky,
    natal: reading.natal,
    natalAspects: reading.natalAspects,
    angles: reading.angles,
    nowAngles: reading.nowAngles,
    transitHouses: reading.transitHouses,
    hasLocation: reading.hasLocation,
    hasNatal: reading.hasNatal,
    skyComputedAt: Date.now(),
  }
}

const createSession = (): ResonanceSession & SkyState => {
  const slice = readingSlice(null, null)
  return {
    aspects: slice.aspects,
    sky: slice.sky,
    natal: slice.natal,
    natalAspects: slice.natalAspects,
    angles: slice.angles,
    nowAngles: slice.nowAngles,
    transitHouses: slice.transitHouses,
    hasLocation: slice.hasLocation,
    hasNatal: slice.hasNatal,
    skyComputedAt: slice.skyComputedAt,
    id: newSessionId(),
    startedAt: new Date().toISOString(),
    chakra: slice.chakra,
    transit: slice.transit,
    frequency: slice.transit.recommendedFrequency,
    isPlaying: false,
    audioMode: 'tone',
    breathPattern: 'box',
    suggestedPattern: slice.suggestedPattern,
    dailyCrystals: slice.dailyCrystals,
    profile: null,
    onboardingComplete: false,
    audio: DEFAULT_AUDIO,
    completedSessions: 0,
    lastCompletedAt: null,
    sessionLog: [],
    moodLog: [],
    biometricLog: [],
    currentLocation: null,
    notifications: DEFAULT_NOTIFICATIONS,
    tier: 'free',
    tarotDrawnDay: null,
    runeDrawnDay: null,
    moodGateDay: null,
    streakRewardTier: 0,
    longestStreakEver: 0,
    people: [],
    authSkipped: false,
    // always start in English — the pre-sign-in language hint is how
    // non-English users are meant to pick their language, not auto-detection
    locale: 'en',
    langHintSeen: false,
    proWelcomeSeen: false,
    streakGuard: EMPTY_GUARD,
    notifAskSeen: false,
    oracleReading: null,
    pronounGender: 'unspecified',
    collection: EMPTY_COLLECTION,
    statsOff: false,
    progress: EMPTY_PROGRESS,
    auraGlow: null,
    extras: EMPTY_EXTRAS,
  }
}

interface ResonanceActions {
  /** Set the chakra currently in focus. */
  setChakraState: (chakra: ChakraState) => void
  /** Apply an astrological transit; also suggests a tone when idle. */
  setTransit: (transit: AstrologicalTransit) => void
  /** Choose a Solfeggio tone. */
  setFrequency: (frequency: SolfeggioFrequency) => void
  /** Choose the guided breath pattern. */
  setBreathPattern: (key: BreathPatternKey) => void
  /** Reflect the audio engine's play/stop state. */
  toggleAudio: (isPlaying: boolean) => void
  /** Switch the engine between the pure tone and breath sounds. */
  setAudioMode: (mode: AudioMode) => void
  /** Patch audio preferences. */
  updateAudioPreferences: (prefs: Partial<AudioPreferences>) => void
  /** Record a finished (or abandoned) guided practice. */
  logPractice: (session: PracticeSession) => void
  /** Record today's mood check-in (replaces any earlier one for the same day). */
  logMood: (entry: MoodEntry) => void
  /** Record a body reading (replaces any earlier one for the same day). */
  logBiometrics: (reading: BiometricReading) => void
  /** Patch notification preferences. */
  updateNotificationPrefs: (prefs: Partial<NotificationPreferences>) => void
  /** Set the entitlement tier (called by the purchase flow / dev unlock). */
  setTier: (tier: PremiumTier) => void
  /** Update the current location and recompute the reading against it. */
  setCurrentLocation: (location: GeoPoint | null) => void
  /** Save natal data and recompute today's reading against it. */
  setProfile: (profile: BirthProfile) => void
  /** Re-open the birth-details form. */
  editProfile: () => void
  /** Continue without a natal chart (transit-only readings). */
  skipOnboarding: () => void
  /** Enter the app without signing in (the Welcome gate stops blocking). */
  skipAuth: () => void
  /** Change the UI language. */
  setLocale: (locale: Locale) => void
  /** Dismiss the Welcome-gate language-hint callout. */
  dismissLangHint: () => void
  /** Mark the one-time Pro welcome as shown. */
  seeProWelcome: () => void
  /** Spend the week's Moon Shield on a missed yesterday, or offer a relight. */
  guardStreak: () => void
  /** Mark the one-time notifications invite as shown. */
  seeNotifAsk: () => void
  /** Set the grammatical-gender hint used by the AI Horoscope in gendered languages. */
  setPronounGender: (g: ResonanceSession['pronounGender']) => void
  /** Cache the latest Oracle AI reading. */
  setOracleReading: (reading: OracleReadingCache | null) => void
  /** Recompute the daily transit / chakra / crystals (call when the day rolls over). */
  refreshDailyTransit: () => void
  /** Mark that today's daily tarot card has been turned (and add it to the collection). */
  markTarotDrawn: (cardId?: string) => void
  /** Mark that today's daily rune has been cast (and add it to the collection). */
  markRuneDrawn: (runeKey?: string) => void
  /** Switch anonymous usage stats off (true) or back on. */
  setStatsOff: (off: boolean) => void
  /** The day's reading was opened (earns Light once a day). */
  noteReading: () => void
  /** Open today's cosmic gift (once, after the ritual). Returns the Light it gave. */
  claimGift: () => number
  /** The celebration for this level has been shown. */
  seeLevel: (index: number) => void
  /** Record any Beginner's Path quests that are now met. */
  syncQuests: () => void
  /** Pay out finished weekly challenges and record newly earned badges. */
  syncCollect: () => void
  /** Wear an unlocked aura glow (null = the natural aura). */
  setAuraGlow: (glow: string | null) => void
  /** Update the v23–v25 extras slice. */
  patchExtras: (fn: (e: Extras) => Extras) => void
  /** Count one open of a Today feature (Today reorders around use). */
  noteUse: (feature: string) => void
  /** Save this cycle's new-Moon intention, or seal it at the full Moon. */
  stampMoon: (stamp: MoonStamp) => void
  /** Record that the user has seen the celebration for a streak milestone. */
  acknowledgeStreakReward: (tierDays: number) => void
  /** Mark today's mood gate handled (answered or skipped) so it stops asking. */
  dismissMoodGate: () => void
  /** Save someone for chart-compatibility readings. */
  addPerson: (person: SavedPerson) => void
  /** Forget a saved person. */
  removePerson: (id: string) => void
  /** Mark the current session finished and start a fresh one. */
  endSession: () => void
  /** Clear all locally persisted user data and start a fresh session. */
  clearLocalData: () => void
}

export type AppStore = ResonanceSession & SkyState & ResonanceActions

export const useAppStore = create<AppStore>()(
  persist(
    (set) => ({
      ...createSession(),

      setChakraState: (chakra) => set({ chakra }),

      setTransit: (transit) =>
        set((state) => ({
          transit,
          frequency: state.isPlaying
            ? state.frequency
            : transit.recommendedFrequency,
        })),

      setFrequency: (frequency) => set({ frequency }),

      setBreathPattern: (breathPattern) => set({ breathPattern }),

      toggleAudio: (isPlaying) => set({ isPlaying }),

      setAudioMode: (audioMode) => set({ audioMode }),

      updateAudioPreferences: (prefs) =>
        set((state) => ({ audio: { ...state.audio, ...prefs } })),

      logPractice: (session) =>
        set((state) => {
          const completedSessions =
            state.completedSessions + (session.completed ? 1 : 0)
          // Compute against the full log *before* the retention cap below
          // truncates it, and only ever grow — so a genuinely-earned
          // milestone can't silently re-lock once its sessions age out.
          const fullLog = [...state.sessionLog, session]
          // relight: a second completed practice on the offer day restores
          // the missed day and the streak behind it
          let streakGuard = state.streakGuard
          const today = localDayKey()
          const offer = streakGuard.relight
          if (
            session.completed &&
            offer?.day === today &&
            fullLog.filter((s) => s.completed && s.day === today).length >= 2
          ) {
            streakGuard = {
              ...streakGuard,
              covered: [...streakGuard.covered, offer.missed].slice(-90),
              relight: null,
              relightMonth: today.slice(0, 7),
              notice: { day: today, kind: 'relit', streak: offer.prev + 2 },
            }
          }
          return {
            streakGuard,
            progress: noteDay(state.progress, session.day, { min: session.minutes }),
            sessionLog: fullLog.slice(-SESSION_LOG_CAP),
            completedSessions,
            lastCompletedAt: session.completed
              ? session.at
              : state.lastCompletedAt,
            longestStreakEver: Math.max(
              state.longestStreakEver,
              longestStreak(fullLog, streakGuard.covered),
            ),
          }
        }),

      logMood: (entry) =>
        set((state) => ({
          progress: noteDay(state.progress, entry.day, { mood: 1, note: entry.note ? 1 : 0 }),
          moodLog: [
            ...state.moodLog.filter((m) => m.day !== entry.day),
            entry,
          ].slice(-SESSION_LOG_CAP),
        })),

      logBiometrics: (reading) =>
        set((state) => ({
          biometricLog: [
            ...state.biometricLog.filter((b) => b.day !== reading.day),
            reading,
          ].slice(-SESSION_LOG_CAP),
        })),

      updateNotificationPrefs: (prefs) =>
        set((state) => ({
          notifications: { ...state.notifications, ...prefs },
        })),

      setTier: (tier) => set({ tier }),

      setCurrentLocation: (currentLocation) =>
        set((state) => {
          const slice = readingSlice(state.profile, currentLocation)
          return {
            currentLocation,
            ...slice,
            frequency: state.isPlaying
              ? state.frequency
              : slice.transit.recommendedFrequency,
          }
        }),

      setProfile: (profile) =>
        set((state) => {
          const slice = readingSlice(profile, state.currentLocation)
          return {
            profile,
            onboardingComplete: true,
            ...slice,
            frequency: state.isPlaying
              ? state.frequency
              : slice.transit.recommendedFrequency,
          }
        }),

      editProfile: () => set({ onboardingComplete: false }),

      skipOnboarding: () => set({ onboardingComplete: true }),

      skipAuth: () => set({ authSkipped: true }),

      setLocale: (locale) => set({ locale }),

      dismissLangHint: () => set({ langHintSeen: true }),
      seeProWelcome: () => set({ proWelcomeSeen: true }),

      guardStreak: () =>
        set((state) => {
          const g = state.streakGuard
          const today = localDayKey()
          const yesterday = shiftDay(today, -1)
          const days = streakDays(state.sessionLog, g.covered)
          // nothing missed, or no run before the gap worth protecting
          if (days.has(yesterday)) return {}
          const prev = streakEndingAt(days, shiftDay(today, -2))
          if (prev < 2) return {}
          if (g.relight?.day === today) return {}
          const week = weekKey(yesterday)
          if (g.shieldWeek !== week) {
            return {
              streakGuard: {
                ...g,
                covered: [...g.covered, yesterday].slice(-90),
                shieldWeek: week,
                notice: { day: today, kind: 'shield', streak: prev + 1 },
              },
            }
          }
          if (g.relightMonth !== today.slice(0, 7)) {
            return { streakGuard: { ...g, relight: { day: today, missed: yesterday, prev } } }
          }
          return {}
        }),

      seeNotifAsk: () => set({ notifAskSeen: true }),

      setPronounGender: (pronounGender) => set({ pronounGender }),

      setOracleReading: (oracleReading) => set({ oracleReading }),

      refreshDailyTransit: () =>
        set((state) => {
          const slice = readingSlice(state.profile, state.currentLocation)
          return {
            ...slice,
            collection: collectMany(
              state.collection,
              'crystal',
              slice.dailyCrystals.map((c) => c.name),
              localDayKey(),
            ),
            frequency: state.isPlaying
              ? state.frequency
              : slice.transit.recommendedFrequency,
          }
        }),

      markTarotDrawn: (cardId) =>
        set((s) => {
          const day = localDayKey()
          // gilded finds are kept for Pro; a free user sees the gilded card and the offer
          const gilded = s.tier === 'pro' && !!cardId && isGildedDraw(day, cardId)
          return {
            tarotDrawnDay: day,
            collection: collect(s.collection, 'tarot', cardId, day, gilded),
            progress: noteDay(s.progress, day, { card: 1 }),
            extras: logDraw(s.extras, day, 'tarot', cardId),
          }
        }),

      markRuneDrawn: (runeKey) =>
        set((s) => {
          const day = localDayKey()
          return {
            runeDrawnDay: day,
            collection: collect(s.collection, 'rune', runeKey, day),
            progress: noteDay(s.progress, day, { rune: 1 }),
            extras: logDraw(s.extras, day, 'rune', runeKey),
          }
        }),

      setStatsOff: (off) => set({ statsOff: off }),

      noteReading: () =>
        set((s) => {
          const progress = noteDay(s.progress, localDayKey(), { reading: 1 })
          return progress === s.progress ? s : { progress }
        }),

      claimGift: () => {
        const s = useAppStore.getState()
        const day = localDayKey()
        if (s.progress.gifts[day] || !ritualDone(s.progress.days[day])) return 0
        const light = rollGift(day, s.id)
        set({ progress: { ...s.progress, gifts: { ...s.progress.gifts, [day]: light } } })
        return light
      },

      setAuraGlow: (glow) => set({ auraGlow: glow }),

      patchExtras: (fn) => set((s) => ({ extras: fn(s.extras) })),

      noteUse: (feature) =>
        set((s) => ({
          extras: { ...s.extras, usage: { ...s.extras.usage, [feature]: (s.extras.usage[feature] ?? 0) + 1 } },
        })),

      stampMoon: (stamp) =>
        set((s) => {
          const day = localDayKey()
          return {
            extras: { ...s.extras, moonStamps: { ...s.extras.moonStamps, [stamp.newMoon]: stamp } },
            progress: noteDay(s.progress, day, { moon: 1 }),
          }
        }),

      seeLevel: (index) =>
        set((s) => ({ progress: { ...s.progress, levelSeen: Math.max(s.progress.levelSeen, index) } })),

      syncQuests: () =>
        set((s) => {
          const progress = recordQuests(
            s.progress,
            questsMet({
              profile: s.profile,
              sessionLog: s.sessionLog,
              moodLog: s.moodLog,
              notificationsOn: s.notifications.enabled,
              progress: s.progress,
            }),
            localDayKey(),
          )
          return progress === s.progress ? s : { progress }
        }),

      syncCollect: () =>
        set((s) => {
          const weekly = recordWeekly(s.progress)
          const progress = recordBadges(
            weekly,
            badgeProgress({
              progress: weekly,
              sessionLog: s.sessionLog,
              moodLog: s.moodLog,
              completedSessions: s.completedSessions,
              longestStreakEver: s.longestStreakEver,
              collection: s.collection,
              profile: s.profile,
            }),
            localDayKey(),
          )
          return progress === s.progress ? s : { progress }
        }),

      acknowledgeStreakReward: (tierDays) =>
        set((s) => ({
          streakRewardTier: Math.max(s.streakRewardTier, tierDays),
        })),

      dismissMoodGate: () => set({ moodGateDay: localDayKey() }),

      addPerson: (person) =>
        set((state) => ({
          people: [
            person,
            ...state.people.filter((p) => p.id !== person.id),
          ].slice(0, 12),
        })),

      removePerson: (id) =>
        set((state) => ({ people: state.people.filter((p) => p.id !== id) })),

      endSession: () =>
        set((state) => ({
          ...createSession(),
          // Preferences + natal data + streak carry across sessions.
          audio: state.audio,
          breathPattern: state.breathPattern,
          profile: state.profile,
          currentLocation: state.currentLocation,
          onboardingComplete: state.onboardingComplete,
          tarotDrawnDay: state.tarotDrawnDay,
          runeDrawnDay: state.runeDrawnDay,
          moodGateDay: state.moodGateDay,
          streakRewardTier: state.streakRewardTier,
          longestStreakEver: state.longestStreakEver,
          people: state.people,
          authSkipped: state.authSkipped,
          locale: state.locale,
          langHintSeen: state.langHintSeen,
          proWelcomeSeen: state.proWelcomeSeen,
          streakGuard: state.streakGuard,
          notifAskSeen: state.notifAskSeen,
          oracleReading: state.oracleReading,
          pronounGender: state.pronounGender,
          completedSessions: state.completedSessions + 1,
          lastCompletedAt: new Date().toISOString(),
          ...readingSlice(state.profile, state.currentLocation),
        })),

      clearLocalData: () => set(() => createSession()),
    }),
    {
      name: 'resonance-session',
      version: 3,
      storage: createJSONStorage(() => localStorage),
      migrate: (persisted) => persisted as ResonanceSession,
      partialize: (state) => ({
        id: state.id,
        startedAt: state.startedAt,
        // `transit` is persisted only so `merge` can tell whether the day rolled
        // over; `chakra` / `dailyCrystals` are always recomputed fresh.
        transit: state.transit,
        frequency: state.frequency,
        breathPattern: state.breathPattern,
        profile: state.profile,
        onboardingComplete: state.onboardingComplete,
        audio: state.audio,
        completedSessions: state.completedSessions,
        lastCompletedAt: state.lastCompletedAt,
        sessionLog: state.sessionLog,
        moodLog: state.moodLog,
        biometricLog: state.biometricLog,
        currentLocation: state.currentLocation,
        notifications: state.notifications,
        tier: state.tier,
        tarotDrawnDay: state.tarotDrawnDay,
        runeDrawnDay: state.runeDrawnDay,
        moodGateDay: state.moodGateDay,
        streakRewardTier: state.streakRewardTier,
        longestStreakEver: state.longestStreakEver,
        people: state.people,
        authSkipped: state.authSkipped,
        locale: state.locale,
        langHintSeen: state.langHintSeen,
        proWelcomeSeen: state.proWelcomeSeen,
        streakGuard: state.streakGuard,
        notifAskSeen: state.notifAskSeen,
        oracleReading: state.oracleReading,
        pronounGender: state.pronounGender,
        collection: state.collection,
        statsOff: state.statsOff,
        progress: state.progress,
        auraGlow: state.auraGlow,
        extras: state.extras,
      }),
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<ResonanceSession>
        const profile = saved.profile ?? null
        const location = saved.currentLocation ?? null

        // The reading is deterministic and cheap — always recompute it fresh
        // for the current day / natal chart / location.
        const slice = readingSlice(profile, location)

        return {
          ...current,
          ...saved,
          ...slice,
          // keep a manually-tuned frequency if the day hasn't rolled over
          frequency:
            saved.frequency != null &&
            saved.transit != null &&
            localDayKey(new Date(saved.transit.window.start)) === localDayKey()
              ? saved.frequency
              : slice.transit.recommendedFrequency,
          audio: { ...current.audio, ...saved.audio },
          notifications: { ...current.notifications, ...saved.notifications },
          streakGuard: { ...current.streakGuard, ...saved.streakGuard },
          people: saved.people ?? current.people,
          // people from before levels existed get credit for their history
          progress: saved.progress
            ? mergeProgress({ ...EMPTY_PROGRESS }, saved.progress)
            : backfillProgress({
                sessionLog: saved.sessionLog ?? [],
                moodLog: saved.moodLog ?? [],
                tarotDrawnDay: saved.tarotDrawnDay ?? null,
                runeDrawnDay: saved.runeDrawnDay ?? null,
              }),
          // today's crystal goes into the cabinet as soon as the app opens
          collection: collectMany(
            normalizeCollection(saved.collection),
            'crystal',
            slice.dailyCrystals.map((c) => c.name),
            localDayKey(),
          ),
          // Backfill for state persisted before this field existed, from
          // whatever streak is still visible in the (possibly already
          // truncated) saved log — never lower than what was saved.
          longestStreakEver: Math.max(
            saved.longestStreakEver ?? 0,
            longestStreak(saved.sessionLog ?? []),
          ),
          extras: normalizeExtras(saved.extras),
          isPlaying: false,
        }
      },
    },
  ),
)

/* ------------------------------------------------------------------ sync */

/**
 * The fields that back up to the cloud (mirror of `partialize`, minus the
 * session-specific / recomputed bits).
 *
 * `tier` is deliberately NOT here. RevenueCat (via `useRevenueCat` /
 * `refreshEntitlement`) is the sole source of truth for entitlement, checked
 * fresh on every launch and sign-in — it must never round-trip through this
 * generic, client-writable sync payload. It used to: the merge only ever
 * upgraded a locally-'free' tier to 'pro' from whatever was in the cloud
 * row, and a signed-in user can write to their own `sync_state` row directly
 * (RLS only checks ownership), which made that a permanent, self-reinforcing
 * Pro bypass. `tier` still persists locally via zustand `persist` below, just
 * not through cloud sync.
 */
export interface SyncSnapshot {
  profile: BirthProfile | null
  onboardingComplete: boolean
  audio: AudioPreferences
  breathPattern: BreathPatternKey
  completedSessions: number
  lastCompletedAt: string | null
  sessionLog: PracticeSession[]
  moodLog: MoodEntry[]
  biometricLog: BiometricReading[]
  currentLocation: GeoPoint | null
  notifications: NotificationPreferences
  tarotDrawnDay: string | null
  runeDrawnDay: string | null
  moodGateDay: string | null
  streakRewardTier: number
  longestStreakEver: number
  people: SavedPerson[]
  locale: Locale
  pronounGender: ResonanceSession['pronounGender']
  streakGuard?: StreakGuard
  collection?: Collection
  progress?: Progress
  extras?: Extras
}

export function snapshotForSync(): SyncSnapshot {
  const s = useAppStore.getState()
  return {
    profile: s.profile,
    onboardingComplete: s.onboardingComplete,
    audio: s.audio,
    breathPattern: s.breathPattern,
    completedSessions: s.completedSessions,
    lastCompletedAt: s.lastCompletedAt,
    sessionLog: s.sessionLog,
    moodLog: s.moodLog,
    biometricLog: s.biometricLog,
    currentLocation: s.currentLocation,
    notifications: s.notifications,
    tarotDrawnDay: s.tarotDrawnDay,
    runeDrawnDay: s.runeDrawnDay,
    moodGateDay: s.moodGateDay,
    streakRewardTier: s.streakRewardTier,
    longestStreakEver: s.longestStreakEver,
    people: s.people,
    locale: s.locale,
    pronounGender: s.pronounGender,
    streakGuard: s.streakGuard,
    collection: s.collection,
    progress: s.progress,
    extras: s.extras,
  }
}

const unionBy = <T>(a: T[], b: T[], key: (x: T) => string): T[] => {
  const m = new Map<string, T>()
  for (const x of [...a, ...b]) m.set(key(x), x)
  return [...m.values()]
}
const laterDay = (a: string | null, b: string | null): string | null =>
  !a ? b : !b ? a : a >= b ? a : b

/**
 * Merge a cloud snapshot into local state. Logs always union (no data loss);
 * scalars take the remote value when the remote row changed after this device
 * last synced, else keep local.
 */
export function applySync(remote: Partial<SyncSnapshot>, remoteNewer: boolean): void {
  useAppStore.setState((s) => {
    const sessionLog = unionBy(
      s.sessionLog,
      remote.sessionLog ?? [],
      (x) => x.at,
    ).slice(-SESSION_LOG_CAP)
    const moodLog = unionBy(s.moodLog, remote.moodLog ?? [], (x) => x.day).slice(
      -SESSION_LOG_CAP,
    )
    const biometricLog = unionBy(
      s.biometricLog,
      remote.biometricLog ?? [],
      (x) => x.day,
    ).slice(-SESSION_LOG_CAP)
    const people = unionBy(
      s.people,
      remote.people ?? [],
      (x) => x.id,
    ).slice(0, 12)

    const takeRemoteScalars = remoteNewer && remote.profile !== undefined

    const profile =
      s.profile ?? (takeRemoteScalars ? (remote.profile ?? null) : null)
    const patch: Partial<ReturnType<typeof useAppStore.getState>> = {
      sessionLog,
      moodLog,
      biometricLog,
      people,
      completedSessions: Math.max(
        s.completedSessions,
        remote.completedSessions ?? 0,
      ),
      lastCompletedAt: laterDay(s.lastCompletedAt, remote.lastCompletedAt ?? null),
      tarotDrawnDay: laterDay(s.tarotDrawnDay, remote.tarotDrawnDay ?? null),
      runeDrawnDay: laterDay(s.runeDrawnDay, remote.runeDrawnDay ?? null),
      moodGateDay: laterDay(s.moodGateDay, remote.moodGateDay ?? null),
      streakRewardTier: Math.max(
        s.streakRewardTier,
        remote.streakRewardTier ?? 0,
      ),
      longestStreakEver: Math.max(
        s.longestStreakEver,
        remote.longestStreakEver ?? 0,
      ),
      onboardingComplete: s.onboardingComplete || !!remote.onboardingComplete,
      collection: mergeCollections(s.collection, remote.collection),
      progress: mergeProgress(s.progress, remote.progress),
      extras: mergeExtras(s.extras, remote.extras),
      // shields/relights from either device keep counting; the spent-week /
      // spent-month markers take the later of the two
      streakGuard: {
        ...s.streakGuard,
        covered: [
          ...new Set([...s.streakGuard.covered, ...(remote.streakGuard?.covered ?? [])]),
        ]
          .sort()
          .slice(-90),
        shieldWeek: laterDay(s.streakGuard.shieldWeek, remote.streakGuard?.shieldWeek ?? null),
        relightMonth: laterDay(s.streakGuard.relightMonth, remote.streakGuard?.relightMonth ?? null),
      },
    }
    if (takeRemoteScalars) {
      patch.profile = profile ?? remote.profile ?? null
      patch.audio = { ...s.audio, ...remote.audio }
      patch.notifications = { ...s.notifications, ...remote.notifications }
      if (remote.breathPattern) patch.breathPattern = remote.breathPattern
      if (remote.locale) patch.locale = remote.locale
      if (remote.pronounGender) patch.pronounGender = remote.pronounGender
      if (remote.currentLocation !== undefined)
        patch.currentLocation = remote.currentLocation
    } else if (!s.profile && remote.profile) {
      patch.profile = remote.profile
    }
    return patch
  })
}
