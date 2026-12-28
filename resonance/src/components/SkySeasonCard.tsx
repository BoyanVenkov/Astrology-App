import { useMemo } from 'react'
import { useLocaleTag, useT } from '../lib/i18n'
import type { MessageKey } from '../lib/locales/en'
import { currentSkySeason } from '../lib/skySeason'
import { useAppStore } from '../store/useAppStore'
import { CARD_BACKS } from '../lib/cardBacks'
import { TarotCardBack } from './TarotCard'

/** Today's banner during a sky season: what is happening, until when, and what it pays. */
export function SkySeasonCard({ onOpen }: { onOpen: () => void }) {
  const t = useT()
  const tag = useLocaleTag()
  const season = useMemo(() => currentSkySeason(), [])
  const earned = useAppStore((s) => (season ? !!s.progress.badges?.[season.badge] : false))
  if (!season) return null
  const date = season.at.toLocaleDateString(tag, { day: 'numeric', month: 'short' })
  const title =
    season.kind === 'mercury'
      ? t(season.now ? 'sea.mercury.now' : 'sea.mercury.soon', { date })
      : season.kind === 'eclipse'
        ? t(season.detail === 'solar' ? 'sea.eclipse.solar' : 'sea.eclipse.lunar', { date })
        : t(`sea.${season.kind}` as MessageKey, { date })
  const back = CARD_BACKS.find((b) => b.badge === season.badge)
  return (
    <button
      type="button"
      onClick={onOpen}
      className="glass-panel card-press animate-rise-in flex items-center gap-4 p-4 text-start"
      style={{ backgroundImage: 'radial-gradient(90% 130% at 100% 50%, rgba(232,194,116,0.12), transparent 60%)' }}
    >
      <span className="min-w-0 flex-1">
        <span className="block text-[0.78rem] font-semibold text-[color:var(--rz-lilac)]">{t('sea.eyebrow')}</span>
        <span className="mt-0.5 block font-serif text-[1.12rem] leading-snug text-[color:var(--rz-ivory)]">{title}</span>
        <span className="mt-1 block text-[0.8rem] leading-snug text-haze-300">
          {earned ? t('sea.earned') : t(`sea.${season.kind === 'mercury' ? 'mercury' : season.kind}.do` as MessageKey)}
        </span>
      </span>
      {back && <TarotCardBack variant={back.id} className="h-[5.2rem] w-auto shrink-0 drop-shadow-[0_8px_14px_rgba(0,0,0,0.6)]" />}
    </button>
  )
}
