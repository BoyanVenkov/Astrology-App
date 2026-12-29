import { useAppStore } from '../store/useAppStore'
import { useT } from '../lib/i18n'
import { practiceStreak } from '../lib/streak'
import { chakraName, levelTitle, usePath } from '../lib/usePath'
import { PathRing } from './PathRing'
import { FlameIcon } from './icons'

/**
 * The top of Today: your path as one quiet line, with no card around it.
 * The level ring (your aura inside), your title, the level and chakra, Light
 * earned today, and the streak flame. Tapping it opens Your Path.
 */
export function PathBar({ onOpen }: { onOpen: () => void }) {
  const t = useT()
  const { level, todayLight } = usePath()
  const sessionLog = useAppStore((s) => s.sessionLog)
  const covered = useAppStore((s) => s.streakGuard.covered)
  const streak = practiceStreak(sessionLog, covered)

  return (
    <button
      type="button"
      onClick={onOpen}
      className="card-press -mb-1 flex items-center gap-3 px-1 text-start"
    >
      <PathRing size={40} progress={level.progress} chakra={level.chakra} />
      <span className="min-w-0 flex-1 leading-tight">
        <span className="block truncate font-serif text-[1.05rem] text-gilded">
          {levelTitle(level, t)}
        </span>
        <span className="block truncate text-[0.75rem] text-haze-300">
          {t('path.levelOf', { n: level.index + 1, chakra: chakraName(level.chakra, t) })}
          {todayLight > 0 && (
            <span className="font-semibold text-[color:var(--rz-gold)]">
              {' · '}
              {t('path.today', { n: todayLight })} ✦
            </span>
          )}
        </span>
      </span>
      {streak > 0 && (
        <span
          className="flex shrink-0 items-center gap-1 rounded-full bg-white/[0.06] px-2.5 py-1"
          aria-label={t('path.streakN', { n: streak })}
        >
          <FlameIcon className="h-4 w-4 text-[#ffb35c]" />
          <span className="data text-[0.85rem] font-semibold text-[#ffd9a8]">{streak}</span>
        </span>
      )}
    </button>
  )
}
