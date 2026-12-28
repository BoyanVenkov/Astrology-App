import { useMemo } from 'react'
import type { ReactNode } from 'react'
import { useAppStore } from '../store/useAppStore'
import { transitTitle, useT } from '../lib/i18n'
import { computeDailyReading } from '../lib/astrology'
import { aspectNoteLabel } from '../lib/horoscope'
import { lookupReading, useReadingLibrary } from '../lib/readings'
import { LIGHT } from '../lib/progress'
import { usePath } from '../lib/usePath'
import { CheckIcon, ChevronIcon, GiftIcon, SparkIcon } from './icons'

interface DailyRitualProps {
  onCheckIn: () => void
  onCard: () => void
  onPractice: () => void
  onGift: () => void
}

/** Tomorrow's headline from the user's real sky, for the "come back" line. */
function useTomorrow(enabled: boolean): { label: string; title: string | null } | null {
  const t = useT()
  const profile = useAppStore((s) => s.profile)
  const location = useAppStore((s) => s.currentLocation)
  const hasNatal = useAppStore((s) => s.hasNatal)
  const library = useReadingLibrary()
  return useMemo(() => {
    if (!enabled) return null
    const at = new Date()
    at.setDate(at.getDate() + 1)
    at.setHours(9, 0, 0, 0)
    const reading = computeDailyReading(profile, at, location)
    const top = reading.aspects[0]
    if (hasNatal && top)
      return { label: aspectNoteLabel(top, true, t), title: lookupReading(library, top)?.title ?? null }
    return { label: transitTitle(reading.transit, t), title: null }
  }, [enabled, profile, location, hasNatal, library, t])
}

function Step({ done, label, onClick }: { done: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={done ? undefined : onClick}
      disabled={done}
      className="card-press flex w-full items-center gap-3 rounded-2xl border px-3.5 py-3 text-start transition disabled:active:scale-100"
      style={{
        borderColor: done ? 'rgba(232,194,116,0.35)' : 'rgba(255,255,255,0.08)',
        background: done ? 'rgba(232,194,116,0.07)' : 'rgba(255,255,255,0.025)',
      }}
    >
      <span
        aria-hidden
        className="grid h-7 w-7 shrink-0 place-items-center rounded-full"
        style={
          done
            ? {
                background: 'linear-gradient(180deg, var(--rz-gold-hi), var(--rz-gold))',
                boxShadow: '0 0 14px -2px var(--rz-gold-glow)',
              }
            : { boxShadow: 'inset 0 0 0 1.5px rgba(255,255,255,0.22)' }
        }
      >
        {done && <CheckIcon className="h-4 w-4 text-[#1a1206]" />}
      </span>
      <span className={`flex-1 text-[0.95rem] ${done ? 'text-haze-300 line-through decoration-white/20' : 'text-[color:var(--rz-ivory)]'}`}>
        {label}
      </span>
      {!done && (
        <ChevronIcon className="h-4 w-4 -scale-x-100 text-[color:var(--rz-lilac)] opacity-70 rtl:scale-x-100" />
      )}
    </button>
  )
}

/** The progress ring in the card's corner: 0/3 → 3/3. */
function StepRing({ done, children }: { done: number; children: ReactNode }) {
  const r = 22
  const c = 2 * Math.PI * r
  return (
    <span className="relative grid h-14 w-14 shrink-0 place-items-center">
      <svg aria-hidden viewBox="0 0 52 52" className="absolute inset-0 h-full w-full -rotate-90">
        <circle cx="26" cy="26" r={r} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="4" />
        <circle
          cx="26"
          cy="26"
          r={r}
          fill="none"
          stroke="var(--rz-gold)"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - done / 3)}
          style={{ transition: 'stroke-dashoffset 700ms cubic-bezier(0.22, 1, 0.36, 1)' }}
        />
      </svg>
      {children}
    </span>
  )
}

/**
 * Today's ritual — the daily loop on one card: check in, draw your card, a
 * one-minute practice. All three open the cosmic gift; once it's opened the
 * card turns into tomorrow's teaser, so there's always a reason to come back.
 */
export function DailyRitual({ onCheckIn, onCard, onPractice, onGift }: DailyRitualProps) {
  const t = useT()
  const { steps, ritualDone, gift } = usePath()
  const done = Number(steps.mood) + Number(steps.card) + Number(steps.practice)
  const tomorrow = useTomorrow(gift > 0)

  if (gift > 0) {
    return (
      <section className="glass-panel glass-gold animate-rise-in relative overflow-hidden p-5">
        <div className="flex items-center gap-3.5">
          <span
            aria-hidden
            className="grid h-12 w-12 shrink-0 place-items-center rounded-full"
            style={{
              background: 'radial-gradient(circle at 50% 30%, var(--rz-gold-hi), var(--rz-gold) 50%, var(--rz-gold-lo))',
              boxShadow: '0 0 26px -4px var(--rz-gold-glow)',
            }}
          >
            <CheckIcon className="h-6 w-6 text-[#1a1206]" />
          </span>
          <div className="min-w-0">
            <h2 className="font-serif text-[1.3rem] leading-tight text-gilded">{t('ritual.done')}</h2>
            <p className="mt-0.5 text-[0.85rem] text-haze-300">
              {t('ritual.gotLight', { n: gift })} · {t('ritual.next')}
            </p>
          </div>
        </div>
        {tomorrow && (
          <div className="mt-4 border-t border-white/10 pt-3.5">
            <p className="text-[0.78rem] font-medium text-[color:var(--rz-lilac)]">
              {t('ritual.tomorrow')} · {tomorrow.label}
            </p>
            {tomorrow.title && (
              <p className="mt-1 font-serif text-[1.15rem] leading-snug text-[color:var(--rz-ivory)]">
                {tomorrow.title}
              </p>
            )}
          </div>
        )}
      </section>
    )
  }

  return (
    <section className="glass-panel glass-gold animate-rise-in relative overflow-hidden p-5">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="font-serif text-[1.45rem] leading-tight text-gilded">{t('ritual.title')}</h2>
          <p className="mt-1 text-[0.88rem] leading-snug text-haze-300">{t('ritual.sub')}</p>
        </div>
        <StepRing done={done}>
          <span className="data text-[0.85rem] font-semibold text-[color:var(--rz-ivory)]">{done}/3</span>
        </StepRing>
      </div>

      <div className="mt-4 flex flex-col gap-2">
        <Step done={steps.mood} label={t('ritual.step.mood')} onClick={onCheckIn} />
        <Step done={steps.card} label={t('ritual.step.card')} onClick={onCard} />
        <Step done={steps.practice} label={t('ritual.step.practice')} onClick={onPractice} />
      </div>

      {ritualDone ? (
        <button
          type="button"
          onClick={onGift}
          className="btn-gold mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 text-[0.98rem] shadow-[0_0_30px_-6px_var(--rz-gold-glow)]"
        >
          <GiftIcon className="h-5 w-5" />
          {t('ritual.open')}
        </button>
      ) : (
        <p className="mt-3 flex items-center justify-center gap-1.5 text-[0.8rem] text-haze-400">
          <GiftIcon className="h-4 w-4 text-[color:var(--rz-gold)]" />
          {t('gift.eyebrow')} · +{LIGHT.ritual}
          <SparkIcon className="h-3 w-3 text-[color:var(--rz-gold)]" />
        </p>
      )}
    </section>
  )
}
