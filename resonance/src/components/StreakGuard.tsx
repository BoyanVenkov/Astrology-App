import { useAppStore } from '../store/useAppStore'
import { useT } from '../lib/i18n'
import { weekKey } from '../lib/streak'
import { useLocalDayKey } from '../lib/timezone'
import type { RitualPreset } from '../types/resonance'

/** A small crescent with a shield's rim — the Moon Shield mark. */
function ShieldMoon({ spent = false }: { spent?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="h-5 w-5">
      <path
        d="M12 2.5 19.5 5.5v6.2c0 4.6-3.2 8.3-7.5 9.8-4.3-1.5-7.5-5.2-7.5-9.8V5.5Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        opacity={spent ? 0.45 : 1}
      />
      <path
        d="M14.2 8.2a4.2 4.2 0 1 0 0 7.6 3.4 3.4 0 0 1 0-7.6Z"
        fill="currentColor"
        opacity={spent ? 0.35 : 0.95}
      />
    </svg>
  )
}

/**
 * Today-only streak moments: the Moon Shield quietly saved yesterday, a
 * relight just landed, or a relight is on offer (two practices today bring a
 * broken streak back). Renders nothing on an ordinary day.
 */
export function StreakMoment({ onRitual }: { onRitual: (p: RitualPreset) => void }) {
  const t = useT()
  const guard = useAppStore((s) => s.streakGuard)
  const today = useLocalDayKey()
  const doneToday = useAppStore(
    (s) => s.sessionLog.filter((x) => x.completed && x.day === today).length,
  )

  if (guard.notice?.day === today) {
    const saved = guard.notice.kind === 'shield'
    return (
      <div className="glass-panel animate-rise-in flex items-center gap-3 border-[rgba(185,169,255,0.35)] p-3.5">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[rgba(185,169,255,0.14)] text-[color:var(--rz-lilac)]">
          <ShieldMoon />
        </span>
        <p className="text-[0.9rem] leading-snug text-[color:var(--rz-ivory)]">
          {saved
            ? t('streak.shieldSaved', { n: guard.notice.streak })
            : t('streak.relit', { n: guard.notice.streak })}
        </p>
      </div>
    )
  }

  if (guard.relight?.day === today) {
    return (
      <section className="glass-panel glass-gold animate-rise-in p-4">
        <p className="font-serif text-[1.2rem] leading-tight text-gilded">{t('streak.relightTitle')}</p>
        <p className="mt-1.5 text-[0.9rem] leading-relaxed text-haze-100">
          {t('streak.relightBody', { n: guard.relight.prev })}
        </p>
        <div className="mt-3 flex items-center gap-3">
          <div className="flex gap-1.5" aria-label={`${Math.min(doneToday, 2)}/2`}>
            {[0, 1].map((i) => (
              <span
                key={i}
                className={`h-2.5 w-8 rounded-full ${
                  i < doneToday ? 'bg-[color:var(--rz-gold)]' : 'bg-white/12'
                }`}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => onRitual({ mode: 'breath', minutes: 2, skipIntro: true })}
            className="btn-gold ms-auto min-h-10 px-4 text-[0.85rem] font-semibold"
          >
            {t('streak.relightCta')}
          </button>
        </div>
      </section>
    )
  }

  return null
}

/** The Moon Shield's standing for this week — for the You tab. */
export function MoonShieldRow({ className = '' }: { className?: string }) {
  const t = useT()
  const shieldWeek = useAppStore((s) => s.streakGuard.shieldWeek)
  const today = useLocalDayKey()
  const ready = shieldWeek !== weekKey(today)
  return (
    <div className={`glass-panel flex items-center gap-3 p-3.5 ${className}`}>
      <span
        className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${
          ready ? 'bg-[rgba(185,169,255,0.14)] text-[color:var(--rz-lilac)]' : 'bg-white/5 text-haze-400'
        }`}
      >
        <ShieldMoon spent={!ready} />
      </span>
      <div className="min-w-0 text-start">
        <p className="text-[0.92rem] font-semibold text-[color:var(--rz-ivory)]">{t('streak.shield')}</p>
        <p className="text-[0.8rem] leading-snug text-haze-300">
          {ready ? t('streak.shieldReady') : t('streak.shieldUsed')}
        </p>
      </div>
    </div>
  )
}
