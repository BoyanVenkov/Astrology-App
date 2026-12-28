import { useEffect } from 'react'
import { useAppStore } from '../store/useAppStore'
import { useLocaleTag, useT } from '../lib/i18n'
import { haptic } from '../lib/haptics'
import { LEVEL_UNLOCK, LEVELS, LUMINARY_STEP, type Level } from '../lib/progress'
import { chakraColor } from '../lib/resonanceData'
import { chakraName, levelTitle, nextName } from '../lib/usePath'
import type { MessageKey } from '../lib/locales/en'
import { popOverlay, pushOverlay } from '../lib/overlayLock'
import { PathRing } from './PathRing'

/**
 * The level-up moment: the screen fills with the new chakra's colour, the
 * aura avatar takes it on, and the new title and unlock are named. Shown once
 * per level (and once, for their current level, to people who used the app
 * before levels existed).
 */
export function LevelUp({ level, onUpgrade }: { level: Level; onUpgrade?: () => void }) {
  const t = useT()
  const tag = useLocaleTag()
  const seeLevel = useAppStore((s) => s.seeLevel)
  const setAuraGlow = useAppStore((s) => s.setAuraGlow)
  const color = chakraColor(level.chakra)
  const unlock = LEVEL_UNLOCK[level.index]
  const close = () => seeLevel(level.index)

  useEffect(() => {
    pushOverlay()
    haptic('success')
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && seeLevel(level.index)
    window.addEventListener('keydown', onKey)
    return () => {
      popOverlay()
      window.removeEventListener('keydown', onKey)
    }
  }, [level.index, seeLevel])

  const nextAt =
    level.index + 1 < LEVELS.length ? LEVELS[level.index + 1].min : level.min + LUMINARY_STEP

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="level-up-title"
      className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto px-6 py-10"
      style={{
        background: `radial-gradient(70% 50% at 50% 36%, color-mix(in srgb, ${color} 34%, transparent), transparent 72%), linear-gradient(180deg, #0a0c22, #03040c)`,
      }}
    >
      <div className="flex w-full max-w-sm flex-col items-center text-center">
        <p
          className="animate-rise-in text-[0.72rem] font-bold uppercase tracking-[0.26em]"
          style={{ color }}
        >
          {t('lvl.eyebrow')}
        </p>

        <div className="animate-bloom-in relative mt-6">
          <span
            aria-hidden
            className="animate-gift-burst absolute inset-0 rounded-full"
            style={{ boxShadow: `0 0 0 3px ${color}, 0 0 70px 14px ${color}` }}
          />
          <PathRing size={176} progress={1} chakra={level.chakra} stroke={6} glow={unlock ?? null} />
        </div>

        <p className="animate-rise-in mt-6 text-[0.9rem] text-haze-200" style={{ animationDelay: '0.15s' }}>
          {t('path.levelN', { n: level.index + 1 })}
        </p>
        <h2
          id="level-up-title"
          className="animate-rise-in mt-1 font-serif text-[2.6rem] leading-none text-gilded"
          style={{ animationDelay: '0.2s' }}
        >
          {level.luminary ? levelTitle(level, t) : chakraName(level.chakra, t)}
        </h2>
        {!level.luminary && (
          <p
            className="animate-rise-in mt-3 font-serif text-[1.2rem] text-[color:var(--rz-ivory)]"
            style={{ animationDelay: '0.3s' }}
          >
            {t('lvl.newTitle', { title: levelTitle(level, t) })}
          </p>
        )}

        {unlock && (
          <p
            className="animate-rise-in mt-5 rounded-2xl border px-4 py-2.5 text-[0.9rem] text-[color:var(--rz-ivory)]"
            style={{
              animationDelay: '0.4s',
              borderColor: `color-mix(in srgb, ${color} 55%, transparent)`,
              background: `color-mix(in srgb, ${color} 12%, transparent)`,
            }}
          >
            ✦ {t('lvl.unlocked', { item: t(`unlock.${unlock}` as MessageKey) })}
          </p>
        )}

        <p className="animate-rise-in mt-5 text-[0.85rem] text-haze-400" style={{ animationDelay: '0.5s' }}>
          {t('lvl.next', { chakra: nextName(level, t), n: nextAt.toLocaleString(tag) })}
        </p>

        {unlock ? (
          <>
            <button
              type="button"
              onClick={() => {
                setAuraGlow(unlock)
                close()
              }}
              className="btn-gold animate-rise-in mt-8 inline-flex min-h-12 w-full items-center justify-center text-[0.98rem]"
              style={{ animationDelay: '0.6s' }}
            >
              {t('lvl.wear')}
            </button>
            <button
              type="button"
              onClick={close}
              className="animate-rise-in mt-3 min-h-11 px-4 text-[0.9rem] font-medium text-haze-300"
              style={{ animationDelay: '0.65s' }}
            >
              {t('lvl.cta')}
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={close}
            className="btn-gold animate-rise-in mt-8 inline-flex min-h-12 w-full items-center justify-center text-[0.98rem]"
            style={{ animationDelay: '0.6s' }}
          >
            {t('lvl.cta')}
          </button>
        )}

        {/* the honest upsell moment: right after the celebration, never before it */}
        {onUpgrade && (
          <button
            type="button"
            onClick={() => {
              close()
              onUpgrade()
            }}
            className="animate-rise-in mt-4 text-[0.84rem] leading-snug text-haze-400"
            style={{ animationDelay: '0.75s' }}
          >
            {t('lvl.pro')} <span className="font-semibold text-[color:var(--rz-gold)]">{t('lvl.proCta')} →</span>
          </button>
        )}
      </div>
    </div>
  )
}
