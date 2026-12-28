import type { Extras, MoonStamp } from '../types/resonance'

/**
 * v23–v25 personal state that rides along with the session: Moon Stamps,
 * the "what brings you here?" focus, the chosen card back, the draw log,
 * and a few one-time flags. Kept in one slice so cloud sync merges it in one
 * place.
 */

export const EMPTY_EXTRAS: Extras = {
  moonStamps: {},
  intention: null,
  intentionAsked: false,
  cardBack: null,
  reviewAsked: null,
  usage: {},
  invites: [],
  myName: null,
  draws: {},
  weekSeen: null,
  letterSeen: null,
}

/** How many days of draws the log keeps (weekly review + patterns). */
export const DRAW_LOG_DAYS = 120

export const normalizeExtras = (e: Partial<Extras> | null | undefined): Extras => ({
  ...EMPTY_EXTRAS,
  ...(e ?? {}),
  moonStamps: e?.moonStamps ?? {},
  usage: e?.usage ?? {},
  invites: e?.invites ?? [],
  draws: e?.draws ?? {},
})

/** Record today's card or rune in the draw log, trimming to the last DRAW_LOG_DAYS days. */
export function logDraw(extras: Extras, day: string, kind: 'tarot' | 'rune', id: string | undefined): Extras {
  if (!id || extras.draws[day]?.[kind] === id) return extras
  const draws = { ...extras.draws, [day]: { ...extras.draws[day], [kind]: id } }
  const keys = Object.keys(draws).sort()
  for (const k of keys.slice(0, Math.max(0, keys.length - DRAW_LOG_DAYS))) delete draws[k]
  return { ...extras, draws }
}

const later = (a: string | null, b: string | null) => (!a ? b : !b ? a : a >= b ? a : b)

const mergeStamp = (a: MoonStamp | undefined, b: MoonStamp | undefined): MoonStamp => {
  if (!a) return b as MoonStamp
  if (!b) return a
  // the side that got further through the cycle wins, field by field
  return {
    ...a,
    ...b,
    intention: b.intention ?? a.intention,
    set: b.set ?? a.set,
    outcome: b.outcome ?? a.outcome,
    reflection: b.reflection ?? a.reflection,
    sealed: b.sealed ?? a.sealed,
  }
}

/** Cloud-sync merge: stamps and logs union; scalars keep whichever side has a value. */
export function mergeExtras(a: Extras, remote: Partial<Extras> | undefined): Extras {
  if (!remote) return a
  const r = normalizeExtras(remote)
  const moonStamps: Record<string, MoonStamp> = {}
  for (const k of new Set([...Object.keys(a.moonStamps), ...Object.keys(r.moonStamps)]))
    moonStamps[k] = mergeStamp(a.moonStamps[k], r.moonStamps[k])
  return {
    ...a,
    moonStamps,
    intention: a.intention ?? r.intention,
    intentionAsked: a.intentionAsked || r.intentionAsked,
    cardBack: a.cardBack ?? r.cardBack,
    reviewAsked: later(a.reviewAsked, r.reviewAsked),
    invites: [...new Set([...a.invites, ...r.invites])],
    myName: a.myName ?? r.myName,
    draws: { ...r.draws, ...a.draws },
    weekSeen: later(a.weekSeen, r.weekSeen),
    letterSeen: later(a.letterSeen, r.letterSeen),
  }
}
