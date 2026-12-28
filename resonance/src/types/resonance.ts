/**
 * Core domain interfaces for Resonance.
 *
 * NOTE: reconstructed here because the repo only had a partial `ChakraState`
 * in `src/lib/astrology.ts`. Reconcile with your canonical definitions if
 * they diverge — the store and audio engine both import from this file.
 */

export type ChakraKey =
  | 'root'
  | 'sacral'
  | 'solar-plexus'
  | 'heart'
  | 'throat'
  | 'third-eye'
  | 'crown'

/** The nine Solfeggio tones plus 432 Hz "natural" tuning. */
export type SolfeggioFrequency =
  | 174
  | 285
  | 396
  | 417
  | 432
  | 528
  | 639
  | 741
  | 852
  | 963

export interface ChakraState {
  key: ChakraKey
  /** Display name, e.g. "Heart". */
  name: string
  /** Associated musical note, e.g. "F". */
  note: string
  /** Hex colour for the aura / meter. */
  color: string
  /** Tuned Solfeggio tone for this centre. */
  frequency: SolfeggioFrequency
  /** Current balance / activation, 0–100. */
  balance: number
  active: boolean
}

/**
 * Structured pieces of the day's dominant transit, kept so the title and
 * influence can be recomposed in any language at display time (see
 * `transitTitle` / `transitInfluence` in `lib/i18n`). The `title` / `influence`
 * strings below are the English rendering, kept as a fallback.
 */
export interface TransitParts {
  /** Primary moving body, e.g. "Saturn". */
  planet: string
  /** `'in'` when the body is just moving through a sign, else the aspect name. */
  aspect: string
  /** Fallback trigger body when there's no natal chart — e.g. "Moon". */
  trigger: string | null
  /** The body the transit aspects, when it's an aspect. */
  targetBody: string | null
  /** True when `targetBody` is a natal position. */
  targetNatal: boolean
  /** The sign the moving body occupies. */
  sign: string
  retrograde: boolean
  /** Natal house the moving body falls in, when known. */
  house: number | null
  /** The chakra + planet that drive the esoteric guidance line. */
  chakra: ChakraKey
  /** Favour grounding (hard / neutral contact) over amplifying (soft). */
  vulnerable: boolean
}

export interface AstrologicalTransit {
  id: string
  /** Human-readable summary, e.g. "Moon trine Venus". English fallback. */
  title: string
  /** Primary moving body, e.g. "Moon". */
  body: string
  /** Zodiac sign the body currently occupies. */
  sign: string
  /** Aspect type, e.g. "trine", "square", "conjunction". */
  aspect: string
  /** Aspected body, when the transit is an aspect. */
  target?: string
  /** Named lunar phase, e.g. "Waxing Gibbous". */
  moonPhase: string
  /** Illuminated fraction of the Moon, 0–100. */
  illumination: number
  /** Short guidance text for the user. English fallback. */
  influence: string
  /** Structured parts for localised recomposition. */
  parts: TransitParts
  /** Chakra this transit most strongly resonates with. */
  resonantChakra: ChakraKey
  /** Suggested tone to work with during this window. */
  recommendedFrequency: SolfeggioFrequency
  /** Active window as ISO-8601 timestamps. */
  window: { start: string; end: string }
}

export interface AudioPreferences {
  /** Output level, 0–1. */
  masterVolume: number
  /** Layer the low-pass brown-noise pad beneath the tone. */
  ambientPadEnabled: boolean
  /** Pad level, 0–1. */
  ambientPadLevel: number
  /** Fade-in / fade-out ramp length in seconds (pop-free start/stop). */
  fadeSeconds: number
  /** Play the synthesised breathing sound during guided breathwork. */
  breathVoice: boolean
}

/**
 * What the audio engine is voicing:
 *  - `tone`   pure Solfeggio sine (Frequencies)
 *  - `breath` synthesised breathing sound (Breathwork)
 *  - `drone`  soft evolving ambient chord (meditation "music")
 */
export type AudioMode = 'tone' | 'breath' | 'drone'

/* ---------------------------------------------------------------- breathwork */

export type BreathPhaseKind =
  | 'inhale'
  | 'hold'
  | 'exhale'
  | 'rest'
  | 'pump'
  | 'sip'

export type BreathPatternKey =
  | 'box'
  | 'relax'
  | 'coherent'
  | 'resonant'
  | 'exhale'
  | 'sigh'
  | 'triangle'
  | 'nadi'
  | 'ujjayi'
  | 'energize'
  | 'kapalabhati'
  | 'wimhof'

export type BreathCategory = 'calm' | 'balance' | 'energy' | 'advanced'

export interface BreathStep {
  kind: BreathPhaseKind
  seconds: number
  /** Prompt shown in the centre of the ring: "Inhale" | "Hold" | … */
  label: string
}

/** Round-based practice (Wim Hof) — routed to the journey player, not the ring. */
export interface BreathRoundSpec {
  rounds: number
  /** Power breaths per round. */
  breaths: number
  /** Seconds per power breath. */
  breathSeconds: number
  /** Retention target per round, seconds — a guide, the user can hold longer. */
  retentionTargets: number[]
  /** Recovery hold after the deep inhale, seconds. */
  recoverySeconds: number
}

export interface BreathPattern {
  key: BreathPatternKey
  name: string
  tagline: string
  /** Compact ratio label, e.g. "4-7-8". */
  ratio: string
  /** Hex accent that tints the aura ring for this pattern. */
  accent: string
  category: BreathCategory
  /** Offered session lengths, minutes. Empty for round-based practices. */
  durations: number[]
  /** One sentence of how-to, shown on the setup screen. */
  guide: string
  steps: BreathStep[]
  /** Present only for advanced round-based practices. */
  rounds?: BreathRoundSpec
}

export type MeditationStyleKey =
  | 'chakra'
  | 'body-scan'
  | 'metta'
  | 'breath-awareness'
  | 'sound-bath'
  | 'gratitude'
  | 'safe-place'
  | 'yoga-nidra'
  | 'morning'
  | 'evening'
  | 'mountain'
  | 'open-awareness'

export type MeditationCategory =
  | 'grounding'
  | 'calm'
  | 'heart'
  | 'focus'
  | 'sleep'
  | 'energy'

export interface MeditationStyle {
  key: MeditationStyleKey
  name: string
  tagline: string
  category: MeditationCategory
  /** Offered session lengths, minutes. */
  durations: number[]
  /** true → the script is personalised to today's chart. */
  dynamic?: boolean
}

/* --------------------------------------------------------------- apothecary */

export interface Crystal {
  id: string
  name: string
  chakra: ChakraKey
  /** Hex colour for the stone's dot / glow. */
  color: string
  keywords: string[]
  description: string
}

/* ---------------------------------------------------------------- astrology */

export interface BirthProfile {
  /** Local birth date, `YYYY-MM-DD`. */
  date: string
  /** Local birth time, `HH:mm`. `12:00` when unknown. */
  time: string
  timeKnown: boolean
  /** IANA zone of the birth place, e.g. `Europe/Athens`. */
  timeZone: string
  /** Free-text place, shown in the UI. */
  placeLabel?: string
  /** Birth latitude, degrees N. Needed for houses / Ascendant. */
  lat?: number
  /** Birth longitude, degrees E. */
  lon?: number
  /** Derived birth instant as an ISO-8601 UTC string. */
  utc: string
}

/** Someone the user has saved to compare charts with. */
export interface SavedPerson extends BirthProfile {
  id: string
  name: string
}

/* ----------------------------------------------------------------- practice */

export type Mood =
  | 'bright'
  | 'inspired'
  | 'loving'
  | 'calm'
  | 'clear'
  | 'grateful'
  | 'tired'
  | 'heavy'
  | 'lonely'
  | 'anxious'
  | 'frustrated'
  | 'overwhelmed'

/** The optional "what's it about?" answer to a mood check-in. */
export type MoodTopic = 'love' | 'work' | 'family' | 'health' | 'money' | 'sleep' | 'none'

/** An end-of-day mood check-in (one per day, latest wins). */
export interface MoodEntry {
  /** ISO timestamp. */
  at: string
  /** Local day `YYYY-MM-DD`. */
  day: string
  mood: Mood
  note?: string
  /** What the mood is about, if the user said. */
  about?: MoodTopic
}

export type PracticeKind = 'breath' | 'meditation' | 'frequency' | 'yoga'

/** What launches the guided-practice flow — from the sheet, library, or a nudge. */
export interface RitualPreset {
  mode: PracticeKind
  minutes: number
  /** Jump straight into the practice, skipping the setup screen. */
  skipIntro?: boolean
  /** For `mode: 'breath'` — a specific pattern; else today's suggested one. */
  breathPattern?: BreathPatternKey
  /** For `mode: 'meditation'` — a specific style; else `'chakra'`. */
  meditationStyle?: MeditationStyleKey
  /** For `mode: 'frequency'` — the tone to sit with; else today's recommended. */
  frequency?: SolfeggioFrequency
  /** For `mode: 'yoga'` — whose flow to practise; else today's chakra (from the sky). */
  yogaChakra?: ChakraKey
  /** This IS today's chart+mood prescription — frame it as such, not "from the library". */
  personalised?: boolean
}

/** A completed guided practice session, kept for streaks / history. */
export interface PracticeSession {
  /** ISO timestamp of completion. */
  at: string
  /** Local day `YYYY-MM-DD`. */
  day: string
  kind: PracticeKind
  chakra: ChakraKey
  frequency: SolfeggioFrequency
  /** The breath pattern, for `kind: 'breath'`. */
  pattern: BreathPatternKey
  /** The meditation style, for `kind: 'meditation'`. */
  style?: MeditationStyleKey
  /** Minutes actually practised. */
  minutes: number
  /** false if the user exited early. */
  completed: boolean
}

/* ------------------------------------------------------------------ location */

/** A geographic point — the user's current location, or a fallback. */
export interface GeoPoint {
  lat: number
  lon: number
  label?: string
  /** ISO timestamp of the fix. */
  at: string
}

/* --------------------------------------------------------------- biometrics */

/**
 * A body reading entered by hand in the Body check-in. HRV (ms) is the primary
 * stress signal; sleep and resting HR fill in the picture.
 */
export interface BiometricReading {
  at: string
  day: string
  /** Heart-rate variability, ms (RMSSD). Higher = more recovered. */
  hrv?: number
  /** Resting heart rate, bpm. */
  restingHr?: number
  /** Last night's sleep, hours. */
  sleepHours?: number
  /** How it was captured. */
  source: 'manual' | 'health'
}

/* ------------------------------------------------------------ notifications */

export interface NotificationPreferences {
  enabled: boolean
  /** Morning "today's reading is ready", `HH:mm` local. */
  dailyReading: boolean
  dailyReadingTime: string
  /** Alert on New / Full Moon. */
  moonPhases: boolean
  /** Alert when the Moon changes sign (a "reset" moment). */
  moonSignChange: boolean
  /** Alert shortly before the Moon goes void of course ("ground your energy"). */
  voidOfCourse: boolean
  /** Evening nudge to check in + practise, `HH:mm`. */
  eveningWind: boolean
  eveningWindTime: string
}

/* ------------------------------------------------------------------ premium */

export type PremiumTier = 'free' | 'pro'

/* -------------------------------------------------------------------- i18n */

/** UI language. English is the source catalogue (`lib/locales/en/`). */
export type Locale =
  | 'en'
  | 'bg'
  | 'es'
  | 'it'
  | 'fr'
  | 'de'
  | 'pt'
  | 'sv'
  | 'zh'
  | 'ja'
  | 'hi'
  | 'sw'
  | 'tr'
  | 'ar'
  | 'pl'

/* --------------------------------------------------------------- navigation */

export type TabKey = 'today' | 'sky' | 'tarot' | 'you'

/**
 * The persisted, resumable state of a user's alignment session.
 */
/**
 * Streak protection. A **Moon Shield** (one per Monday-to-Sunday week) quietly
 * covers a single missed day; once it's spent, a **relight** (once a month)
 * lets two practices on the next day restore the streak. Never paid.
 */
export interface StreakGuard {
  /** Days that count as practised though nothing was logged. */
  covered: string[]
  /** Monday key of the week whose shield has been spent. */
  shieldWeek: string | null
  /** Today's relight offer: the missed day and the streak it would restore. */
  relight: { day: string; missed: string; prev: number } | null
  /** `YYYY-MM` of the last relight used. */
  relightMonth: string | null
  /** A one-day banner: the shield saved the streak, or it was relit. */
  notice: { day: string; kind: 'shield' | 'relit'; streak: number } | null
}

/** One collected item: when it was first and last found, and how often. */
export interface CollectedItem {
  /** Local day `YYYY-MM-DD` it was first found. */
  first: string
  /** Local day it was last found. */
  last: string
  /** How many days it has been found on. */
  count: number
  /** Day it was first found gilded (tarot only, Pro), if ever. */
  gilded?: string
}

/**
 * Everything the user has found through the daily draws — the Deck, Rune Bag
 * and Crystal Cabinet (shown from v23; recorded from v21 so they open full).
 */
export interface Collection {
  /** Keyed by tarot card id. */
  tarot: Record<string, CollectedItem>
  /** Keyed by rune key. */
  rune: Record<string, CollectedItem>
  /** Keyed by crystal name. */
  crystal: Record<string, CollectedItem>
}

export type CollectionKind = keyof Collection

/** What the user did on one local day — Light is computed from these flags. */
export interface DayLight {
  mood?: 1
  /** the check-in had a written note */
  note?: 1
  card?: 1
  rune?: 1
  /** opened the day's reading */
  reading?: 1
  /** a new- or full-Moon ritual */
  moon?: 1
  /** minutes practised */
  min?: number
}

/** "Your Path": activity per day, quests met, gifts opened, level celebrated. */
export interface Progress {
  /** Keyed by local day `YYYY-MM-DD`. */
  days: Record<string, DayLight>
  /** Quest id → the day it was met. */
  quests: Record<string, string>
  /** Day → Light the cosmic gift gave. */
  gifts: Record<string, number>
  /** The highest level whose celebration has been shown. */
  levelSeen: number
  /** History from before levels existed has been counted. */
  backfilled: boolean
  /** Week (its Monday, `YYYY-MM-DD`) → Light its challenges paid so far. */
  weekly?: Record<string, number>
  /** Badge id → the day it was earned. Earned badges never re-lock. */
  badges?: Record<string, string>
}

export interface ResonanceSession {
  id: string
  /** ISO timestamp for when this session began. */
  startedAt: string
  /** Chakra currently in focus. */
  chakra: ChakraState | null
  /** Astrological context driving the session. */
  transit: AstrologicalTransit | null
  /** Tone the engine is (or would be) playing. */
  frequency: SolfeggioFrequency
  /** Whether audio is currently sounding. Never rehydrated as `true`. */
  isPlaying: boolean
  /** What the engine is voicing — tone (Frequencies) or breath (Breathwork). */
  audioMode: AudioMode
  /** Breath pattern selected for the guided practice. */
  breathPattern: BreathPatternKey
  /** Pattern today's sky recommends — shown as a nudge, not forced. */
  suggestedPattern: BreathPatternKey
  /** Crystals recommended for today's chakra × planet transit. */
  dailyCrystals: Crystal[]
  /** Natal data, once the user has entered it. */
  profile: BirthProfile | null
  /** True once the user has entered birth data OR chosen to skip. */
  onboardingComplete: boolean
  audio: AudioPreferences
  /** Lifetime count of completed sessions. */
  completedSessions: number
  /** ISO timestamp of the last completed session, or null. */
  lastCompletedAt: string | null
  /** Practice history (most recent last), capped to a sane length. */
  sessionLog: PracticeSession[]
  /** Daily mood check-ins (most recent last), capped. */
  moodLog: MoodEntry[]
  /** Body readings (most recent last), capped. */
  biometricLog: BiometricReading[]
  /** The user's current location — powers the "sky above you now" + local times. */
  currentLocation: GeoPoint | null
  notifications: NotificationPreferences
  /** Entitlement tier. `pro` unlocks the full library, houses, deep history. */
  tier: PremiumTier
  /** Local day `YYYY-MM-DD` the daily tarot card was last turned — `null` if never. */
  tarotDrawnDay: string | null
  /** Local day `YYYY-MM-DD` the daily rune was last cast — `null` if never. */
  runeDrawnDay: string | null
  /** Local day the daily mood gate was answered or dismissed — `null` if never. */
  moodGateDay: string | null
  /**
   * Highest practice-streak milestone (in days) the user has acknowledged, so
   * the Journal's celebration banner shows once per milestone. `0` = none yet.
   */
  streakRewardTier: number
  /**
   * Longest consecutive-practice streak ever recorded, kept independent of
   * `sessionLog`'s rolling cap so a genuinely-earned "permanent" milestone
   * emblem can never silently re-lock once old sessions age out of the log.
   * Only ever grows — see `logPractice`.
   */
  longestStreakEver: number
  /** People saved for chart-compatibility readings. */
  people: SavedPerson[]
  /** True once the user chose "explore without an account" on the Welcome gate. */
  authSkipped: boolean
  /** UI language. */
  locale: Locale
  /** True once the Welcome-gate language-hint callout has been dismissed. */
  langHintSeen: boolean
  /** True once the one-time "Welcome to Resonance Pro" moment has been shown. */
  proWelcomeSeen: boolean
  /** Moon Shield + relight bookkeeping (see `guardStreak`). */
  streakGuard: StreakGuard
  /** The one-time "turn on notifications" invite has been shown. */
  notifAskSeen: boolean
  /** The last Oracle AI reading generated, cached so revisiting the tab doesn't lose it. */
  oracleReading: OracleReadingCache | null
  /**
   * Optional, purely grammatical: many languages (Bulgarian, Spanish, Arabic,
   * German, ...) inflect verbs/adjectives that address "you" by gender. With
   * this unset, the AI Horoscope has no way to know which form to use in
   * those languages and can guess wrong. Never used for anything astrological.
   */
  pronounGender: 'unspecified' | 'male' | 'female'
  /** Cards, runes and crystals found through the daily draws. */
  collection: Collection
  /** The user switched off anonymous usage stats in Settings. */
  statsOff: boolean
  /** Light, levels and quests. */
  progress: Progress
  /** The aura glow the user chose to wear (unlocked by levels); null = natural. */
  auraGlow: string | null
  /** Moon Stamps, focus, card back, draw log and one-time flags (v23–v25). */
  extras: Extras
}

/** "What brings you here?" — asked in onboarding, changeable in Settings. */
export type Intention = 'love' | 'calm' | 'purpose' | 'career' | 'growth'

/** One lunar cycle: an intention set at the new Moon, looked back on at the full Moon. */
export interface MoonStamp {
  /** Local day of the new Moon that opened the cycle (also the key). */
  newMoon: string
  /** Zodiac sign the new Moon fell in. */
  sign: string
  intention?: string
  /** Day the intention was set. */
  set?: string
  /** How it went, chosen at the full Moon. */
  outcome?: 'grew' | 'growing' | 'notyet'
  reflection?: string
  /** Day of the full-Moon look-back (the stamp is sealed). */
  sealed?: string
}

export interface Extras {
  moonStamps: Record<string, MoonStamp>
  intention: Intention | null
  /** The one-time focus question was shown to someone who installed before it existed. */
  intentionAsked: boolean
  /** Chosen tarot card back (unlocked by sky badges / Pro); null = classic. */
  cardBack: string | null
  /** Day the in-app review was requested (asked once). */
  reviewAsked: string | null
  /** How often each Today feature was opened — Today reorders around it. */
  usage: Record<string, number>
  /** Invite codes redeemed (as saved-person ids): each unlocks that pair's full compatibility reading. */
  invites: string[]
  /** The first name put on your own invite code. */
  myName: string | null
  /** Day → the card / rune drawn that day (last 120 days). */
  draws: Record<string, { tarot?: string; rune?: string }>
  /** Monday of the last weekly review the user closed. */
  weekSeen: string | null
  /** Month (`YYYY-MM`) of the last monthly letter opened. */
  letterSeen: string | null
}

/** A cached Oracle AI (Claude-generated) reading — see `components/OracleAI.tsx`. */
export interface OracleReadingCache {
  /** Local day `YYYY-MM-DD` this reading was generated for. */
  day: string
  text: string
  /** Generations left today, as reported by the server after this call. */
  remaining: number
  /** ISO timestamp of generation. */
  at: string
}
