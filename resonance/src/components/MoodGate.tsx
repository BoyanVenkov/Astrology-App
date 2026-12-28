import { useState } from 'react'
import { useAppStore } from '../store/useAppStore'
import { useDayHue } from '../lib/dayhue'
import { signLabel, transitTitle, useT } from '../lib/i18n'
import { MOOD_LIST, MOOD_META } from '../lib/aura'
import { localDayKey } from '../lib/timezone'
import { ResonanceMark } from './Logo'
import type { Mood, MoodTopic } from '../types/resonance'
import { elementOf, useMoodLines } from '../lib/readings'
import { LIGHT } from '../lib/progress'
import type { MessageKey } from '../lib/locales/en'
import { SceneBackdrop } from './SceneBackdrop'

const TOPICS: MoodTopic[] = ['love', 'work', 'family', 'health', 'money', 'sleep', 'none']

interface MoodGateProps {
  onDone: () => void
}

/**
 * The daily threshold. Before the main interface, once a day: how are you
 * arriving? The answer is folded into the astrological reading to choose the
 * day's practice.
 */
export function MoodGate({ onDone }: MoodGateProps) {
  useDayHue()
  const t = useT()
  const transit = useAppStore((s) => s.transit)
  const chakra = useAppStore((s) => s.chakra)
  const logMood = useAppStore((s) => s.logMood)
  const dismissMoodGate = useAppStore((s) => s.dismissMoodGate)

  const sky = useAppStore((s) => s.sky)
  const lines = useMoodLines()
  const [mood, setMood] = useState<Mood | null>(null)
  const [about, setAbout] = useState<MoodTopic | null>(null)

  const moon = sky.find((p) => p.body === 'Moon')
  const element = moon ? elementOf(moon.sign) : null
  const answer = mood && element ? (lines?.[`${mood}-${element}`] ?? null) : null

  const commit = () => {
    if (mood) {
      logMood({
        at: new Date().toISOString(),
        day: localDayKey(),
        mood,
        ...(about ? { about } : {}),
      })
    }
    dismissMoodGate()
    onDone()
  }

  return (
    <div
      className="mx-auto flex min-h-[100dvh] w-full max-w-md flex-col px-6 md:max-w-lg"
      style={{
        paddingTop: 'max(2rem, env(safe-area-inset-top))',
        paddingBottom: 'max(2rem, env(safe-area-inset-bottom))',
      }}
    >
      <SceneBackdrop scene="welcome" variant="full" />
      <div className="my-auto flex w-full flex-col py-4">
      <ResonanceMark
        className="mb-6 h-8 w-8 self-center"
        style={{ color: 'var(--rz-gold)' }}
        animated
      />

      <p className="eyebrow text-center" style={{ color: 'var(--rz-gold)' }}>
        {t('mood.eyebrow')}
      </p>
      <h1 className="mt-2 text-center font-serif text-[2rem] leading-tight text-gilded">
        {t('mood.title')}
      </h1>

      {transit && (
        <p className="mt-3 text-center text-sm leading-relaxed text-haze-300">
          {t('mood.skyLine', {
            title: transitTitle(transit, t),
            chakra: chakra
              ? t('mood.skyChakra', {
                  chakra: t(`chakra.${chakra.key}` as MessageKey),
                })
              : '',
          })}
        </p>
      )}

      <div className="mt-6 grid grid-cols-3 gap-2">
        {MOOD_LIST.map((m) => {
          const meta = MOOD_META[m]
          const on = m === mood
          return (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMood(m)
                setAbout(null)
              }}
              className="flex flex-col items-center gap-1.5 rounded-2xl border px-1.5 py-2.5 text-center transition active:scale-[0.97]"
              style={{
                borderColor: on
                  ? meta.color
                  : 'rgba(255,255,255,0.1)',
                background: on
                  ? `color-mix(in srgb, ${meta.color} 14%, transparent)`
                  : 'rgba(255,255,255,0.03)',
              }}
            >
              <span
                className="h-3 w-3 shrink-0 rounded-full"
                style={{
                  background: meta.color,
                  boxShadow: on ? `0 0 14px ${meta.color}` : `0 0 6px ${meta.color}66`,
                }}
              />
              <span
                className={`text-[0.84rem] leading-tight ${on ? 'text-white' : 'text-haze-200'}`}
              >
                {t(`mood.${m}` as MessageKey)}
              </span>
            </button>
          )
        })}
      </div>

      <div className="mt-5 min-h-[3rem]">
        {mood && (
          <div key={mood} className="animate-rise-in">
            <p className="text-center text-[0.8rem] font-medium text-haze-300">{t('mood.aboutQ')}</p>
            <div className="mt-2 flex flex-wrap justify-center gap-1.5">
              {TOPICS.map((k) => {
                const on = k === about
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setAbout(on ? null : k)}
                    className={`rounded-full border px-3 py-1.5 text-[0.8rem] transition active:scale-[0.97] ${on ? 'text-white' : 'text-haze-200'}`}
                    style={{
                      borderColor: on ? MOOD_META[mood].color : 'rgba(255,255,255,0.12)',
                      background: on
                        ? `color-mix(in srgb, ${MOOD_META[mood].color} 16%, transparent)`
                        : 'rgba(255,255,255,0.03)',
                    }}
                  >
                    {t(`mood.about.${k}` as MessageKey)}
                  </button>
                )
              })}
            </div>

            <div
              className="mt-4 rounded-2xl border px-4 py-3.5 text-start"
              style={{
                borderColor: `color-mix(in srgb, ${MOOD_META[mood].color} 40%, transparent)`,
                background: `linear-gradient(180deg, color-mix(in srgb, ${MOOD_META[mood].color} 10%, transparent), rgba(255,255,255,0.02))`,
              }}
            >
              {moon && element && (
                <p className="text-[0.74rem] font-medium text-[color:var(--rz-lilac)]">
                  {t('mood.moonLine', {
                    sign: signLabel(moon.sign, t),
                    element: t(`mood.el.${element}` as MessageKey),
                  })}
                </p>
              )}
              <p className="mt-1 font-serif text-[1.02rem] leading-snug text-[color:var(--rz-ivory)]">
                {answer ??
                  t('mood.you', {
                    mood: t(`mood.${mood}` as MessageKey),
                    preview: t(`mood.preview.${mood}` as MessageKey),
                  })}
              </p>
              {answer && (
                <p className="mt-2 text-[0.82rem] leading-snug text-haze-300">
                  {t('mood.yourPractice', { preview: t(`mood.preview.${mood}` as MessageKey) })}
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={commit}
        disabled={!mood}
        className="mt-3 rounded-2xl px-4 py-3.5 text-sm font-semibold uppercase tracking-[0.16em] text-midnight-void transition active:scale-[0.98] disabled:opacity-30"
        style={{
          background: mood
            ? 'linear-gradient(180deg, color-mix(in srgb, var(--rz-gold) 82%, #fff 14%), var(--rz-gold))'
            : 'rgba(255,255,255,0.08)',
          color: mood ? '#03040c' : 'rgba(154,166,201,0.7)',
        }}
      >
        {t('mood.enter')}
        {mood && (
          <span className="ms-2 font-normal normal-case tracking-normal opacity-80">
            · {t('mood.earn', { n: LIGHT.mood })}
          </span>
        )}
      </button>
      <button
        type="button"
        onClick={commit}
        className="mt-3 text-center text-xs uppercase tracking-[0.14em] text-haze-400 active:text-haze-200"
      >
        {t('mood.skipToday')}
      </button>
      </div>
    </div>
  )
}
