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
): Collection {
  if (!id) return col
  const prev = col[kind][id]
  if (prev && prev.last === day) return col
  const next: CollectedItem = prev
    ? { first: prev.first, last: day, count: prev.count + 1 }
    : { first: day, last: day, count: 1 }
  return { ...col, [kind]: { ...col[kind], [id]: next } }
}

const mergeItem = (a: CollectedItem | undefined, b: CollectedItem | undefined): CollectedItem => {
  if (!a) return b as CollectedItem
  if (!b) return a
  return {
    first: a.first <= b.first ? a.first : b.first,
    last: a.last >= b.last ? a.last : b.last,
    count: Math.max(a.count, b.count),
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
