import type {
  ChakraKey,
  DayLight,
  MoodEntry,
  PracticeSession,
  Progress,
} from '../types/resonance'

/**
 * Light, levels and quests — "Your Path through the chakras".
 *
 * The store keeps only *what happened* each day (flags in `progress.days`);
 * Light is always computed from those flags with the rules below. That keeps
 * the numbers easy to retune later without touching anyone's saved data, and
 * makes cloud sync a simple union.
 */

export const LIGHT = {
  /** a new user starts with the first level 30% full — people finish what's started */
  welcome: 45,
  mood: 10,
  note: 15,
  card: 5,
  rune: 5,
  reading: 10,
  perMinute: 2,
  minuteCap: 30,
  ritual: 25,
  moon: 50,
  streakMax: 30,
} as const

/** The 7 chakra levels; after Crown come the Luminary stars. */
export const LEVELS: readonly { chakra: ChakraKey; min: number }[] = [
  { chakra: 'root', min: 0 },
  { chakra: 'sacral', min: 150 },
  { chakra: 'solar-plexus', min: 500 },
  { chakra: 'heart', min: 1200 },
  { chakra: 'throat', min: 2400 },
  { chakra: 'third-eye', min: 4200 },
  { chakra: 'crown', min: 7000 },
]
export const LUMINARY_STEP = 3000

/** The first-week quests (Beginner's Path), each paid once. */
export const QUESTS = [
  { id: 'birth-time', light: 50 },
  { id: 'first-practice', light: 50 },
  { id: 'notifications', light: 20 },
  { id: 'first-card', light: 20 },
  { id: 'first-note', light: 30 },
  { id: 'all-practices', light: 60 },
  { id: 'three-rituals', light: 70 },
] as const
export type QuestId = (typeof QUESTS)[number]['id']

export const EMPTY_PROGRESS: Progress = {
  days: {},
  quests: {},
  gifts: {},
  levelSeen: 0,
  backfilled: true,
}

/** The 3-step daily ritual: check in, draw your card, practise (1+ minute). */
export const ritualSteps = (d: DayLight | undefined) => ({
  mood: !!d?.mood,
  card: !!d?.card,
  practice: (d?.min ?? 0) >= 1,
})
export const ritualDone = (d: DayLight | undefined): boolean => {
  const s = ritualSteps(d)
  return s.mood && s.card && s.practice
}

const prevDay = (day: string): string => {
  const d = new Date(`${day}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() - 1)
  return d.toISOString().slice(0, 10)
}

/** Light earned on one day, given the practice streak that day reached. */
export function dayLight(d: DayLight, streak: number): number {
  let l = 0
  if (d.mood) l += LIGHT.mood
  if (d.note) l += LIGHT.note
  if (d.card) l += LIGHT.card
  if (d.rune) l += LIGHT.rune
  if (d.reading) l += LIGHT.reading
  if (d.moon) l += LIGHT.moon
  l += Math.min((d.min ?? 0) * LIGHT.perMinute, LIGHT.minuteCap)
  if (ritualDone(d)) l += LIGHT.ritual
  if ((d.min ?? 0) >= 1) l += Math.min(streak, LIGHT.streakMax)
  return Math.round(l)
}

/** Practice streak (in days) reached on each practised day. */
function streaks(days: Record<string, DayLight>): Map<string, number> {
  const out = new Map<string, number>()
  for (const day of Object.keys(days).sort()) {
    if ((days[day].min ?? 0) < 1) continue
    out.set(day, (out.get(prevDay(day)) ?? 0) + 1)
  }
  return out
}

/** All Light ever earned. */
export function totalLight(p: Progress): number {
  const st = streaks(p.days)
  let total = LIGHT.welcome
  for (const [day, d] of Object.entries(p.days)) total += dayLight(d, st.get(day) ?? 0)
  for (const q of QUESTS) if (p.quests[q.id]) total += q.light
  for (const g of Object.values(p.gifts)) total += g
  for (const w of Object.values(p.weekly ?? {})) total += w
  return total
}

/** Light earned on one day, quests and gifts included. */
export function lightOnDay(p: Progress, day: string): number {
  const d = p.days[day]
  const st = streaks(p.days)
  let l = d ? dayLight(d, st.get(day) ?? 0) : 0
  for (const q of QUESTS) if (p.quests[q.id] === day) l += q.light
  return l + (p.gifts[day] ?? 0)
}

export interface Level {
  /** 0 = Root … 6 = Crown, 7+ = Luminary I, II, … */
  index: number
  chakra: ChakraKey
  /** 0 below Crown's Luminary stage, else the Luminary number (1, 2, …). */
  luminary: number
  /** Light at the start of this level. */
  min: number
  /** Light needed for the next level. */
  next: number
  /** 0–1 through this level. */
  progress: number
  light: number
}

export function levelFor(light: number): Level {
  let i = 0
  while (i + 1 < LEVELS.length && light >= LEVELS[i + 1].min) i++
  const crown = LEVELS[LEVELS.length - 1].min
  if (i === LEVELS.length - 1 && light >= crown + LUMINARY_STEP) {
    const luminary = Math.floor((light - crown) / LUMINARY_STEP)
    const min = crown + luminary * LUMINARY_STEP
    return {
      index: LEVELS.length - 1 + luminary,
      chakra: 'crown',
      luminary,
      min,
      next: min + LUMINARY_STEP,
      progress: (light - min) / LUMINARY_STEP,
      light,
    }
  }
  const min = LEVELS[i].min
  const next = i + 1 < LEVELS.length ? LEVELS[i + 1].min : crown + LUMINARY_STEP
  return {
    index: i,
    chakra: LEVELS[i].chakra,
    luminary: 0,
    min,
    next,
    progress: (light - min) / (next - min),
    light,
  }
}

/** Roman numerals for Luminary stars. */
export const roman = (n: number): string =>
  ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][n] ?? String(n)

/** What is unlocked on reaching each level (cosmetic only). */
export const LEVEL_UNLOCK: Partial<Record<number, string>> = {
  1: 'ember',
  2: 'sun',
  3: 'rose',
  4: 'lapis',
  5: 'indigo',
  6: 'crown',
}

/** The aura glows, in unlock order: the level index that unlocks each, and its colour. */
export const AURA_GLOWS: { key: string; level: number; color: string }[] = [
  { key: 'ember', level: 1, color: '#fb923c' },
  { key: 'sun', level: 2, color: '#facc15' },
  { key: 'rose', level: 3, color: '#f472b6' },
  { key: 'lapis', level: 4, color: '#3b82f6' },
  { key: 'indigo', level: 5, color: '#818cf8' },
  { key: 'crown', level: 6, color: '#e8c274' },
]

/** The colour of a worn glow, if it is still unlocked at this level. */
export function glowColor(glow: string | null, levelIndex: number): string | null {
  const g = AURA_GLOWS.find((x) => x.key === glow)
  return g && levelIndex >= g.level ? g.color : null
}

/** Record activity for a day (flags only ever turn on; minutes add up). */
export function noteDay(
  p: Progress,
  day: string,
  patch: { [K in keyof DayLight]?: number },
): Progress {
  const prev = p.days[day] ?? {}
  const next: DayLight = { ...prev }
  let changed = false
  for (const [k, v] of Object.entries(patch) as [keyof DayLight, number][]) {
    if (k === 'min') {
      if (v > 0) {
        next.min = Math.round(((prev.min ?? 0) + v) * 10) / 10
        changed = true
      }
    } else if (v && !prev[k]) {
      next[k] = 1
      changed = true
    }
  }
  return changed ? { ...p, days: { ...p.days, [day]: next } } : p
}

/**
 * Rebuild the day flags for someone who used the app before levels existed,
 * so nobody starts at zero. Their current level is celebrated once.
 */
export function backfillProgress(input: {
  sessionLog: PracticeSession[]
  moodLog: MoodEntry[]
  tarotDrawnDay: string | null
  runeDrawnDay: string | null
}): Progress {
  let p: Progress = { ...EMPTY_PROGRESS, backfilled: true }
  for (const s of input.sessionLog) p = noteDay(p, s.day, { min: s.minutes })
  for (const m of input.moodLog) p = noteDay(p, m.day, { mood: 1, note: m.note ? 1 : 0 })
  if (input.tarotDrawnDay) p = noteDay(p, input.tarotDrawnDay, { card: 1 })
  if (input.runeDrawnDay) p = noteDay(p, input.runeDrawnDay, { rune: 1 })
  const level = levelFor(totalLight(p)).index
  return { ...p, levelSeen: level > 0 ? level - 1 : 0 }
}

/** Which quests are met right now (pure; the store records the day they were met). */
export function questsMet(s: {
  profile: { timeKnown?: boolean } | null
  sessionLog: PracticeSession[]
  moodLog: MoodEntry[]
  notificationsOn: boolean
  progress: Progress
}): Record<QuestId, boolean> {
  const days = Object.values(s.progress.days)
  return {
    'birth-time': !!s.profile?.timeKnown,
    'first-practice': days.some((d) => (d.min ?? 0) >= 1),
    notifications: s.notificationsOn,
    'first-card': days.some((d) => d.card),
    'first-note': days.some((d) => d.note),
    'all-practices': new Set(s.sessionLog.map((x) => x.kind)).size >= 4,
    'three-rituals': days.filter(ritualDone).length >= 3,
  }
}

/** Record newly met quests on `day`. Returns the same object if none are new. */
export function recordQuests(p: Progress, met: Record<QuestId, boolean>, day: string): Progress {
  const fresh = QUESTS.filter((q) => met[q.id] && !p.quests[q.id])
  if (!fresh.length) return p
  const quests = { ...p.quests }
  for (const q of fresh) quests[q.id] = day
  return { ...p, quests }
}

/**
 * The cosmic gift for finishing the ritual: usually 15–40 Light, and about
 * 1 time in 7 a rare double. Seeded by the day so it can't be re-rolled.
 */
export function rollGift(day: string, salt: string): number {
  let h = 2166136261
  for (const c of `${day}|${salt}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  const r = ((h >>> 0) % 10_000) / 10_000
  const base = [15, 20, 20, 25, 25, 30, 40][Math.floor(r * 7)]
  const rare = ((h >>> 8) % 7) === 0
  return rare ? base * 2 + 10 : base
}

/** A gift of at least this much counts as rare (for the reveal screen). */
export const RARE_GIFT = 40

/** Cloud-sync merge: flags union, minutes and gifts take the larger, quests the earliest. */
export function mergeProgress(a: Progress, b: Partial<Progress> | undefined): Progress {
  if (!b) return a
  const days: Record<string, DayLight> = { ...a.days }
  for (const [day, d] of Object.entries(b.days ?? {})) {
    const x = days[day] ?? {}
    const m: DayLight = { ...x }
    for (const k of ['mood', 'note', 'card', 'rune', 'reading', 'moon'] as const)
      if (d[k] || x[k]) m[k] = 1
    const min = Math.max(x.min ?? 0, d.min ?? 0)
    if (min) m.min = min
    days[day] = m
  }
  const quests = { ...a.quests }
  for (const [id, day] of Object.entries(b.quests ?? {}))
    if (!quests[id] || day < quests[id]) quests[id] = day
  const gifts = { ...a.gifts }
  for (const [day, g] of Object.entries(b.gifts ?? {})) gifts[day] = Math.max(gifts[day] ?? 0, g)
  const weekly = { ...(a.weekly ?? {}) }
  for (const [wk, l] of Object.entries(b.weekly ?? {})) weekly[wk] = Math.max(weekly[wk] ?? 0, l)
  const badges = { ...(a.badges ?? {}) }
  for (const [id, day] of Object.entries(b.badges ?? {}))
    if (!badges[id] || day < badges[id]) badges[id] = day
  return {
    days,
    quests,
    gifts,
    levelSeen: Math.max(a.levelSeen, b.levelSeen ?? 0),
    backfilled: true,
    weekly,
    badges,
  }
}
