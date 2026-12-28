import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useAppStore } from '../store/useAppStore'
import { useT } from '../lib/i18n'
import { haptic } from '../lib/haptics'
import { RARE_GIFT } from '../lib/progress'
import { localDayKey } from '../lib/timezone'
import { popOverlay, pushOverlay } from '../lib/overlayLock'
import { GiftIcon, SparkIcon } from './icons'

/**
 * The cosmic gift — the reward for finishing today's ritual. A closed orb
 * that wobbles until tapped, then bursts open into the Light it holds.
 * Opening is what claims it, so the amount is fixed the moment it's seen.
 */
export function GiftReveal({ onClose }: { onClose: () => void }) {
  const t = useT()
  const claimGift = useAppStore((s) => s.claimGift)
  const already = useAppStore((s) => s.progress.gifts)
  const [amount, setAmount] = useState<number | null>(null)

  useEffect(() => {
    pushOverlay()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => {
      popOverlay()
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  const open = () => {
    if (amount != null) return
    // claiming twice gives nothing new — show what today's gift already gave
    setAmount(claimGift() || already[localDayKey()] || 0)
    haptic('success')
  }

  const rare = (amount ?? 0) >= RARE_GIFT

  // portalled to <body>: the Today screen's entrance animation leaves a
  // transform on its container, which would trap a fixed overlay inside it
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('gift.eyebrow')}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-midnight-void/90 px-6"
      style={{
        background:
          'radial-gradient(60% 45% at 50% 42%, rgba(232,194,116,0.2), transparent 70%), linear-gradient(180deg, #0a0c22, #03040c)',
      }}
    >
      <div className="flex w-full max-w-sm flex-col items-center text-center">
        <p className="text-[0.72rem] font-bold uppercase tracking-[0.24em] text-[color:var(--rz-gold)]">
          {t('gift.eyebrow')}
        </p>

        <button
          type="button"
          onClick={open}
          aria-label={t('gift.tap')}
          className="relative mt-8 grid h-48 w-48 place-items-center"
        >
          {amount != null && (
            <>
              <span
                aria-hidden
                className="animate-gift-burst absolute inset-0 rounded-full"
                style={{ boxShadow: '0 0 0 3px var(--rz-gold), 0 0 60px 10px var(--rz-gold-glow)' }}
              />
              <span
                aria-hidden
                className="animate-gift-burst absolute inset-6 rounded-full"
                style={{ boxShadow: '0 0 0 2px rgba(255,240,200,0.8)', animationDelay: '0.15s' }}
              />
            </>
          )}
          <span
            aria-hidden
            className={`absolute inset-4 rounded-full ${amount == null ? 'animate-gift-wobble' : 'animate-bloom-in'}`}
            style={{
              background:
                amount == null
                  ? 'radial-gradient(circle at 50% 28%, #fff6dc, var(--rz-gold-hi) 22%, var(--rz-gold) 55%, var(--rz-gold-lo) 100%)'
                  : 'radial-gradient(circle at 50% 35%, rgba(255,246,220,0.95), rgba(232,194,116,0.35) 45%, transparent 72%)',
              boxShadow: amount == null ? '0 0 60px -4px var(--rz-gold-glow), inset 0 2px 0 rgba(255,255,255,0.6)' : 'none',
            }}
          />
          {amount == null ? (
            <GiftIcon className="relative h-16 w-16 text-[#1a1206]" />
          ) : (
            <span className="animate-bloom-in relative flex flex-col items-center">
              <SparkIcon className="h-8 w-8 text-[#fff3d0] drop-shadow-[0_0_12px_rgba(255,230,170,0.9)]" />
              <span className="mt-1 font-serif text-[2.6rem] leading-none text-gilded drop-shadow-[0_2px_10px_rgba(0,0,0,0.6)]">
                +{amount}
              </span>
            </span>
          )}
        </button>

        {amount == null ? (
          <p className="mt-8 text-[0.95rem] text-haze-200">{t('gift.tap')}</p>
        ) : (
          <div className="animate-rise-in mt-7 flex w-full flex-col items-center">
            <h2 className="font-serif text-[1.8rem] leading-tight text-gilded">
              {t('gift.light', { n: amount })}
            </h2>
            {rare && (
              <p className="mt-2 rounded-full border border-[rgba(232,194,116,0.45)] px-3 py-1 text-[0.78rem] font-semibold text-[color:var(--rz-gold)]">
                ✦ {t('gift.rare')}
              </p>
            )}
            <p className="mx-auto mt-3 max-w-[28ch] text-[0.95rem] leading-relaxed text-haze-200">
              {t('gift.body')}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="btn-gold mt-7 inline-flex min-h-12 w-full items-center justify-center text-[0.98rem]"
            >
              {t('gift.cta')}
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}
