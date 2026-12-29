import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useAppStore } from '../store/useAppStore'
import { usePrescription } from '../lib/prescription'
import { moonVoidOfCourseCached } from '../lib/lunar'
import { MoonStampCard } from './MoonStamps'
import { SkySeasonCard } from './SkySeasonCard'
import { LetterCard, WeekCard } from './WeekAndMonth'
import { IntentionCard } from './IntentionAsk'
import { buildQuickHoroscope } from '../lib/horoscope'
import { useReadingLibrary } from '../lib/readings'
import { useEntitlements } from '../lib/premium'
import { useLocaleTag, useT } from '../lib/i18n'
import { zodiacGlyph } from '../lib/resonanceData'
import { planetSymbol } from '../data/esoteric'
import type { MessageKey } from '../lib/locales/en'
import { TodaysPractice } from './TodaysPractice'
import { BirthdayCard } from './BirthdayCard'
import { StreakMoment } from './StreakGuard'
import { TodayHero } from './TodayHero'
import type { NavSub } from './Layout'
import type { RitualPreset } from './Ritual'
import type { TabKey } from '../types/resonance'
import { ChevronIcon, LockIcon } from './icons'
import artHoroscope from '../assets/art/icon-horoscope.webp'
import artMeditate from '../assets/art/icon-meditate.webp'
import { PathBar } from './PathBar'
import { DailyRitual } from './DailyRitual'
import { GiftReveal } from './GiftReveal'

interface DashboardProps {
  onRitual: (preset: RitualPreset) => void
  onUpgrade: (reason?: string) => void
  onTab: (tab: TabKey) => void
  /** Opens a pushed screen through App's gate (horoscope / compat are Pro). */
  onOpen: (sub: NavSub) => void
}

const greetingKey = (h: number): MessageKey =>
  h < 5
    ? 'dash.greetingNight'
    : h < 12
      ? 'dash.greetingMorning'
      : h < 18
        ? 'dash.greetingAfternoon'
        : 'dash.greetingEvening'

/**
 * A dashboard widget — glass card, a quiet sentence-case label in moonlight lilac, the content
 * in ivory serif, a "more" chevron. Gold is kept for what you can act on (links, CTAs).
 */
function Widget({
  label,
  title,
  art,
  onClick,
  className = '',
  delay = 0,
  locked = false,
  children,
}: {
  label: string
  title?: ReactNode
  art?: string
  onClick: () => void
  className?: string
  delay?: number
  locked?: boolean
  children?: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`glass-panel card-lift card-press animate-rise-in group relative flex flex-col overflow-hidden p-4.5 text-start md:p-5 ${className}`}
      style={{ animationDelay: `${delay}ms` }}
    >
      {art && (
        <img
          src={art}
          alt=""
          aria-hidden
          className="pointer-events-none absolute -end-2 -top-2 h-[5.25rem] w-[5.25rem] object-contain opacity-95 transition-transform duration-500 group-hover:scale-110 md:h-24 md:w-24"
          style={{ filter: 'drop-shadow(0 10px 14px rgba(0,0,0,0.6))' }}
        />
      )}
      <span className="eyebrow relative flex items-center gap-1.5 pe-16">
        {label}
        {locked && <LockIcon className="h-3.5 w-3.5 opacity-70" />}
      </span>
      {title && (
        <span className="relative mt-1.5 block pe-14 font-serif text-[1.3rem] leading-tight text-[color:var(--rz-ivory)]">
          {title}
        </span>
      )}
      <span className="relative mt-2 flex flex-1 flex-col">{children}</span>
      <ChevronIcon className="absolute bottom-4 end-4 h-4 w-4 -scale-x-100 text-[color:var(--rz-lilac)] opacity-60 transition group-hover:opacity-100 rtl:scale-x-100" />
    </button>
  )
}

export function Dashboard({
  onRitual,
  onUpgrade,
  onTab,
  onOpen,
}: DashboardProps) {
  const t = useT()
  const localeTag = useLocaleTag()
  const { isPro } = useEntitlements()
  const transit = useAppStore((s) => s.transit)
  const chakra = useAppStore((s) => s.chakra)
  const sky = useAppStore((s) => s.sky)
  const aspects = useAppStore((s) => s.aspects)
  const crystals = useAppStore((s) => s.dailyCrystals)
  const hasNatal = useAppStore((s) => s.hasNatal)
  const suggestedPattern = useAppStore((s) => s.suggestedPattern)
  const transitHouses = useAppStore((s) => s.transitHouses)
  const noteReading = useAppStore((s) => s.noteReading)
  const noteUse = useAppStore((s) => s.noteUse)
  const [giftOpen, setGiftOpen] = useState(false)

  const [bucket, setBucket] = useState(() => Math.floor(Date.now() / 300_000))
  useEffect(() => {
    const id = window.setInterval(
      () => setBucket(Math.floor(Date.now() / 300_000)),
      300_000,
    )
    return () => window.clearInterval(id)
  }, [])
  const voc = useMemo(
    () => moonVoidOfCourseCached(new Date(bucket * 300_000)),
    [bucket],
  )
  const when = useMemo(() => {
    const d = new Date()
    return {
      greetingKey: greetingKey(d.getHours()),
      date: d.toLocaleDateString(localeTag, {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
      }),
    }
  }, [localeTag])
  const rx = usePrescription()
  const library = useReadingLibrary()
  const quick = useMemo(
    () =>
      transit && chakra
        ? buildQuickHoroscope(
            {
              transit,
              chakra,
              crystals,
              aspects,
              sky,
              hasNatal,
              suggestedPattern,
              transitHouses,
              library,
            },
            t,
          )
        : null,
    [transit, chakra, crystals, aspects, sky, hasNatal, suggestedPattern, transitHouses, library, t],
  )

  // the day's hand-written reading leads the card when there is one
  const written = quick?.notes.find((n) => n.title) ?? null
  const vocSoon = voc.active || (voc.hoursUntil != null && voc.hoursUntil < 4)

  const glyphs = transit
    ? [
        planetSymbol(transit.body),
        zodiacGlyph(transit.sign),
        ...(transit.target ? [planetSymbol(transit.target)] : []),
      ].filter(Boolean)
    : []

  return (
    <div className="flex flex-col gap-5 md:gap-6">
      {/* your path, as one quiet line: ring · title · level … streak */}
      <PathBar onOpen={() => onTab('you')} />

      {/* the hero, compact: date, greeting, the day's focus */}
      <TodayHero
        eyebrow={when.date}
        greeting={t(when.greetingKey)}
        headline={transit ? rx.headline : t('dash.attuning')}
        glyphs={glyphs}
      />

      {/* no chart yet: the one gold ask on the screen */}
      {!hasNatal && (
        <section className="glass-panel glass-gold animate-rise-in relative overflow-hidden p-5">
          <img src={artHoroscope} alt="" aria-hidden className="pointer-events-none absolute -end-3 -top-3 h-24 w-24 object-contain opacity-90" />
          <h2 className="pe-20 font-serif text-[1.4rem] leading-tight text-gilded">{t('dash.addBirthTitle')}</h2>
          <p className="mt-1.5 pe-6 text-[0.92rem] leading-relaxed text-haze-200">{t('dash.addBirthSub')}</p>
          <button type="button" onClick={() => onOpen('chart')} className="btn-gold mt-4 inline-flex min-h-12 w-full items-center justify-center px-5 text-[0.95rem] font-semibold">
            {t('dash.addBirthCta')}
          </button>
        </section>
      )}

      {/* the day's reading leads — the written one when there is one */}
      {quick && (
          <Widget
            label={hasNatal ? t('dash.yourReading') : t('dash.generalReading')}
            art={artHoroscope}
            onClick={() => {
              noteReading()
              noteUse('horoscope')
              onOpen('horoscope')
            }}
            className="min-h-[12rem]"
            locked={!isPro}
          >
            {written ? (
              <>
                <span className="pe-16 text-[0.78rem] font-medium text-haze-400">
                  {written.label}
                </span>
                <span className="mt-1 line-clamp-2 pe-10 font-serif text-[1.22rem] leading-snug text-[color:var(--rz-ivory)] md:pe-14">
                  {written.title}
                </span>
                <span className="mt-1.5 line-clamp-4 text-[0.92rem] leading-relaxed text-haze-200">
                  {written.text}
                </span>
              </>
            ) : (
              <span className="line-clamp-4 pe-16 font-serif text-[1.08rem] leading-snug text-[color:var(--rz-ivory)] md:pe-20">
                {quick.weather}
              </span>
            )}
            <span className="mt-auto pt-3 text-[0.8rem] font-semibold text-[color:var(--rz-gold)]">
              {isPro ? t('scr.quick.readFull') : t('scr.quick.fullPro')}
            </span>
          </Widget>
        )}

      {/* the daily loop: check in → card → 1-minute practice → gift */}
      <DailyRitual
        onCheckIn={() => onOpen('mood')}
        onCard={() => onTab('tarot')}
        onPractice={() => onRitual({ mode: 'breath', minutes: 1, skipIntro: true })}
        onGift={() => setGiftOpen(true)}
      />
      {giftOpen && <GiftReveal onClose={() => setGiftOpen(false)} />}

      {/* today's practice */}
      <section className={`glass-panel ${hasNatal ? 'glass-gold' : ''} animate-rise-in relative overflow-hidden p-5 md:p-6`}>
          <img
            src={artMeditate}
            alt=""
            aria-hidden
            className="pointer-events-none absolute -bottom-6 -end-6 h-40 w-40 object-contain opacity-[0.1]"
          />
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h2 className="font-serif text-[1.45rem] leading-tight text-gilded md:text-[1.6rem]">
              {t('tp.today')}
            </h2>
            {rx.urgent && (
              <span className="rounded-full border border-[rgba(232,194,116,0.35)] px-2.5 py-0.5 text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-[color:var(--rz-gold)]">
                {t('tp.restoreFirst')}
              </span>
            )}
          </div>
          <p className="relative mt-2 text-[0.95rem] leading-relaxed text-haze-100">
            {rx.directive}
          </p>
          <TodaysPractice
            variant="inline"
            onLaunch={onRitual}
            onUpgrade={onUpgrade}
            className="relative mt-3"
          />
        </section>

      {/* "for you": today's moments, at most two at a time (CSS caps the count, so a card
          that has nothing to say renders nothing and the next one moves up). Ordered
          by how soon each goes away: the void-of-course window, today-only streak
          news, the birthday, the one-time focus question, the week (Sun/Mon), the
          letter (1st–7th), the Moon stamp, then a sky season (weeks long). */}
      <section className="flex flex-col gap-4 [&:not(:has(>div>*))]:hidden">
        <h2 className="px-1 font-serif text-[1.5rem] text-[color:var(--rz-ivory)]">{t('dash.forYou')}</h2>
        <div className="flex flex-col gap-4 [&>*:nth-child(n+3)]:hidden">
          {vocSoon && (
        <button
          type="button"
          onClick={() =>
            onRitual({ mode: 'breath', minutes: 2, skipIntro: true })
          }
          className="glass-panel card-press animate-rise-in flex items-center justify-between gap-3 border-amber-400/25 p-3 text-start md:me-28"
        >
          <span className="text-sm text-amber-200">
            {voc.active
              ? voc.until
                ? t('scr.voc.active', {
                    time: new Date(voc.until).toLocaleTimeString(localeTag, {
                      hour: '2-digit',
                      minute: '2-digit',
                    }),
                  })
                : t('scr.voc.activeSoon')
              : t('scr.voc.upcoming', {
                  hours: voc.hoursUntil?.toFixed(1) ?? '',
                })}
          </span>
          <span className="shrink-0 text-[10px] uppercase tracking-[0.14em] text-amber-300">
            {t('scr.voc.twoMin')}
          </span>
        </button>
      )}
          <StreakMoment onRitual={onRitual} />
          <BirthdayCard onRitual={onRitual} />
          <IntentionCard />
          <WeekCard onOpen={() => onOpen('week')} />
          <LetterCard onOpen={() => onOpen('letter')} />
          <MoonStampCard onAlbum={() => onOpen('moonstamps')} />
          <SkySeasonCard onOpen={() => onOpen('badges')} />
        </div>
      </section>

      {/* the mantra closes the day */}
      {transit && (
        <figure className="glass-panel animate-rise-in px-6 py-6 text-center">
          <figcaption className="text-[0.72rem] font-semibold uppercase tracking-[0.18em] text-[color:var(--rz-gold)]">
            {t('dash.mantra')}
          </figcaption>
          <blockquote className="display mt-2 text-[1.4rem] leading-[1.3] text-[#fbf3df]">
            “{t(rx.mantra)}”
          </blockquote>
        </figure>
      )}
    </div>
  )
}
