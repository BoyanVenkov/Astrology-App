import { useAppStore } from '../store/useAppStore'
import { useLocaleTag, useT } from '../lib/i18n'
import { practiceStreak } from '../lib/streak'
import { chakraColor } from '../lib/resonanceData'
import { chakraName, levelTitle, nextName, usePath } from '../lib/usePath'
import { PathRing } from './PathRing'
import { FlameIcon } from './icons'

/**
 * The top of Today: your aura as an avatar inside the level ring, your title,
 * Light to the next level, Light earned today and the streak flame.
 */
export function PathBar({ onOpen }: { onOpen: () => void }) {
  const t = useT()
  const tag = useLocaleTag()
  const { level, light, todayLight } = usePath()
  const sessionLog = useAppStore((s) => s.sessionLog)
  const covered = useAppStore((s) => s.streakGuard.covered)
  const streak = practiceStreak(sessionLog, covered)
  const color = chakraColor(level.chakra)

  return (
    <button
      type="button"
      onClick={onOpen}
      className="glass-panel card-press animate-rise-in flex items-center gap-3.5 px-3.5 py-3 text-start"
    >
      <PathRing size={58} progress={level.progress} chakra={level.chakra} />
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-baseline gap-x-2">
          <span className="font-serif text-[1.18rem] leading-tight text-gilded">
            {levelTitle(level, t)}
          </span>
          <span className="text-[0.78rem] text-haze-300">
            {t('path.levelOf', { n: level.index + 1, chakra: chakraName(level.chakra, t) })}
          </span>
        </span>
        <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-white/[0.08]">
          <span
            className="block h-full rounded-full"
            style={{
              width: `${Math.max(3, level.progress * 100)}%`,
              background: `linear-gradient(90deg, color-mix(in srgb, ${color} 55%, var(--rz-gold)), ${color})`,
              boxShadow: `0 0 10px ${color}`,
              transition: 'width 900ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          />
        </span>
        <span className="mt-1.5 flex items-start justify-between gap-2 text-[0.74rem] leading-snug text-haze-400">
          <span className="min-w-0">
            {t('path.toNext', {
              n: Math.max(0, level.next - light).toLocaleString(tag),
              next: nextName(level, t),
            })}
          </span>
          {todayLight > 0 && (
            <span className="shrink-0 font-semibold text-[color:var(--rz-gold)]">
              {t('path.today', { n: todayLight })} ✦
            </span>
          )}
        </span>
      </span>
      {streak > 0 && (
        <span
          className="flex shrink-0 flex-col items-center rounded-2xl px-2 py-1.5"
          aria-label={t('path.streakN', { n: streak })}
        >
          <FlameIcon className="h-6 w-6 text-[#ffb35c] drop-shadow-[0_0_8px_rgba(255,160,70,0.55)]" />
          <span className="data text-[0.8rem] font-semibold text-[#ffd9a8]">{streak}</span>
        </span>
      )}
    </button>
  )
}
