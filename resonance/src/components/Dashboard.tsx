import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useAppStore } from '../store/useAppStore'
import { Aura } from './Aura'
import { computeAura } from '../lib/aura'
import { usePrescription } from '../lib/prescription'
import { moonVoidOfCourseCached } from '../lib/lunar'
import { MoonStampCard } from './MoonStamps'
import { SkySeasonCard } from './SkySeasonCard'
import { LetterCard, WeekCard } from './WeekAndMonth'
import { IntentionCard } from './IntentionAsk'
import { todayOrder } from '../lib/adapt'
import { computeFasting } from '../lib/fasting'
import { buildQuickHoroscope } from '../lib/horoscope'
import { useReadingLibrary } from '../lib/readings'
import { useEntitlements } from '../lib/premium'
import {
  chakraLabel,
  phaseLabel,
  planetLabel,
  useLocaleTag,
  useT,
} from '../lib/i18n'
import { crystalName } from '../lib/crystals'
import { chakraColor, zodiacGlyph } from '../lib/resonanceData'
import { planetSymbol } from '../data/esoteric'
import type { MessageKey } from '../lib/locales/en'
import { localDayKey } from '../lib/timezone'
import { TodaysPractice } from './TodaysPractice'
import { BirthdayCard } from './BirthdayCard'
import { StreakMoment } from './StreakGuard'
import { TodayHero } from './TodayHero'
import { ASPECT_GLYPH } from '../lib/astrology'
import type { NavSub } from './Layout'
import type { RitualPreset } from './Ritual'
import type { TabKey } from '../types/resonance'
import { ChevronIcon, LockIcon } from './icons'
import { YOGA_FLOWS } from '../lib/yoga'
import artStone from '../assets/art/orb-stone.webp'
import artField from '../assets/art/orb-field.webp'
import artTarotDeck from '../assets/art/icon-tarot-deck.webp'
import artRuneStone from '../assets/art/icon-rune-stone.webp'
import artHoroscope from '../assets/art/icon-horoscope.webp'
import artTransits from '../assets/art/icon-transits.webp'
import artMoon from '../assets/art/icon-moon.webp'
import artMeditate from '../assets/art/icon-meditate.webp'
import artBreathe from '../assets/art/icon-breathe.webp'
import { hexToHue } from '../lib/color'
import { PathBar } from './PathBar'
import { DailyRitual } from './DailyRitual'
import { GiftReveal } from './GiftReveal'

interface DashboardProps {
  onRitual: (preset: RitualPreset) => void
  onUpgrade: (reason?: string) => void
  onTab: (tab: TabKey) => void
  /** Opens a pushed screen through App's gate (horoscope / compat are Pro). */
  onOpen: (sub: NavSub) => void
  onChakras: () => void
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
  onChakras,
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
  const sessionLog = useAppStore((s) => s.sessionLog)
  const moodLog = useAppStore((s) => s.moodLog)
  const covered = useAppStore((s) => s.streakGuard.covered)
  const tarotDrawnDay = useAppStore((s) => s.tarotDrawnDay)
  const runeDrawnDay = useAppStore((s) => s.runeDrawnDay)
  const noteReading = useAppStore((s) => s.noteReading)
  const noteUse = useAppStore((s) => s.noteUse)
  const usage = useAppStore((s) => s.extras.usage)
  const intention = useAppStore((s) => s.extras.intention)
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
  // the lunar-day read only changes with the hour; recompute per 5-min tick
  const fasting = useMemo(
    () => computeFasting(new Date(bucket * 300_000), t),
    [bucket, t],
  )

  const focusChakra = chakra?.key ?? transit?.resonantChakra ?? 'heart'
  const aura = computeAura(focusChakra, sessionLog, moodLog, covered)
  const focusPlanet = sky.find((p) => p.body === transit?.body)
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
  const heroStone = rx.stones[0]
  const vocSoon = voc.active || (voc.hoursUntil != null && voc.hoursUntil < 4)
  const tarotDrawn = tarotDrawnDay === localDayKey()
  const runeDrawn = runeDrawnDay === localDayKey()
  const topAspects = aspects.slice(0, 3)

  const glyphs = transit
    ? [
        planetSymbol(transit.body),
        zodiacGlyph(transit.sign),
        ...(transit.target ? [planetSymbol(transit.target)] : []),
      ].filter(Boolean)
    : []

  return (
    <div className="flex flex-col gap-5 md:gap-6">
      {/* your path: level ring, title, Light, streak */}
      <PathBar onOpen={() => onTab('you')} />

      {/* the daily loop — right under the path, so the day's goal is the first thing seen: check in → card → 1-minute practice → cosmic gift */}
      <DailyRitual
        onCheckIn={() => onOpen('mood')}
        onCard={() => onTab('tarot')}
        onPractice={() => onRitual({ mode: 'breath', minutes: 1, skipIntro: true })}
        onGift={() => setGiftOpen(true)}
      />
      {giftOpen && <GiftReveal onClose={() => setGiftOpen(false)} />}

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

      {/* ======== the hero — a cinematic plate ======== */}
      <TodayHero
        eyebrow={when.date}
        greeting={t(when.greetingKey)}
        headline={transit ? rx.headline : t('dash.attuning')}
        glyphs={glyphs}
        mantra={
          transit && (
            <figure className="glass-veil animate-bloom-in w-full max-w-[30rem] rounded-[1.4rem] px-6 py-5 md:px-8">
              <blockquote className="display text-[1.45rem] leading-[1.25] text-[#fbf3df] md:text-[1.7rem]">
                “{t(rx.mantra)}”
              </blockquote>
              <figcaption className="mt-2.5 text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-[color:var(--rz-gold)]">
                {t('dash.mantra')}
              </figcaption>
            </figure>
          )
        }
      />

      {/* once, for people who onboarded before the focus question */}
      <IntentionCard />

      {/* once a year — the solar return */}
      <BirthdayCard onRitual={onRitual} />

      {/* Moon Shield saved the streak / a relight is on offer — today only */}
      <StreakMoment onRitual={onRitual} />

      {/* a sky season (Mercury retrograde, an eclipse, a solstice): what it is, until when, what it pays */}
      <SkySeasonCard onOpen={() => onOpen('badges')} />

      {/* the lunar cycle: set an intention at the new Moon, seal it at the full Moon */}
      <MoonStampCard />

      {/* Sunday / Monday: the week in review · the first week of the month: the letter */}
      <WeekCard onOpen={() => onOpen('week')} />
      <LetterCard onOpen={() => onOpen('letter')} />

      {/* ======== practice · the day at a glance ======== */}
      <div className="grid gap-5 xl:grid-cols-5">
        {/* today's practice — the one gold card: four ways in, today's pick lit in the day's hue */}
        <section className="glass-panel glass-gold animate-rise-in relative overflow-hidden p-5 md:p-6 xl:col-span-3">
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

        {/* aura · field · stone — symbolic, and labelled as such */}
        <section className="glass-panel animate-rise-in flex flex-col p-4 pt-5 xl:col-span-2">
          <div className="grid flex-1 grid-cols-3 divide-x divide-white/10 rtl:divide-x-reverse">
            <button
              type="button"
              onClick={() => onTab('you')}
              className="card-press group flex flex-col items-center gap-1.5 px-1"
            >
              <span className="grid h-24 w-24 place-items-center transition-transform duration-500 group-hover:scale-105">
                <Aura
                  state={aura}
                  size={96}
                  className="h-24 w-24 drop-shadow-[0_16px_18px_rgba(0,0,0,0.55)]"
                />
              </span>
              <span className="eyebrow">{t('dash.slotAura')}</span>
              <span className="font-serif text-[1.05rem] text-[color:var(--rz-ivory)]">
                {Math.round(aura.score * 100)}%
              </span>
            </button>
            <button
              type="button"
              onClick={onChakras}
              className="card-press group flex flex-col items-center gap-1.5 px-1"
            >
              <span className="relative grid h-24 w-24 place-items-center transition-transform duration-500 group-hover:scale-105">
                <span
                  aria-hidden
                  className="absolute h-20 w-20 rounded-full blur-xl"
                  style={{
                    background: `radial-gradient(circle, ${chakraColor(focusChakra)} 0%, transparent 72%)`,
                    opacity: 0.6,
                  }}
                />
                <img
                  src={artField}
                  alt=""
                  aria-hidden
                  className="animate-aura-breathe relative h-20 w-20 object-contain"
                  style={{
                    filter: `hue-rotate(${hexToHue(chakraColor(focusChakra)) - 25}deg) saturate(1.4) drop-shadow(0 14px 16px rgba(0,0,0,0.55))`,
                  }}
                />
              </span>
              <span className="eyebrow">{t('dash.slotField')}</span>
              <span className="w-full truncate text-center font-serif text-[1.05rem] text-[color:var(--rz-ivory)]">
                {chakraLabel(focusChakra, t)}
                {focusPlanet?.retrograde ? ' ℞' : ''}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onOpen('stones')}
              className="card-press group flex flex-col items-center gap-1.5 px-1"
            >
              <span className="relative grid h-24 w-24 place-items-center transition-transform duration-500 group-hover:scale-105">
                <span
                  aria-hidden
                  className="absolute h-20 w-20 rounded-full blur-xl"
                  style={{
                    background: `radial-gradient(circle, ${heroStone?.color ?? 'var(--rz-glow)'} 0%, transparent 72%)`,
                    opacity: 0.55,
                  }}
                />
                <img
                  src={artStone}
                  alt=""
                  aria-hidden
                  className="relative h-[5.5rem] w-[5.5rem] object-contain"
                  style={{
                    filter: `hue-rotate(${
                      heroStone ? hexToHue(heroStone.color) - 25 : 0
                    }deg) drop-shadow(0 14px 16px rgba(0,0,0,0.55))`,
                  }}
                />
              </span>
              <span className="eyebrow">{t('dash.slotStone')}</span>
              <span className="w-full truncate px-1 text-center font-serif text-[1.05rem] text-[color:var(--rz-ivory)]">
                {heroStone ? crystalName(heroStone.name, t) : '—'}
              </span>
            </button>
          </div>
          <p className="mt-3 text-center text-[11px] leading-snug text-haze-400">
            {t('dash.symbolicNote')}
          </p>
        </section>
      </div>

      {/* ======== your day — one card per thing, no repeats ======== */}
      <h2 className="mt-1 px-1 font-serif text-[1.5rem] text-[color:var(--rz-ivory)] md:text-[1.75rem]">
        {t('dash.yourDay')}
      </h2>

      <div className="grid grid-cols-2 gap-3.5 md:grid-cols-4 md:gap-5">
        {/* daily horoscope — the free quick read, full reading behind Pro */}
        {quick && (
          <Widget
            label={t('scr.quick.eyebrow')}
            art={artHoroscope}
            onClick={() => {
              noteReading()
              noteUse('horoscope')
              onOpen('horoscope')
            }}
            className="col-span-2 min-h-[11.5rem]"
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
                <span className="mt-1.5 line-clamp-2 text-[0.86rem] leading-snug text-haze-300">
                  {written.text}
                </span>
              </>
            ) : (
              <span className="line-clamp-4 pe-6 font-serif text-[1.08rem] leading-snug text-[color:var(--rz-ivory)] md:pe-10">
                {quick.weather}
              </span>
            )}
            <span className="mt-auto pt-3 text-[0.8rem] font-semibold text-[color:var(--rz-gold)]">
              {isPro ? t('scr.quick.readFull') : t('scr.quick.fullPro')}
            </span>
          </Widget>
        )}

        {/* the four small cards, in the order you use them (your focus breaks ties) */}
        {todayOrder(usage, intention).map((key, i) => {
          switch (key) {
            case 'transits':
              return (
            <Widget
              key="transits"
              label={t('sky.tileTransits')}
              art={artTransits}
              onClick={() => {
                noteUse('transits')
                onOpen('transits')
              }}
              className="min-h-[10.5rem]"
              delay={60 * (i + 1)}
            >
              {topAspects[0] ? (
                <>
                  <span aria-hidden className="mt-1 font-serif text-[1.6rem] leading-none text-[color:var(--rz-ivory)]">
                    {planetSymbol(topAspects[0].transiting)}{' '}
                    <span
                      style={{
                        color:
                          topAspects[0].def.harmony === 'hard'
                            ? '#f4a3a3'
                            : topAspects[0].def.harmony === 'soft'
                              ? '#9fe0c8'
                              : 'var(--rz-lilac)',
                      }}
                    >
                      {ASPECT_GLYPH[topAspects[0].def.name] ?? '·'}
                    </span>{' '}
                    {planetSymbol(topAspects[0].other)}
                  </span>
                  <span className="mt-2 block pe-2 text-[0.86rem] leading-snug text-haze-100">
                    {planetLabel(topAspects[0].transiting, t)} · {planetLabel(topAspects[0].other, t)}
                  </span>
                  <span className="mt-auto pe-6 pt-2 text-[0.76rem] leading-snug text-haze-300">
                    {t('sky.transitsCount', { n: aspects.length })}
                  </span>
                </>
              ) : (
                <span className="mt-1 pe-6 font-serif text-[1.15rem] leading-snug text-[color:var(--rz-ivory)]">
                  {t('sky.transitsEmpty')}
                </span>
              )}
            </Widget>
              )
            case 'moon':
              return (
            <Widget
              key="moon"
              label={t('sky.tileMoon')}
              art={artMoon}
              title={transit ? phaseLabel(transit.moonPhase, t) : undefined}
              onClick={() => {
                noteUse('moon')
                onOpen('moon')
              }}
              className="min-h-[10.5rem]"
              delay={60 * (i + 1)}
            >
              {transit && (
                <>
                  <span className="data text-[0.76rem] text-haze-300">
                    {Math.round(transit.illumination)}% ·{' '}
                    {t('dash.lunarDay', { n: fasting.tithi.day })}
                  </span>
                  <span className="mt-auto pe-6 pt-3 text-[0.84rem] leading-snug text-haze-100">
                    {fasting.label}
                  </span>
                </>
              )}
            </Widget>
              )
            case 'tarot':
              return (
            <Widget
              key="tarot"
              label={t('dash.dailyTarot')}
              art={artTarotDeck}
              onClick={() => {
                noteUse('tarot')
                onTab('tarot')
              }}
              className="min-h-[10.5rem]"
              delay={60 * (i + 1)}
            >
              <span className="mt-auto pe-6 font-serif text-[1.02rem] leading-snug text-[color:var(--rz-ivory)]">
                {tarotDrawn ? t('dash.tarotSeen') : t('dash.tarotNew')}
              </span>
            </Widget>
              )
            default:
              return (
            <Widget
              key="rune"
              label={t('dash.dailyRune')}
              art={artRuneStone}
              onClick={() => {
                noteUse('rune')
                onOpen('runes')
              }}
              className="min-h-[10.5rem]"
              delay={60 * (i + 1)}
            >
              <span className="mt-auto pe-6 font-serif text-[1.02rem] leading-snug text-[color:var(--rz-ivory)]">
                {runeDrawn ? t('dash.runeSeen') : t('dash.runeNew')}
              </span>
            </Widget>
              )
          }
        })}

        {/* the full practice library — a slim row to close the day */}
        <button
          type="button"
          onClick={() => onOpen('library')}
          className="glass-panel card-lift card-press animate-rise-in group col-span-2 flex items-center gap-4 p-4 text-start md:col-span-4"
          style={{ animationDelay: '300ms' }}
        >
          <img
            src={artBreathe}
            alt=""
            aria-hidden
            className="h-14 w-14 shrink-0 object-contain"
            style={{ filter: 'drop-shadow(0 8px 12px rgba(0,0,0,0.55))' }}
          />
          <span className="min-w-0 flex-1">
            <span className="block font-serif text-[1.1rem] leading-tight text-[color:var(--rz-ivory)]">
              {t('tp.fullLibrary')}
            </span>
            <span className="mt-0.5 block text-[0.8rem] leading-snug text-haze-300">
              {t('tp.librarySub')} · {t('yoga.flowCount', { n: Object.keys(YOGA_FLOWS).length })}
            </span>
          </span>
          <ChevronIcon className="h-4 w-4 shrink-0 -scale-x-100 text-[color:var(--rz-lilac)] opacity-60 transition group-hover:opacity-100 rtl:scale-x-100" />
        </button>
      </div>

      {!hasNatal && (
        <button
          type="button"
          onClick={() => onOpen('chart')}
          className="text-center text-xs uppercase tracking-[0.14em] text-[color:var(--rz-gold)] hover:text-[color:var(--rz-gold-hi)]"
        >
          {t('dash.addBirth')}
        </button>
      )}
    </div>
  )
}
