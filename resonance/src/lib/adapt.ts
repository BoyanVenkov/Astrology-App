import type { Intention } from '../types/resonance'

/**
 * "Today adapts to you" (v25): the four small Today cards sort by how often
 * you open them; your focus ("what brings you here?") gives its natural
 * card a head start, and the default order breaks any remaining tie.
 */
export type TodayCard = 'transits' | 'moon' | 'tarot' | 'rune'

const DEFAULT: TodayCard[] = ['transits', 'moon', 'tarot', 'rune']
const FOCUS: Record<Intention, TodayCard> = {
  love: 'tarot',
  calm: 'moon',
  purpose: 'transits',
  career: 'transits',
  growth: 'rune',
}

export function todayOrder(usage: Record<string, number>, intention: Intention | null): TodayCard[] {
  const score = (k: TodayCard) => (usage[k] ?? 0) + (intention && FOCUS[intention] === k ? 3 : 0)
  return [...DEFAULT].sort((a, b) => score(b) - score(a) || DEFAULT.indexOf(a) - DEFAULT.indexOf(b))
}
