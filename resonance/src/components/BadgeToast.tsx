import { useEffect, useState } from 'react'
import { BADGES } from '../lib/badges'
import { haptic } from '../lib/haptics'
import { useT } from '../lib/i18n'
import type { MessageKey } from '../lib/locales/en'
import { useAppStore } from '../store/useAppStore'
import { Medallion } from './Collections'

// What was already earned at launch — only badges earned after it pop up
// (people updating from before badges existed get one "N new badges" toast).
let lastBadges: Record<string, string> = useAppStore.getState().progress.badges ?? {}

/**
 * "New badge" — a medallion card that slides in under the Light toast when a
 * badge is earned; tapping it opens the badge cabinet.
 */
export function BadgeToast({ onOpen }: { onOpen: () => void }) {
  const t = useT()
  const [fresh, setFresh] = useState<string[]>([])

  useEffect(() => {
    const check = (now: Record<string, string>) => {
      const ids = BADGES.filter((b) => now[b.id] && !lastBadges[b.id]).map((b) => b.id)
      lastBadges = now
      if (ids.length) {
        setFresh(ids)
        haptic()
      }
    }
    // catch up first: badges awarded while the app was still on the splash
    // screen (before this mounted) would otherwise never be announced
    check(useAppStore.getState().progress.badges ?? {})
    return useAppStore.subscribe((s, prev) => {
      if (s.progress.badges !== prev.progress.badges) check(s.progress.badges ?? {})
    })
  }, [])

  useEffect(() => {
    if (!fresh.length) return
    const id = window.setTimeout(() => setFresh([]), 4200)
    return () => window.clearTimeout(id)
  }, [fresh])

  if (!fresh.length) return null
  const badge = BADGES.find((b) => b.id === fresh[0])!
  return (
    <div className="fixed inset-x-0 z-[70] flex justify-center px-4" style={{ top: 'calc(max(0.85rem, env(safe-area-inset-top)) + 4.8rem)' }}>
      <button
        type="button"
        onClick={() => {
          setFresh([])
          onOpen()
        }}
        className="animate-toast-float flex w-full max-w-sm items-center gap-3 rounded-2xl border px-3.5 py-3 text-start shadow-[0_14px_36px_-12px_rgba(0,0,0,0.85)]"
        style={{ borderColor: 'rgba(232,194,116,0.55)', background: 'linear-gradient(180deg, #1c1830, #0a0914)' }}
      >
        <Medallion badge={badge} earned size={48} />
        <span className="min-w-0 flex-1">
          <span className="block text-[0.75rem] font-semibold text-[color:var(--rz-lilac)]">
            {fresh.length > 1 ? t('badge.newN', { n: fresh.length }) : t('badge.new')}
          </span>
          <span className="block truncate font-serif text-[1.05rem] text-gilded">
            {t(`badge.${badge.id}.n` as MessageKey)}
          </span>
        </span>
        <span className="text-[0.8rem] font-semibold text-[color:var(--rz-gold)]">{t('badge.see')} →</span>
      </button>
    </div>
  )
}
