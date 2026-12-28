import { useT } from '../lib/i18n'
import type { MessageKey } from '../lib/locales/en'
import { track } from '../lib/analytics'
import { useAppStore } from '../store/useAppStore'
import type { Intention } from '../types/resonance'

/**
 * "What brings you here?" — one focus that the Today screen leans toward
 * (see lib/adapt.ts). Asked at the end of onboarding; existing users get it
 * once as a Today card; Settings can change it any time.
 */

const INTENTIONS: { id: Intention; mark: string }[] = [
  { id: 'love', mark: '♡' },
  { id: 'calm', mark: '☾' },
  { id: 'purpose', mark: '✦' },
  { id: 'career', mark: '▲' },
  { id: 'growth', mark: '❀' },
]

function useChoose() {
  const patch = useAppStore((s) => s.patchExtras)
  return (intention: Intention | null) => {
    patch((e) => ({ ...e, intention, intentionAsked: true }))
    if (intention) track('intention', { intention })
  }
}

function Choices({ onPick, selected, compact = false }: { onPick: (i: Intention) => void; selected?: Intention | null; compact?: boolean }) {
  const t = useT()
  // compact (Today card, Settings): wrapping chips; full (onboarding): rows with a line each
  if (compact)
    return (
      <div className="flex flex-wrap gap-2">
        {INTENTIONS.map(({ id, mark }) => {
          const on = selected === id
          return (
            <button
              key={id}
              type="button"
              onClick={() => onPick(id)}
              className={`card-press flex items-center gap-2 rounded-full border px-3.5 py-2 text-[0.88rem] font-semibold transition ${
                on
                  ? 'border-[rgba(232,194,116,0.6)] bg-[rgba(232,194,116,0.14)] text-[color:var(--rz-ivory)]'
                  : 'border-white/10 bg-white/[0.04] text-haze-100'
              }`}
            >
              <span aria-hidden className="font-serif text-[color:var(--rz-gold)]">
                {mark}
              </span>
              {t(`int.${id}` as MessageKey)}
              {on && <span className="text-[color:var(--rz-gold)]">✓</span>}
            </button>
          )
        })}
      </div>
    )
  return (
    <div className="flex flex-col gap-2">
      {INTENTIONS.map(({ id, mark }) => (
        <button
          key={id}
          type="button"
          onClick={() => onPick(id)}
          className="card-press flex items-center gap-3.5 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-start transition"
        >
          <span
            aria-hidden
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full font-serif text-lg text-[color:var(--rz-gold)]"
            style={{ background: 'rgba(232,194,116,0.1)', boxShadow: 'inset 0 0 0 1px rgba(232,194,116,0.28)' }}
          >
            {mark}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[0.95rem] font-semibold text-[color:var(--rz-ivory)]">{t(`int.${id}` as MessageKey)}</span>
            <span className="block text-[0.8rem] text-haze-300">{t(`int.${id}.d` as MessageKey)}</span>
          </span>
        </button>
      ))}
    </div>
  )
}

/** Onboarding step (full screen, before the notifications ask). */
export function IntentionPanel({ onDone }: { onDone: () => void }) {
  const t = useT()
  const choose = useChoose()
  const pick = (i: Intention | null) => {
    choose(i)
    onDone()
  }
  return (
    <div className="flex w-full flex-col text-center">
      <p className="eyebrow-hue">{t('int.eyebrow')}</p>
      <h2 className="mt-2 font-serif text-[1.95rem] leading-[1.1] text-gilded">{t('int.title')}</h2>
      <p className="mx-auto mt-3 max-w-[32ch] text-[0.95rem] leading-relaxed text-haze-200">{t('int.body')}</p>
      <div className="mt-6">
        <Choices onPick={pick} />
      </div>
      <button type="button" onClick={() => pick(null)} className="mt-4 self-center px-4 py-2 text-[0.88rem] text-haze-400 underline-offset-4 hover:underline">
        {t('int.skip')}
      </button>
    </div>
  )
}

/** Today, once, for people who onboarded before the question existed. */
export function IntentionCard() {
  const t = useT()
  const asked = useAppStore((s) => s.extras.intentionAsked)
  const choose = useChoose()
  if (asked) return null
  return (
    <section className="glass-panel animate-rise-in p-4">
      <div className="flex items-start justify-between gap-3 px-1">
        <div>
          <p className="text-[0.78rem] font-semibold text-[color:var(--rz-lilac)]">{t('int.eyebrow')}</p>
          <h3 className="mt-0.5 font-serif text-[1.2rem] leading-snug text-[color:var(--rz-ivory)]">{t('int.cardTitle')}</h3>
          <p className="mt-1 text-[0.82rem] text-haze-300">{t('int.cardSub')}</p>
        </div>
        <button type="button" onClick={() => choose(null)} className="shrink-0 px-1 py-1 text-[0.8rem] text-haze-400">
          {t('common.notNow')}
        </button>
      </div>
      <div className="mt-3">
        <Choices onPick={choose} compact />
      </div>
    </section>
  )
}

/** Settings: change the focus. */
export function IntentionSetting() {
  const t = useT()
  const intention = useAppStore((s) => s.extras.intention)
  const choose = useChoose()
  return (
    <div className="py-3">
      <p className="text-xs text-haze-400">{t('int.settingsSub')}</p>
      <div className="mt-2.5">
        <Choices onPick={(i) => choose(i === intention ? null : i)} selected={intention} compact />
      </div>
    </div>
  )
}
