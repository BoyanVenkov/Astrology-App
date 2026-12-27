import type { Aspect } from '../astrology'
import type { TFn } from '../i18n'
import { transitWindow, type TransitSpan } from '../transitTimeline'

/**
 * When each of today's contacts began, perfects and fades — swept from the
 * real ephemeris across ±45 days. A span that runs off either edge of the
 * window is a long (outer-planet) transit and reads as one.
 */
const BEFORE_DAYS = 45
const WINDOW_DAYS = 90

export interface SpanInfo {
  span: TransitSpan
  /** The contact was already in orb when the window opened / still is when it closes. */
  long: boolean
}

let memo: { key: string; spans: Map<string, SpanInfo> } | null = null

const spanKey = (transiting: string, aspect: string, other: string): string =>
  `${transiting}-${aspect}-${other}`

/** Today's transit spans for this birth chart (memoised per chart + day). */
export function spansAround(birthUtc: string | null, now: Date = new Date()): Map<string, SpanInfo> {
  const day = now.toISOString().slice(0, 10)
  const key = `${birthUtc ?? 'sky'}|${day}`
  if (memo?.key === key) return memo.spans
  const from = new Date(now.getTime() - BEFORE_DAYS * 86_400_000)
  const to = new Date(from.getTime() + WINDOW_DAYS * 86_400_000)
  const spans = new Map<string, SpanInfo>()
  for (const s of transitWindow(birthUtc ? new Date(birthUtc) : null, from, WINDOW_DAYS, Infinity)) {
    const long =
      s.start.getTime() - from.getTime() < 1.5 * 86_400_000 ||
      to.getTime() - s.end.getTime() < 1.5 * 86_400_000
    spans.set(spanKey(s.transiting, s.def.name, s.other), { span: s, long })
  }
  memo = { key, spans }
  return spans
}

/** "Began 18 Dec · exact 30 Dec · fades by 9 Jan" — or null (e.g. the Moon, too fast to time). */
export function whenLine(
  a: Pick<Aspect, 'transiting' | 'other' | 'def'>,
  spans: Map<string, SpanInfo> | undefined,
  fmt: (d: Date) => string,
  t: TFn,
): string | null {
  const info = spans?.get(spanKey(a.transiting, a.def.name, a.other))
  if (!info) return null
  const { span, long } = info
  if (long) {
    return span.peakInside ? t('horo.when.long', { peak: fmt(span.peak) }) : t('horo.when.longNoPeak')
  }
  return span.peakInside
    ? t('horo.when.span', { start: fmt(span.start), peak: fmt(span.peak), end: fmt(span.end) })
    : t('horo.when.noPeak', { start: fmt(span.start), end: fmt(span.end) })
}
