import { useMemo, useState, type ReactNode } from 'react'
import { useAppStore } from '../store/useAppStore'
import { computeAura } from '../lib/aura'
import { moodLabel, signLabel, useLocaleTag, useT, type TFn } from '../lib/i18n'
import { enableNotifications, syncNotifications } from '../lib/notifications'
import { AURA_GLOWS, glowColor, QUESTS } from '../lib/progress'
import { haptic } from '../lib/haptics'
import { chakraColor } from '../lib/resonanceData'
import { chakraName, levelTitle, nextName, usePath } from '../lib/usePath'
import type { MessageKey } from '../lib/locales/en'
import { PathRing } from './PathRing'
import { practiceStreak } from '../lib/streak'
import { localDayKey } from '../lib/timezone'
import { useEntitlements } from '../lib/premium'
import { useAuth } from '../lib/auth'
import { zodiacGlyph } from '../lib/resonanceData'
import { GlyphBadge, ListRow } from './ui'
import { MoonShieldRow } from './StreakGuard'
import { CheckIcon, FlameIcon, JournalIcon, LockIcon, PulseIcon, SparkIcon } from './icons'
import { GemArt } from './ui'
import { Medallion } from './Collections'
import { useBadges } from '../lib/useBadges'
import { moonCycle } from '../lib/moonStamps'
import { StampArt } from './MoonStamps'
import { BADGES } from '../lib/badges'
import { CABINET_CRYSTALS } from '../data/esoteric'
import { RUNE_KEYS } from '../lib/runes'
import { TAROT_DECK } from '../lib/tarot'
import { constellationState } from '../lib/constellations'
import { PATTERNS_UNLOCK, QUARTERS, isBright, moodPatterns } from '../lib/moodPatterns'
import { WEEK_BONUS, weekDays, weekStart, weekState, type ChallengeId } from '../lib/weekly'
import { SIGNS } from '../lib/ephemeris'
import { shareSignature } from '../lib/shareCards'
import artDeck from '../assets/art/icon-tarot-deck.webp'
import artRune from '../assets/art/icon-rune-stone.webp'

interface YouViewProps {
  onOpen: (view: 'journal' | 'mood' | 'settings' | 'deck' | 'runebag' | 'cabinet' | 'badges' | 'runes' | 'moonstamps') => void
  onUpgrade: () => void
  onAuth: () => void
  /** Jump to the Readings tab (for the "draw your first card" quest). */
  onCards?: () => void
  /** Open the practice picker (for the practice quests). */
  onPractice?: () => void
}

type YouSection = 'path' | 'collection' | 'profile'
const SEG_KEY = 'rz-you-section'

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="animate-rise-in">
      <p className="eyebrow mb-2 px-1">{title}</p>
      <div className="flex flex-col gap-2.5">{children}</div>
    </section>
  )
}

/** A gold-ringed icon for the list rows — the same medallion the transit rows use. */
function RowIcon({ children }: { children: ReactNode }) {
  return (
    <span
      aria-hidden
      className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-[color:var(--rz-gold)]"
      style={{
        background: 'radial-gradient(circle at 50% 35%, rgba(232,194,116,0.18), rgba(6,8,22,0.85) 70%)',
        boxShadow: 'inset 0 0 0 1.5px rgba(232,194,116,0.55)',
      }}
    >
      {children}
    </span>
  )
}

/** One tile in the stats row. */
function Stat({ label, value, sub, onClick, icon }: {
  label: string
  value: ReactNode
  sub?: string
  onClick?: () => void
  icon?: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="glass-panel card-press flex flex-col items-start gap-1 p-3.5 text-start"
    >
      <span className="flex items-center gap-1 text-[0.74rem] font-medium text-haze-300">
        {icon}
        <span className="inline-block first-letter:uppercase">{label}</span>
      </span>
      <span className="font-serif text-[1.55rem] leading-none text-gilded">{value}</span>
      {sub && <span className="data text-[0.7rem] text-haze-400">{sub}</span>}
    </button>
  )
}

/** The aura glows the levels unlock: wear one, see what the next level brings. */
function GlowPicker({ levelIndex }: { levelIndex: number }) {
  const t = useT()
  const worn = useAppStore((s) => s.auraGlow)
  const setAuraGlow = useAppStore((s) => s.setAuraGlow)
  const current = glowColor(worn, levelIndex) ? worn : null
  const options: { key: string | null; color: string; level: number }[] = [
    { key: null, color: 'rgba(255,255,255,0.35)', level: 0 },
    ...AURA_GLOWS,
  ]
  return (
    <section className="glass-panel animate-rise-in p-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-serif text-[1.2rem] text-gilded">{t('glow.title')}</h2>
        <span className="text-[0.75rem] text-haze-400">{t('glow.hint')}</span>
      </div>
      <div className="mt-3 grid grid-cols-7 gap-1.5">
        {options.map((o) => {
          const open = levelIndex >= o.level
          const on = current === o.key
          const name = o.key ? t(`glow.${o.key}` as MessageKey) : t('glow.natural')
          return (
            <button
              key={o.key ?? 'natural'}
              type="button"
              disabled={!open}
              aria-pressed={on}
              aria-label={open ? name : `${name} · ${t('glow.locked', { n: o.level + 1 })}`}
              onClick={() => {
                haptic('tap')
                setAuraGlow(o.key)
              }}
              className="flex flex-col items-center gap-1.5 rounded-xl py-1.5 transition active:scale-95 disabled:active:scale-100"
            >
              <span
                className="grid h-9 w-9 place-items-center rounded-full"
                style={{
                  background: open
                    ? `radial-gradient(circle at 35% 30%, #fff8, ${o.color} 45%, color-mix(in srgb, ${o.color} 40%, #05060f))`
                    : 'rgba(255,255,255,0.05)',
                  boxShadow: on
                    ? `0 0 0 2px #05060f, 0 0 0 3.5px ${o.key ? o.color : 'var(--rz-gold)'}, 0 0 14px ${o.color}`
                    : 'inset 0 0 0 1px rgba(255,255,255,0.12)',
                }}
              >
                {!open && <LockIcon className="h-3.5 w-3.5 text-haze-500" />}
              </span>
              <span className={`text-[0.62rem] leading-tight ${on ? 'text-[color:var(--rz-gold)]' : open ? 'text-haze-300' : 'text-haze-500'}`}>
                {open ? name : t('glow.locked', { n: o.level + 1 })}
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}

/** The first-week quests, with what each pays; tapping one takes you to it. */
function BeginnersPath({ actions }: { actions: Partial<Record<string, () => void>> }) {
  const t = useT()
  const { quests } = usePath()
  const done = QUESTS.filter((q) => quests[q.id]).length
  if (done === QUESTS.length) return null
  return (
    <section className="glass-panel animate-rise-in p-4">
      <div className="flex items-baseline justify-between gap-3 px-1">
        <h3 className="font-serif text-[1.25rem] text-gilded">{t('quest.title')}</h3>
        <span className="data text-[0.8rem] text-haze-300">
          {done}/{QUESTS.length}
        </span>
      </div>
      <p className="mt-0.5 px-1 text-[0.8rem] text-haze-400">
        {t('quest.sub', { done, total: QUESTS.length })}
      </p>
      <ul className="mt-3 flex flex-col gap-1.5">
        {QUESTS.map((q) => {
          const ok = !!quests[q.id]
          const go = actions[q.id]
          return (
            <li key={q.id}>
              <button
                type="button"
                disabled={ok || !go}
                onClick={go}
                className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-start transition enabled:active:bg-white/5"
              >
                <span
                  aria-hidden
                  className="grid h-6 w-6 shrink-0 place-items-center rounded-full"
                  style={
                    ok
                      ? { background: 'linear-gradient(180deg, var(--rz-gold-hi), var(--rz-gold))' }
                      : { boxShadow: 'inset 0 0 0 1.5px rgba(255,255,255,0.22)' }
                  }
                >
                  {ok && <CheckIcon className="h-3.5 w-3.5 text-[#1a1206]" />}
                </span>
                <span className={`flex-1 text-[0.92rem] ${ok ? 'text-haze-400 line-through decoration-white/20' : 'text-[color:var(--rz-ivory)]'}`}>
                  {t(`quest.${q.id}` as MessageKey)}
                </span>
                <span className={`data shrink-0 text-[0.8rem] font-semibold ${ok ? 'text-haze-500' : 'text-[color:var(--rz-gold)]'}`}>
                  +{q.light} ✦
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/** This week's three challenges, with progress and the Light each pays. */
function WeekPanel({ actions }: { actions: Partial<Record<ChallengeId, () => void>> }) {
  const t = useT()
  const progress = useAppStore((s) => s.progress)
  const today = localDayKey()
  const monday = weekStart(today)
  const week = weekState(progress, monday)
  const left = 7 - weekDays(monday).indexOf(today)
  return (
    <section className="glass-panel animate-rise-in p-4">
      <div className="flex items-baseline justify-between gap-3 px-1">
        <h3 className="font-serif text-[1.25rem] text-gilded">{t('wk.title')}</h3>
        <span className="data text-[0.8rem] text-haze-300">
          {week.challenges.filter((c) => c.done).length}/3
        </span>
      </div>
      <p className="mt-0.5 px-1 text-[0.8rem] text-haze-400">
        {left <= 1 ? t('wk.subLast') : t('wk.sub', { n: left })}
      </p>
      <ul className="mt-3 flex flex-col gap-1">
        {week.challenges.map((c) => {
          const go = actions[c.id]
          return (
            <li key={c.id}>
              <button
                type="button"
                disabled={c.done || !go}
                onClick={go}
                className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-start transition enabled:active:bg-white/5"
              >
                <span
                  aria-hidden
                  className="grid h-6 w-6 shrink-0 place-items-center rounded-full"
                  style={
                    c.done
                      ? { background: 'linear-gradient(180deg, var(--rz-gold-hi), var(--rz-gold))' }
                      : { boxShadow: 'inset 0 0 0 1.5px rgba(255,255,255,0.22)' }
                  }
                >
                  {c.done && <CheckIcon className="h-3.5 w-3.5 text-[#1a1206]" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className={`block text-[0.92rem] ${c.done ? 'text-haze-400 line-through decoration-white/20' : 'text-[color:var(--rz-ivory)]'}`}>
                    {t(`wk.${c.id}` as MessageKey, { n: c.target })}
                  </span>
                  {!c.done && (
                    <span className="mt-1.5 flex items-center gap-2">
                      <span className="h-1 flex-1 overflow-hidden rounded-full bg-white/[0.08]">
                        <span
                          className="block h-full rounded-full"
                          style={{
                            width: `${Math.round((c.value / c.target) * 100)}%`,
                            background: 'linear-gradient(90deg, var(--rz-gold), var(--rz-gold-hi))',
                          }}
                        />
                      </span>
                      <span className="data text-[0.72rem] text-haze-400">
                        {c.value}/{c.target}
                      </span>
                    </span>
                  )}
                </span>
                <span className={`data shrink-0 text-[0.8rem] font-semibold ${c.done ? 'text-haze-500' : 'text-[color:var(--rz-gold)]'}`}>
                  +{c.light} ✦
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      <p
        className={`mt-2 rounded-xl px-3 py-2 text-center text-[0.82rem] ${
          week.allDone
            ? 'bg-[rgba(232,194,116,0.1)] font-semibold text-[color:var(--rz-gold)]'
            : 'bg-white/[0.03] text-haze-300'
        }`}
      >
        {week.allDone ? t('wk.allDone', { n: week.earned }) : t('wk.bonus', { n: WEEK_BONUS })}
      </p>
    </section>
  )
}

/** The four collections as tiles, each with how full it is. */
function CollectionTiles({ onOpen }: { onOpen: (v: 'deck' | 'runebag' | 'cabinet' | 'badges' | 'moonstamps') => void }) {
  const t = useT()
  const col = useAppStore((s) => s.collection)
  const { have } = useBadges()
  const cards = TAROT_DECK.filter((c) => col.tarot[c.id]).length
  const runes = RUNE_KEYS.filter((k) => col.rune[k]).length
  const stones = CABINET_CRYSTALS.filter((c) => col.crystal[c.name])
  const badges = BADGES.filter((b) => have[b.id])
  const latestStone = [...stones].sort((a, b) => (col.crystal[b.name].last > col.crystal[a.name].last ? 1 : -1))[0]
  const latestBadge = [...badges].sort((a, b) => (have[b.id] > have[a.id] ? 1 : -1))[0] ?? BADGES[0]
  const stamps = useAppStore((s) => s.extras.moonStamps)
  const sealed = Object.values(stamps).filter((x) => x.sealed).length
  const cycle = useMemo(() => moonCycle(), [])
  const tiles = [
    {
      key: 'deck' as const,
      label: t('col.deck'),
      n: cards,
      total: TAROT_DECK.length,
      art: <img src={artDeck} alt="" aria-hidden className="h-12 w-12 object-contain" />,
    },
    {
      key: 'runebag' as const,
      label: t('col.runeBag'),
      n: runes,
      total: RUNE_KEYS.length,
      art: <img src={artRune} alt="" aria-hidden className="h-12 w-12 object-contain" />,
    },
    {
      key: 'cabinet' as const,
      label: t('col.cabinet'),
      n: stones.length,
      total: CABINET_CRYSTALS.length,
      art: (
        <GemArt
          name={(latestStone ?? CABINET_CRYSTALS[0]).name}
          color={(latestStone ?? CABINET_CRYSTALS[0]).color}
          silhouette={!latestStone}
          className="h-12 w-12"
        />
      ),
    },
    {
      key: 'badges' as const,
      label: t('col.badges'),
      n: badges.length,
      total: BADGES.length,
      art: <Medallion badge={latestBadge} earned={badges.length > 0} size={46} />,
    },
  ]
  return (
    <Group title={t('col.title')}>
      <div className="grid grid-cols-2 gap-2.5">
        {tiles.map((tile) => (
          <button
            key={tile.key}
            type="button"
            onClick={() => onOpen(tile.key)}
            className="glass-panel card-press flex flex-col items-start gap-2 p-3.5 text-start"
          >
            <span className="grid h-12 w-12 place-items-center">{tile.art}</span>
            <span className="font-serif text-[1.05rem] leading-tight text-[color:var(--rz-ivory)]">{tile.label}</span>
            <span className="flex w-full items-center gap-2">
              <span className="h-1 flex-1 overflow-hidden rounded-full bg-white/[0.08]">
                <span
                  className="block h-full rounded-full"
                  style={{
                    width: `${Math.round((tile.n / tile.total) * 100)}%`,
                    background: 'linear-gradient(90deg, var(--rz-gold), var(--rz-gold-hi))',
                  }}
                />
              </span>
              <span className="data text-[0.75rem] text-haze-300">
                {tile.n}/{tile.total}
              </span>
            </span>
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={() => onOpen('moonstamps')}
        className="glass-panel card-press flex items-center gap-3.5 p-3.5 text-start"
      >
        <StampArt stamp={stamps[cycle.key]} sign={cycle.sign} size={48} />
        <span className="min-w-0 flex-1">
          <span className="block font-serif text-[1.05rem] leading-tight text-[color:var(--rz-ivory)]">{t('ms.title')}</span>
          <span className="mt-0.5 block text-[0.8rem] text-haze-400">{t('ms.tile', { n: sealed })}</span>
        </span>
      </button>
    </Group>
  )
}

/** Your Sun sign's constellation: each day in a row you practise lights a star. */
function ConstellationPanel({ streak }: { streak: number }) {
  const t = useT()
  const profile = useAppStore((s) => s.profile)
  const longest = useAppStore((s) => s.longestStreakEver)
  const c = constellationState(profile, streak, longest)
  const full = c.lit === c.total
  return (
    <section className="glass-panel animate-rise-in p-4">
      <div className="flex items-baseline justify-between gap-3 px-1">
        <h3 className="font-serif text-[1.25rem] text-gilded">{t('cs.title', { sign: signLabel(c.sign, t) })}</h3>
        <span className="data text-[0.8rem] text-haze-300">
          {c.lit}/{c.total}
        </span>
      </div>
      <svg viewBox="0 0 100 72" className="mt-2 block h-auto w-full" role="img" aria-label={t('cs.aria', { n: c.lit, total: c.total })}>
        {c.shape.lines.map(([a, b], i) => {
          const on = a < c.lit && b < c.lit
          return (
            <line
              key={i}
              x1={c.shape.stars[a][0]}
              y1={c.shape.stars[a][1]}
              x2={c.shape.stars[b][0]}
              y2={c.shape.stars[b][1]}
              stroke={on ? 'rgba(244,214,150,0.7)' : 'rgba(205,214,255,0.14)'}
              strokeWidth={on ? 0.6 : 0.4}
              strokeDasharray={on ? undefined : '1.2 1.2'}
            />
          )
        })}
        {c.shape.stars.map(([x, y], i) =>
          i < c.lit ? (
            <g key={i}>
              <circle cx={x} cy={y} r={3.2} fill="rgba(244,214,150,0.16)" />
              <circle cx={x} cy={y} r={1.5} fill="#f6dc9c" />
            </g>
          ) : (
            <circle key={i} cx={x} cy={y} r={1.05} fill="rgba(205,214,255,0.32)" />
          ),
        )}
      </svg>
      <p className="mt-1 px-1 text-[0.82rem] leading-snug text-haze-300">
        {full ? t('cs.full') : streak > 0 ? t('cs.next', { n: c.total - c.lit }) : t('cs.start')}
        {c.completed > 0 && <span className="text-[color:var(--rz-gold)]"> · {t('cs.completed', { n: c.completed })}</span>}
      </p>
    </section>
  )
}

/** What the check-ins say: free = top moods + brightest weekday; Pro = the Moon link. */
function MoodPatternsPanel({ onUpgrade, onCheckIn }: { onUpgrade: () => void; onCheckIn: () => void }) {
  const t = useT()
  const tag = useLocaleTag()
  const moodLog = useAppStore((s) => s.moodLog)
  const { isPro } = useEntitlements()
  const p = useMemo(() => moodPatterns(moodLog), [moodLog])
  const weekday = (i: number) =>
    new Date(2026, 1, 1 + i).toLocaleDateString(tag, { weekday: 'long' }) // 1 Feb 2026 is a Sunday
  return (
    <section className="glass-panel animate-rise-in p-4">
      <div className="flex items-baseline justify-between gap-3 px-1">
        <h3 className="font-serif text-[1.25rem] text-gilded">{t('mp.title')}</h3>
        {!p.unlocked && (
          <span className="data text-[0.8rem] text-haze-300">
            {p.total}/{PATTERNS_UNLOCK}
          </span>
        )}
      </div>
      {!p.unlocked ? (
        <>
          <p className="mt-1 px-1 text-[0.85rem] leading-snug text-haze-300">
            {t('mp.locked', { n: PATTERNS_UNLOCK - p.total })}
          </p>
          <div className="mx-1 mt-3 h-1.5 overflow-hidden rounded-full bg-white/[0.08]">
            <div
              className="h-full rounded-full"
              style={{ width: `${(p.total / PATTERNS_UNLOCK) * 100}%`, background: 'linear-gradient(90deg, var(--rz-gold), var(--rz-gold-hi))' }}
            />
          </div>
          <button type="button" onClick={onCheckIn} className="mt-3 px-1 text-[0.86rem] font-semibold text-[color:var(--rz-gold)]">
            {t('mp.checkIn')} →
          </button>
        </>
      ) : (
        <>
          <ul className="mt-3 flex flex-col gap-2 px-1">
            {p.top.map((m) => (
              <li key={m.mood} className="flex items-center gap-3">
                <span className="w-28 shrink-0 truncate text-[0.88rem] text-[color:var(--rz-ivory)]">{moodLabel(m.mood, t)}</span>
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-white/[0.07]">
                  <span
                    className="block h-full rounded-full"
                    style={{
                      width: `${Math.max(6, m.share * 100)}%`,
                      background: isBright(m.mood)
                        ? 'linear-gradient(90deg, var(--rz-gold), var(--rz-gold-hi))'
                        : 'linear-gradient(90deg, #7d86c9, var(--rz-lilac))',
                    }}
                  />
                </span>
                <span className="data w-10 shrink-0 text-end text-[0.78rem] text-haze-300">{Math.round(m.share * 100)}%</span>
              </li>
            ))}
          </ul>
          {p.brightestDay != null && (
            <p className="mt-3 px-1 text-[0.86rem] leading-snug text-haze-200">
              {t('mp.brightDay', { day: weekday(p.brightestDay) })}
            </p>
          )}
          <div className="mt-3 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-3">
            <p className="flex items-center gap-1.5 text-[0.8rem] font-semibold text-[color:var(--rz-lilac)]">
              ☽ {t('mp.moonTitle')}
              {!isPro && <LockIcon className="h-3.5 w-3.5" />}
            </p>
            {isPro ? (
              <>
                <div className="mt-2.5 grid grid-cols-4 gap-2">
                  {QUARTERS.map((q) => (
                    <div key={q} className="flex flex-col items-center gap-1">
                      <span className="flex h-14 w-full items-end overflow-hidden rounded-lg bg-white/[0.05]">
                        <span
                          className="block w-full rounded-lg"
                          style={{
                            height: `${Math.max(8, (p.byQuarter[q] ?? 0) * 100)}%`,
                            background: 'linear-gradient(0deg, var(--rz-gold), var(--rz-gold-hi))',
                            opacity: p.byQuarter[q] == null ? 0.2 : 1,
                          }}
                        />
                      </span>
                      <span className="text-center text-[0.7rem] leading-tight text-haze-300">{t(`mp.q.${q}` as MessageKey)}</span>
                    </div>
                  ))}
                </div>
                {p.bestQuarter && p.hardestQuarter && (
                  <p className="mt-2.5 text-[0.84rem] leading-snug text-haze-200">
                    {t('mp.moonLine', {
                      best: t(`mp.q.${p.bestQuarter}` as MessageKey),
                      hard: t(`mp.q.${p.hardestQuarter}` as MessageKey),
                    })}
                  </p>
                )}
              </>
            ) : (
              <button type="button" onClick={onUpgrade} className="mt-1.5 text-start text-[0.84rem] leading-snug text-haze-300">
                {t('mp.moonLocked')} <span className="font-semibold text-[color:var(--rz-gold)]">{t('mp.seePro')} →</span>
              </button>
            )}
          </div>
        </>
      )}
    </section>
  )
}

export function YouView({ onOpen, onUpgrade, onAuth, onCards, onPractice }: YouViewProps) {
  const t: TFn = useT()
  const tag = useLocaleTag()
  const { status, user } = useAuth()
  const chakra = useAppStore((s) => s.chakra)
  const transit = useAppStore((s) => s.transit)
  const sessionLog = useAppStore((s) => s.sessionLog)
  const moodLog = useAppStore((s) => s.moodLog)
  const covered = useAppStore((s) => s.streakGuard.covered)
  const profile = useAppStore((s) => s.profile)
  const natal = useAppStore((s) => s.natal)
  const angles = useAppStore((s) => s.angles)
  const editProfile = useAppStore((s) => s.editProfile)
  const updateNotif = useAppStore((s) => s.updateNotificationPrefs)
  const { isPro } = useEntitlements()
  const { level, light } = usePath()
  // which of the three sections is open — kept for the session, so coming back
  // from the journal or a collection lands where you were
  const [seg, setSegState] = useState<YouSection>(() => {
    const saved = sessionStorage.getItem(SEG_KEY)
    return saved === 'collection' || saved === 'profile' ? saved : 'path'
  })
  const setSeg = (k: YouSection) => {
    sessionStorage.setItem(SEG_KEY, k)
    setSegState(k)
  }

  const focus = chakra?.key ?? transit?.resonantChakra ?? 'heart'
  const aura = computeAura(focus, sessionLog, moodLog, covered)
  const streak = practiceStreak(sessionLog, covered)
  const totalMinutes = sessionLog
    .filter((s) => s.completed)
    .reduce((n, s) => n + s.minutes, 0)
  const totalSessions = sessionLog.filter((s) => s.completed).length
  const hasMoodToday = moodLog.some((m) => m.day === localDayKey())
  const sun = natal.find((p) => p.body === 'Sun')
  const moon = natal.find((p) => p.body === 'Moon')
  // the worn aura glow (if any) colours the hero, its Light bar and ring
  const wornGlow = useAppStore((s) => s.auraGlow)
  const color = glowColor(wornGlow, level.index) ?? chakraColor(level.chakra)

  const turnOnNotifications = async () => {
    const granted = await enableNotifications(t)
    if (!granted) return
    updateNotif({ enabled: true })
    void syncNotifications({ ...useAppStore.getState().notifications, enabled: true }, t)
  }
  const questActions: Partial<Record<string, () => void>> = {
    'birth-time': editProfile,
    'first-practice': onPractice,
    notifications: () => void turnOnNotifications(),
    'first-card': onCards,
    'first-note': () => onOpen('mood'),
    'all-practices': onPractice,
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
      {/* ---- title (settings live behind the header's gear) ---- */}
      <h1 className="px-1 font-serif text-[1.9rem] leading-tight text-gilded">{t('path.yourPath')}</h1>

      {/* three sections instead of one long page: Path · Collection · Profile */}
      <div role="tablist" className="grid grid-cols-3 gap-1 rounded-full bg-[rgba(10,15,36,0.88)] p-1 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.09)]">
        {([
          ['path', t('you.segPath')],
          ['collection', t('you.segCollection')],
          ['profile', t('you.segProfile')],
        ] as const).map(([k, label]) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={seg === k}
            onClick={() => setSeg(k)}
            className={`rounded-full py-2.5 text-[0.92rem] font-semibold transition ${
              seg === k
                ? 'bg-[rgba(232,194,116,0.16)] text-[color:var(--rz-gold-hi)] shadow-[inset_0_0_0_1px_rgba(232,194,116,0.45)]'
                : 'text-haze-300'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {seg === 'path' && (<>
      {/* ---- the path: aura avatar, level, title, Light ---- */}
      <section
        className="glass-panel glass-gold animate-bloom-in relative flex flex-col items-center overflow-hidden px-5 pb-5 pt-6 text-center"
        style={{
          backgroundImage: `radial-gradient(70% 55% at 50% 0%, color-mix(in srgb, ${color} 22%, transparent), transparent 70%)`,
        }}
      >
        <PathRing size={150} progress={level.progress} chakra={level.chakra} stroke={6} />
        <p className="mt-4 text-[0.85rem] text-haze-300">
          {t('path.levelOf', { n: level.index + 1, chakra: chakraName(level.chakra, t) })}
        </p>
        <h2 className="mt-0.5 font-serif text-[2.2rem] leading-none text-gilded">{levelTitle(level, t)}</h2>
        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-white/[0.08]">
          <div
            className="h-full rounded-full"
            style={{
              width: `${Math.max(3, level.progress * 100)}%`,
              background: `linear-gradient(90deg, color-mix(in srgb, ${color} 55%, var(--rz-gold)), ${color})`,
              boxShadow: `0 0 12px ${color}`,
            }}
          />
        </div>
        <div className="mt-2 flex w-full items-center justify-between text-[0.8rem]">
          <span className="font-semibold text-[color:var(--rz-gold)]">
            ✦ {t('path.lightN', { n: light.toLocaleString(tag) })}
          </span>
          <span className="text-haze-400">
            {t('path.toNext', {
              n: Math.max(0, level.next - light).toLocaleString(tag),
              next: nextName(level, t),
            })}
          </span>
        </div>
      </section>

      <GlowPicker levelIndex={level.index} />

      {/* ---- streak · practices · minutes ---- */}
      <section className="animate-rise-in grid grid-cols-3 gap-2.5">
        <Stat
          label={t('you.dayStreak')}
          value={streak}
          icon={<FlameIcon className="h-3.5 w-3.5 text-[#ffb35c]" />}
          onClick={() => onOpen('journal')}
        />
        <Stat label={t('you.practices')} value={totalSessions} onClick={() => onOpen('journal')} />
        <Stat label={t('you.minutes')} value={totalMinutes} onClick={() => onOpen('journal')} />
      </section>
      <MoonShieldRow className="-mt-2" />

      <ConstellationPanel streak={streak} />

      <BeginnersPath actions={questActions} />

      <WeekPanel
        actions={{
          checkin5: () => onOpen('mood'),
          note2: () => onOpen('mood'),
          cards5: onCards,
          rune3: () => onOpen('runes'),
          practice3: onPractice,
          minutes30: onPractice,
          ritual3: onPractice,
        }}
      />

      </>)}
      {seg === 'collection' && <CollectionTiles onOpen={onOpen} />}
      {seg === 'profile' && (<>

      <MoodPatternsPanel onUpgrade={onUpgrade} onCheckIn={() => onOpen('mood')} />

      {/* ---- your chart ---- */}
      <Group title={t('you.yourChart')}>
        <div className="glass-panel flex items-center gap-4 p-4">
          <GlyphBadge glyph={sun ? zodiacGlyph(sun.sign) : '✦'} size={56} />
          <div className="min-w-0 flex-1">
            <p className="font-serif text-[1.25rem] leading-tight text-gilded">
              {sun ? signLabel(sun.sign, t) : t('sky.addChart')}
              {moon && (
                <span className="text-haze-300">
                  {' · '}
                  <span aria-hidden className="font-serif">{zodiacGlyph(moon.sign)}</span>{' '}
                  {signLabel(moon.sign, t)}
                </span>
              )}
            </p>
            {profile && (
              <p className="data mt-1 truncate text-[0.75rem] text-haze-400">
                {profile.date} · {profile.timeKnown ? profile.time : t('scr.natal.timeUnknown')}
                {profile.placeLabel ? ` · ${profile.placeLabel}` : ''}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={editProfile}
            className="shrink-0 self-start rounded-full px-3 py-1.5 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-[color:var(--rz-gold)] shadow-[inset_0_0_0_1px_rgba(232,194,116,0.4)] transition hover:bg-[rgba(232,194,116,0.1)]"
          >
            {profile ? t('scr.natal.edit') : t('scr.natal.addDetails')}
          </button>
        </div>
        {sun && moon && (
          <button
            type="button"
            onClick={() => {
              const rising = profile?.timeKnown && angles ? SIGNS[Math.floor((((angles.ascendant % 360) + 360) % 360) / 30)] : null
              void shareSignature({
                eyebrow: t('sig.eyebrow'),
                rows: [
                  { glyph: zodiacGlyph(sun.sign), label: t('sig.sun'), value: signLabel(sun.sign, t) },
                  { glyph: zodiacGlyph(moon.sign), label: t('sig.moon'), value: signLabel(moon.sign, t) },
                  ...(rising ? [{ glyph: zodiacGlyph(rising), label: t('sig.rising'), value: signLabel(rising, t) }] : []),
                ],
                line: t('sig.line'),
                caption: t('share.signatureCaption'),
              })
            }}
            className="btn-ghost w-full rounded-full px-6 py-3 text-[0.9rem]"
          >
            ↗ {t('share.signature')}
          </button>
        )}
      </Group>

      <Group title={t('you.progress')}>
        <ListRow
          leading={<RowIcon><JournalIcon className="h-5 w-5" /></RowIcon>}
          title={t('you.journal')}
          sub={t('you.journalSub')}
          onClick={() => onOpen('journal')}
        />
        <ListRow
          leading={<RowIcon><PulseIcon className="h-5 w-5" /></RowIcon>}
          title={t('you.mood')}
          sub={
            hasMoodToday && aura.mood
              ? t('mood.todayIs', { mood: moodLabel(aura.mood, t) })
              : t('mood.checkInToday')
          }
          onClick={() => onOpen('mood')}
        />
      </Group>

      <Group title={t('you.account')}>
        <ListRow
          active={!isPro}
          leading={<RowIcon>{isPro ? <SparkIcon className="h-5 w-5" /> : <LockIcon className="h-5 w-5" />}</RowIcon>}
          title={isPro ? t('you.proActive') : t('you.pro')}
          sub={isPro ? t('you.proActiveSub') : t('you.proSub')}
          onClick={isPro ? () => onOpen('settings') : onUpgrade}
        />
        {status === 'signed-in' ? (
          <ListRow
            leading={<RowIcon><SparkIcon className="h-5 w-5" /></RowIcon>}
            title={t('you.backupOn')}
            sub={t('you.backupOnSub', {
              email: user?.email ?? t('set.signedIn'),
            })}
            onClick={() => onOpen('settings')}
          />
        ) : (
          <ListRow
            leading={<RowIcon><SparkIcon className="h-5 w-5" /></RowIcon>}
            title={t('you.backupSync')}
            sub={t('you.backupSyncSub')}
            onClick={onAuth}
          />
        )}
      </Group>
      </>)}
    </div>
  )
}
