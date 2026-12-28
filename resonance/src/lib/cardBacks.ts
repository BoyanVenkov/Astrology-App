/**
 * Tarot card backs (v24 sky seasons): the classic back for everyone, one per
 * sky-event badge, and a gilded back for Pro. Purely cosmetic.
 */
export interface CardBackDef {
  id: string
  /** Badge that unlocks it, if any. */
  badge?: string
  pro?: boolean
  bg: [string, string]
  ink: string
  /** Centre motif: 'star' (classic) or a glyph drawn as text. */
  motif: string
}

export const CARD_BACKS: CardBackDef[] = [
  { id: 'classic', bg: ['#242f63', '#05070f'], ink: '#e8c274', motif: 'star' },
  { id: 'quicksilver', badge: 'merc-rx', bg: ['#3b4a7a', '#070a18'], ink: '#d5def7', motif: '☿' },
  { id: 'eclipse', badge: 'eclipse', bg: ['#1a1020', '#000000'], ink: '#f2b46b', motif: 'ring' },
  { id: 'solstice', badge: 'solstice', bg: ['#6b2a1c', '#140508'], ink: '#ffcf7a', motif: '☉' },
  { id: 'equinox', badge: 'equinox', bg: ['#2d5a6b', '#0b0f22'], ink: '#cfe9e6', motif: '◒' },
  { id: 'gilded', pro: true, bg: ['#5a4520', '#120c03'], ink: '#ffe3a1', motif: 'star' },
]

export const cardBackDef = (id: string | null | undefined): CardBackDef =>
  CARD_BACKS.find((b) => b.id === id) ?? CARD_BACKS[0]

export const cardBackUnlocked = (b: CardBackDef, badges: Record<string, string>, isPro: boolean): boolean =>
  b.pro ? isPro : b.badge ? !!badges[b.badge] : true
