import { useEffect } from 'react'
import { useAppStore } from '../store/useAppStore'
import { useT } from '../lib/i18n'
import type { MessageKey } from '../lib/locales/en'
import { popOverlay, pushOverlay } from '../lib/overlayLock'
import { SparkIcon } from './icons'

/** What Pro opens, named with the same labels the screens themselves use. */
const UNLOCKED: MessageKey[] = [
  'sky.tileHoroscope',
  'sky.tileOracle',
  'sky.tileCompat',
  'tr.drawSpread',
  'tr.askOracle',
  'lib.reasonYoga',
  'tp.fullLibrary',
]

/**
 * The one-time "Welcome to Resonance Pro" moment: shown the first time Pro is active — straight
 * after a purchase, or on a subscriber's first launch of the version that introduced it — then
 * never again. A thank-you and a short list of what's now open; one button to begin.
 */
export function ProWelcome() {
  const t = useT()
  const seeProWelcome = useAppStore((s) => s.seeProWelcome)

  // hide the tab dock underneath while it's up; Escape closes it like the button
  useEffect(() => {
    pushOverlay()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && seeProWelcome()
    window.addEventListener('keydown', onKey)
    return () => {
      popOverlay()
      window.removeEventListener('keydown', onKey)
    }
  }, [seeProWelcome])

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pro-welcome-title"
      className="fixed inset-0 z-[60] flex flex-col justify-end bg-midnight-void/80 sm:justify-center sm:p-6"
    >
      <div
        className="animate-bloom-in relative mx-auto max-h-[100dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-t-[30px] border-t px-6 pb-6 pt-8 text-center sm:rounded-b-[30px] sm:border"
        style={{
          background:
            'radial-gradient(120% 60% at 50% 0%, rgba(232,194,116,0.2), transparent 60%), linear-gradient(180deg, #0d1028 0%, #05070f 100%)',
          borderColor: 'rgba(232,194,116,0.45)',
          paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))',
          boxShadow: '0 -20px 60px -20px rgba(232,194,116,0.25)',
        }}
      >
        {/* the crest — three gold rings around the spark */}
        <div className="relative mx-auto grid h-28 w-28 place-items-center">
          <span aria-hidden className="absolute inset-0 rounded-full border border-[rgba(232,194,116,0.18)]" />
          <span aria-hidden className="absolute inset-3 rounded-full border border-[rgba(232,194,116,0.32)]" />
          <span
            aria-hidden
            className="absolute inset-6 rounded-full"
            style={{
              background:
                'radial-gradient(circle at 50% 30%, var(--rz-gold-hi), var(--rz-gold) 45%, var(--rz-gold-lo) 100%)',
              boxShadow: '0 0 40px -2px var(--rz-gold-glow), inset 0 1px 0 rgba(255,255,255,0.5)',
            }}
          />
          <SparkIcon className="relative h-7 w-7 text-[#1a1206]" />
        </div>

        <p className="mt-5 text-[0.7rem] font-bold uppercase tracking-[0.24em] text-[color:var(--rz-gold)]">
          Resonance Pro
        </p>
        <h2 id="pro-welcome-title" className="mt-2 font-serif text-[1.9rem] leading-[1.1] text-gilded">
          {t('pro.welcomeTitle')}
        </h2>
        <p className="mx-auto mt-3 max-w-[30ch] text-[0.95rem] leading-relaxed text-haze-100">
          {t('pro.welcomeBody')}
        </p>

        <ul className="mx-auto mt-5 grid max-w-[22rem] gap-2 text-start">
          {UNLOCKED.map((k) => (
            <li
              key={k}
              className="flex items-center gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.03] px-4 py-2.5"
            >
              <span
                aria-hidden
                className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-[0.75rem] font-bold text-[#1a1206]"
                style={{ background: 'linear-gradient(180deg, var(--rz-gold-hi), var(--rz-gold))' }}
              >
                ✓
              </span>
              <span className="text-[0.92rem] text-[color:var(--rz-ivory)]">{t(k)}</span>
            </li>
          ))}
        </ul>

        <button
          type="button"
          onClick={seeProWelcome}
          className="btn-gold mt-6 inline-flex min-h-12 w-full items-center justify-center gap-2 text-[0.98rem]"
        >
          <SparkIcon className="h-4 w-4" />
          {t('pro.welcomeCta')}
        </button>
      </div>
    </div>
  )
}
