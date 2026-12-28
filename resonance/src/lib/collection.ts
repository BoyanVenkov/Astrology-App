import type { Collection, CollectionKind, CollectedItem } from '../types/resonance'

/**
 * The user's collection of cards, runes and crystals found through the daily
 * draws. Recording started in v21 so that the Deck, Rune Bag and Crystal
 * Cabinet (v23) open already holding what people have found.
 */

export const EMPTY_COLLECTION: Collection = { tarot: {}, rune: {}, crystal: {} }

/** Fill in any kind missing from an older or partial saved collection. */
export const normalizeCollection = (c: Partial<Collection> | null | undefined): Collection => ({
  tarot: c?.tarot ?? {},
  rune: c?.rune ?? {},
  crystal: c?.crystal ?? {},
})

/**
 * Record that `id` was found on `day`. Finding the same thing again on the
 * same day changes nothing, so re-opening a screen never inflates a count.
 * Returns the same object when nothing changed (cheap for zustand).
 */
export function collect(
  col: Collection,
  kind: CollectionKind,
  id: string | null | undefined,
  day: string,
  gilded = false,
): Collection {
  if (!id) return col
  const prev = col[kind][id]
  if (prev && prev.last === day && (!gilded || prev.gilded)) return col
  const again = prev?.last === day
  const next: CollectedItem = prev
    ? { ...prev, last: day, count: again ? prev.count : prev.count + 1 }
    : { first: day, last: day, count: 1 }
  if (gilded && !next.gilded) next.gilded = day
  return { ...col, [kind]: { ...col[kind], [id]: next } }
}

/** Record several finds of one kind on the same day (e.g. all of today's stones). */
export function collectMany(
  col: Collection,
  kind: CollectionKind,
  ids: (string | null | undefined)[],
  day: string,
): Collection {
  return ids.reduce<Collection>((c, id) => collect(c, kind, id, day), col)
}

/** About 1 daily draw in 15 comes up gilded: fixed per day and card, so it can't be re-rolled. */
export const GILD_ODDS = 15
export function isGildedDraw(day: string, cardId: string): boolean {
  let h = 0x811c9dc5
  for (const ch of `${day}|${cardId}|gild`) {
    h ^= ch.charCodeAt(0)
    h = Math.imul(h, 0x01000193)
  }
  return (h >>> 0) % GILD_ODDS === 0
}

const mergeItem = (a: CollectedItem | undefined, b: CollectedItem | undefined): CollectedItem => {
  if (!a) return b as CollectedItem
  if (!b) return a
  return {
    first: a.first <= b.first ? a.first : b.first,
    last: a.last >= b.last ? a.last : b.last,
    count: Math.max(a.count, b.count),
    ...(a.gilded || b.gilded
      ? { gilded: [a.gilded, b.gilded].filter(Boolean).sort()[0] as string }
      : {}),
  }
}

/** Cloud-sync merge: union of both sides, keeping the earliest find and the highest count. */
export function mergeCollections(a: Collection, b: Partial<Collection> | undefined): Collection {
  const r = normalizeCollection(b)
  const out = { ...EMPTY_COLLECTION } as Collection
  for (const kind of ['tarot', 'rune', 'crystal'] as const) {
    const keys = new Set([...Object.keys(a[kind]), ...Object.keys(r[kind])])
    const m: Record<string, CollectedItem> = {}
    for (const k of keys) m[k] = mergeItem(a[kind][k], r[kind][k])
    out[kind] = m
  }
  return out
}
