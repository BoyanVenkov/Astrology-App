import { useMemo, useState } from 'react'
import { moodLabel, planetLabel, signLabel, useLocaleTag, useT } from '../lib/i18n'
import type { MessageKey } from '../lib/locales/en'
import { monthKey, monthLetter, type LetterDate } from '../lib/monthlyLetter'
import { isBright } from '../lib/moodPatterns'
import { useEntitlements } from '../lib/premium'
import { useReadingLibrary } from '../lib/readings'
import { zodiacGlyph } from '../lib/resonanceData'
import { shareWeek } from '../lib/shareCards'
import { TAROT_DECK, cardName } from '../lib/tarot'
import { localDayKey } from '../lib/timezone'
import { reviewWeek, weekReview } from '../lib/weeklyReview'
import { useAppStore } from '../store/useAppStore'
import type { Mood } from '../types/resonance'
import { LockIcon } from './icons'
import { Screen } from './Screen'
import { TarotCardFace } from './TarotCard'

/**
 * The weekly review (Sundays, and Monday for the week just gone) and the
 * monthly letter (Pro, the first week of each month): a Today card that
 * opens each one, and the screens themselves.
 */

function useWeek(monday: string) {
  const progress = useAppStore((s) => s.progress)
  const moodLog = useAppStore((s) => s.moodLog)
  const sessionLog = useAppStore((s) => s.sessionLog)
  const extras = useAppStore((s) => s.extras)
  return useMemo(
    () => weekReview(monday, { progress, moodLog, sessionLog, extras }),
    [monday, progress, moodLog, sessionLog, extras],
  )
}

/** Today: "Your week in review" — on Sundays and Mondays, until it's been opened. */
export function WeekCard({ onOpen }: { onOpen: () => void }) {
  const t = useT()
  const monday = reviewWeek()
  const seen = useAppStore((s) => s.extras.weekSeen)
  if (!monday || seen === monday) return null
  return <WeekCardInner monday={monday} onOpen={onOpen} t={t} />
}

function WeekCardInner({ monday, onOpen, t }: { monday: string; onOpen: () => void; t: ReturnType<typeof useT> }) {
  const w = useWeek(monday)
  if (w.checkIns + w.practices + w.cards.length === 0) return null
  return (
    <button
      type="button"
      onClick={onOpen}
      className="glass-panel card-press animate-rise-in flex items-center gap-4 p-4 text-start"
      style={{ backgroundImage: 'radial-gradient(90% 130% at 0% 50%, rgba(232,194,116,0.1), transparent 60%)' }}
    >
      <MoodStrip moods={w.moodByDay} />
      <span className="min-w-0 flex-1">
        <span className="block text-[0.78rem] font-semibold text-[color:var(--rz-lilac)]">{t('wr.eyebrow')}</span>
        <span className="mt-0.5 block font-serif text-[1.12rem] leading-snug text-[color:var(--rz-ivory)]">{t('wr.cardTitle')}</span>
        <span className="mt-1 block text-[0.8rem] text-haze-300">
          {t('wr.cardSub', { practices: w.practices, checkIns: w.checkIns, cards: w.cards.length })}
        </span>
      </span>
    </button>
  )
}

function MoodStrip({ moods, big = false }: { moods: (string | null)[]; big?: boolean }) {
  return (
    <span aria-hidden className={`flex shrink-0 items-end ${big ? 'gap-2' : 'gap-1'}`}>
      {moods.map((m, i) => (
        <span
          key={i}
          className="rounded-full"
          style={{
            width: big ? 22 : 7,
            height: m ? (big ? 64 : 34) : big ? 14 : 8,
            background: !m
              ? 'rgba(255,255,255,0.1)'
              : isBright(m as Mood)
                ? 'linear-gradient(0deg, var(--rz-gold), var(--rz-gold-hi))'
                : 'linear-gradient(0deg, #6f78bd, var(--rz-lilac))',
          }}
        />
      ))}
    </span>
  )
}

export function WeekScreen({ onBack }: { onBack: () => void }) {
  const t = useT()
  const tag = useLocaleTag()
  const monday = reviewWeek() ?? reviewWeekFallback()
  const w = useWeek(monday)
  const patch = useAppStore((s) => s.patchExtras)
  const [busy, setBusy] = useState(false)
  const range = `${new Date(`${w.days[0]}T12:00:00`).toLocaleDateString(tag, { day: 'numeric', month: 'short' })} – ${new Date(
    `${w.days[6]}T12:00:00`,
  ).toLocaleDateString(tag, { day: 'numeric', month: 'short' })}`
  const cards = w.cards.map((id) => TAROT_DECK.find((c) => c.id === id)).filter((c) => !!c)
  const weekday = (i: number) => new Date(`${w.days[i]}T12:00:00`).toLocaleDateString(tag, { weekday: 'narrow' })
  const stats = [
    { value: String(w.checkIns), label: t('wr.checkIns') },
    { value: String(w.practices), label: t('wr.practices') },
    { value: String(w.minutes), label: t('wr.minutes') },
    { value: `+${w.light}`, label: t('path.light') },
  ]
  const lines = [
    w.topMood ? t('wr.topMood', { mood: moodLabel(w.topMood, t) }) : t('wr.noMood'),
    t('wr.bright', { n: Math.round(w.brightShare * 100) }),
  ]

  const close = () => {
    patch((e) => ({ ...e, weekSeen: monday }))
    onBack()
  }
  const share = async () => {
    setBusy(true)
    try {
      await shareWeek({
        eyebrow: t('wr.eyebrow'),
        title: range,
        stats: stats.slice(0, 3),
        lines: [...lines, ...(cards.length ? [t('wr.cardsLine', { cards: cards.map((c) => cardName(c!, t)).join(', ') })] : [])],
        bars: w.moodByDay.map((m) => (m ? (isBright(m) ? 'bright' : 'dim') : null)),
        caption: t('share.weekCaption'),
      })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Screen eyebrow={t('wr.eyebrow')} title={t('wr.title')} subtitle={range} onBack={close}>
      <section className="glass-panel glass-gold flex flex-col items-center gap-3 p-5">
        <MoodStrip moods={w.moodByDay} big />
        <div className="flex gap-2">
          {w.days.map((d, i) => (
            <span key={d} className="w-[22px] text-center text-[0.7rem] text-haze-400">
              {weekday(i)}
            </span>
          ))}
        </div>
        {lines.map((l) => (
          <p key={l} className="text-center text-[0.95rem] leading-snug text-haze-100">
            {l}
          </p>
        ))}
      </section>
      <section className="grid grid-cols-4 gap-2">
        {stats.map((s) => (
          <div key={s.label} className="glass-panel flex flex-col items-center p-3">
            <span className="font-serif text-[1.5rem] leading-none text-gilded">{s.value}</span>
            <span className="mt-1 text-center text-[0.72rem] leading-tight text-haze-400">{s.label}</span>
          </div>
        ))}
      </section>
      {cards.length > 0 && (
        <section className="glass-panel p-4">
          <h3 className="px-1 font-serif text-[1.15rem] text-[color:var(--rz-ivory)]">{t('wr.cards')}</h3>
          <ul className="mt-3 grid grid-cols-4 gap-2.5 sm:grid-cols-7">
            {cards.map((c, i) => (
              <li key={`${c!.id}-${i}`}>
                <TarotCardFace card={c!} className="block h-auto w-full" />
              </li>
            ))}
          </ul>
        </section>
      )}
      <button type="button" onClick={share} disabled={busy} className="btn-primary w-full px-6 py-3.5 text-[0.95rem] disabled:opacity-50">
        ↗ {t('share.week')}
      </button>
    </Screen>
  )
}

/** Opened from elsewhere mid-week: review the week so far. */
const reviewWeekFallback = () => {
  const d = new Date(`${localDayKey()}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7))
  return d.toISOString().slice(0, 10)
}

/* ============================================================ the letter */

/** Today: "Your letter for January" — the first 7 days of the month, until opened. */
export function LetterCard({ onOpen }: { onOpen: () => void }) {
  const t = useT()
  const tag = useLocaleTag()
  const seen = useAppStore((s) => s.extras.letterSeen)
  const hasNatal = useAppStore((s) => s.hasNatal)
  const { isPro } = useEntitlements()
  const now = new Date()
  if (now.getDate() > 7 || seen === monthKey(now) || !hasNatal) return null
  const month = now.toLocaleDateString(tag, { month: 'long' })
  return (
    <button
      type="button"
      onClick={onOpen}
      className="glass-panel card-press animate-rise-in flex items-center gap-4 p-4 text-start"
      style={{ backgroundImage: 'radial-gradient(90% 130% at 100% 50%, rgba(185,169,255,0.14), transparent 60%)' }}
    >
      <span
        aria-hidden
        className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl font-serif text-2xl text-[#1a1206]"
        style={{ background: 'linear-gradient(180deg, var(--rz-gold-hi), var(--rz-gold))' }}
      >
        ✉
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5 text-[0.78rem] font-semibold text-[color:var(--rz-lilac)]">
          {t('ml.eyebrow')} {!isPro && <LockIcon className="h-3.5 w-3.5" />}
        </span>
        <span className="mt-0.5 block font-serif text-[1.12rem] leading-snug text-[color:var(--rz-ivory)]">
          {t('ml.cardTitle', { month })}
        </span>
        <span className="mt-1 block text-[0.8rem] text-haze-300">{t('ml.cardSub')}</span>
      </span>
    </button>
  )
}

const DATE_GLYPH: Record<LetterDate['kind'], string> = {
  new: '●',
  full: '○',
  'eclipse-solar': '◐',
  'eclipse-lunar': '◑',
  'merc-rx': '☿',
  'merc-direct': '☿',
  'sun-sign': '☉',
  solstice: '☉',
  equinox: '◒',
}

export function LetterScreen({ onBack, onUpgrade }: { onBack: () => void; onUpgrade: (reason?: string) => void }) {
  const t = useT()
  const tag = useLocaleTag()
  const natal = useAppStore((s) => s.natal)
  const patch = useAppStore((s) => s.patchExtras)
  const { isPro } = useEntitlements()
  const lib = useReadingLibrary()
  const letter = useMemo(() => monthLetter(natal), [natal])
  const month = letter.start.toLocaleDateString(tag, { month: 'long', year: 'numeric' })
  const close = () => {
    if (isPro) patch((e) => ({ ...e, letterSeen: letter.month }))
    onBack()
  }
  const themes = isPro ? letter.themes : letter.themes.slice(0, 1)

  return (
    <Screen eyebrow={t('ml.eyebrow')} title={t('ml.title', { month })} subtitle={t('ml.sub')} onBack={close}>
      <section className="flex flex-col gap-3">
        <h3 className="px-1 font-serif text-[1.25rem] text-gilded">{t('ml.themes')}</h3>
        {letter.themes.length === 0 && (
          <p className="glass-panel p-4 text-[0.92rem] leading-relaxed text-haze-200">{t('ml.quiet')}</p>
        )}
        {themes.map((th) => {
          const r = lib?.[th.key]
          return (
            <article key={th.key} className="glass-panel p-4">
              <p className="text-[0.78rem] font-semibold text-[color:var(--rz-lilac)]">
                {planetLabel(th.transiting, t)} · {t(`aspect.${th.aspect}` as MessageKey)} · {planetLabel(th.natal, t)}
              </p>
              <h4 className="mt-1 font-serif text-[1.25rem] leading-snug text-[color:var(--rz-ivory)]">{r?.title ?? '…'}</h4>
              {isPro && r && (
                <>
                  <p className="mt-2 text-[0.95rem] leading-relaxed text-haze-100">{r.body}</p>
                  <p className="mt-3 rounded-xl bg-white/[0.04] px-3 py-2 text-[0.88rem] leading-snug text-haze-200">
                    <span className="font-semibold text-[color:var(--rz-gold)]">{t('ml.try')} </span>
                    {r.action}
                  </p>
                </>
              )}
            </article>
          )
        })}
        {!isPro && (
          <button
            type="button"
            onClick={() => onUpgrade(t('ml.reason'))}
            className="flex items-center gap-3 rounded-2xl border border-[rgba(232,194,116,0.3)] bg-[rgba(232,194,116,0.06)] px-4 py-3.5 text-start"
          >
            <LockIcon className="h-4 w-4 shrink-0 text-[color:var(--rz-gold)]" />
            <span className="flex-1 text-[0.92rem] text-[color:var(--rz-ivory)]">{t('ml.locked')}</span>
            <span className="rounded-full bg-[var(--rz-gold)] px-2.5 py-0.5 text-[0.72rem] font-bold text-[#1a1206]">Pro</span>
          </button>
        )}
      </section>

      <section className="glass-panel p-4">
        <h3 className="px-1 font-serif text-[1.2rem] text-gilded">{t('ml.dates')}</h3>
        <ul className="mt-2 flex flex-col">
          {letter.dates.map((d) => (
            <li key={`${d.kind}-${d.at.getTime()}`} className="flex items-center gap-3 border-b border-white/[0.06] px-1 py-2.5 last:border-0">
              <span className="data w-14 shrink-0 text-[0.8rem] text-haze-300">
                {d.at.toLocaleDateString(tag, { day: 'numeric', month: 'short' })}
              </span>
              <span aria-hidden className="w-6 shrink-0 text-center font-serif text-[1.1rem] text-[color:var(--rz-gold)]">
                {DATE_GLYPH[d.kind]}
              </span>
              <span className="flex-1 text-[0.9rem] text-haze-100">
                {t(`ml.d.${d.kind}` as MessageKey, { sign: d.sign ? signLabel(d.sign, t) : '' })}
              </span>
              {d.sign && <span className="font-serif text-haze-400">{zodiacGlyph(d.sign)}</span>}
            </li>
          ))}
        </ul>
      </section>
    </Screen>
  )
}
