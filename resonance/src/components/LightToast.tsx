import { useEffect, useState } from 'react'
import { useAppStore } from '../store/useAppStore'
import { useT } from '../lib/i18n'
import { haptic } from '../lib/haptics'
import { totalLight } from '../lib/progress'
import type { MessageKey } from '../lib/locales/en'
import type { Progress } from '../types/resonance'
import { SparkIcon } from './icons'

// Kept outside the component so a remount (e.g. returning from a practice,
// which renders outside the main layout) still sees what was earned meanwhile.
// Starting from the saved state at launch means Light earned before the main
// screen first shows (the morning mood check-in) still gets its pop-up.
const launch = useAppStore.getState().progress
let lastLight: number | null = totalLight(launch)
let lastQuests: Record<string, string> | null = launch.quests
let lastGifts: Record<string, number> | null = launch.gifts

interface Toast {
  id: number
  n: number
  quest: string | null
}

/**
 * "+10 ✦ Light" — a small pill that floats in over the header whenever Light is
 * earned (with the quest's name when one completes), so progress is felt the
 * moment it happens. The cosmic gift shows its own amount, so it's skipped.
 */
export function LightToast() {
  const t = useT()
  const [toast, setToast] = useState<Toast | null>(null)

  // watch the store directly — Light can change from anywhere in the app
  useEffect(() => {
    const seen = (p: Progress) => {
      lastLight = totalLight(p)
      lastQuests = p.quests
      lastGifts = p.gifts
    }
    const check = (p: Progress) => {
      if (lastLight == null || lastQuests == null || lastGifts == null) return seen(p)
      const light = totalLight(p)
      const gained = light - lastLight
      const quest = Object.keys(p.quests).find((k) => !lastQuests?.[k]) ?? null
      const fromGift = Object.keys(p.gifts).some((k) => !lastGifts?.[k])
      seen(p)
      if (gained > 0 && !fromGift) {
        setToast({ id: Date.now(), n: gained, quest })
        haptic()
      }
    }
    check(useAppStore.getState().progress)
    return useAppStore.subscribe((s, prev) => {
      if (s.progress !== prev.progress) check(s.progress)
    })
  }, [])

  useEffect(() => {
    if (!toast) return
    const id = window.setTimeout(() => setToast(null), 2500)
    return () => window.clearTimeout(id)
  }, [toast])

  if (!toast) return null
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 z-[70] flex justify-center px-4"
      style={{ top: 'max(0.85rem, env(safe-area-inset-top))' }}
    >
      <div
        key={toast.id}
        className="animate-toast-float flex min-w-[17.5rem] items-center justify-center gap-2 rounded-full border px-4 py-2 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.8)]"
        style={{
          borderColor: 'rgba(232,194,116,0.5)',
          background: 'linear-gradient(180deg, #1e180a, #0a0914)',
        }}
      >
        <SparkIcon className="h-4 w-4 text-[color:var(--rz-gold)] drop-shadow-[0_0_6px_var(--rz-gold-glow)]" />
        <span className="text-[0.9rem] font-semibold text-gilded">
          +{toast.n} {t('path.light')}
        </span>
        {toast.quest && (
          <span className="border-s border-white/15 ps-2 text-[0.8rem] text-haze-200">
            {t('quest.done')} · {t(`quest.${toast.quest}` as MessageKey)}
          </span>
        )}
      </div>
    </div>
  )
}
