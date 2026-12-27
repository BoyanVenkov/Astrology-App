import { useAppStore } from '../store/useAppStore'
import { useT } from '../lib/i18n'
import { useLocalDayKey } from '../lib/timezone'
import { SparkIcon } from './icons'
import type { RitualPreset } from '../types/resonance'

/**
 * The solar return — on the reader's birthday the Sun is back on the degree
 * it held at birth. Today shows a gilded card (and the morning notification
 * becomes a birthday greeting) once a year.
 */
export function BirthdayCard({ onRitual }: { onRitual: (p: RitualPreset) => void }) {
  const t = useT()
  const birth = useAppStore((s) => s.profile?.date ?? null)
  const today = useLocalDayKey()
  if (!birth || birth.slice(5) !== today.slice(5)) return null

  return (
    <section
      className="animate-bloom-in relative overflow-hidden rounded-[1.5rem] border p-5 text-center"
      style={{
        borderColor: 'rgba(232,194,116,0.55)',
        background:
          'radial-gradient(110% 80% at 50% 0%, rgba(232,194,116,0.26), transparent 62%), linear-gradient(180deg, #14122a 0%, #07081a 100%)',
        boxShadow: '0 0 50px -16px var(--rz-gold-glow)',
      }}
    >
      <span
        aria-hidden
        className="mx-auto grid h-14 w-14 place-items-center rounded-full"
        style={{
          background:
            'radial-gradient(circle at 50% 30%, var(--rz-gold-hi), var(--rz-gold) 45%, var(--rz-gold-lo) 100%)',
          boxShadow: '0 0 34px -2px var(--rz-gold-glow)',
        }}
      >
        <SparkIcon className="h-6 w-6 text-[#1a1206]" />
      </span>
      <p className="mt-3 text-[0.72rem] font-bold uppercase tracking-[0.22em] text-[color:var(--rz-gold)]">
        {t('bday.eyebrow')}
      </p>
      <h2 className="mt-1 font-serif text-[1.9rem] leading-[1.1] text-gilded">{t('bday.title')}</h2>
      <p className="mx-auto mt-2.5 max-w-[34ch] text-[0.95rem] leading-relaxed text-haze-100">
        {t('bday.body')}
      </p>
      <button
        type="button"
        onClick={() => onRitual({ mode: 'meditation', minutes: 5 })}
        className="btn-gold mt-4 inline-flex min-h-11 items-center justify-center gap-2 px-5 text-[0.9rem] font-semibold"
      >
        {t('bday.cta')}
      </button>
    </section>
  )
}
