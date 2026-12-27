import { useEffect, useState } from 'react'
import { useAppStore } from '../store/useAppStore'
import { planetLabel, useT, type TFn } from '../lib/i18n'
import { enableNotifications, syncNotifications } from '../lib/notifications'
import { popOverlay, pushOverlay } from '../lib/overlayLock'
import { useReadingLibrary, type ReadingLibrary } from '../lib/readings'
import { ResonanceMark } from './Logo'

/** "Venus trine your Sun" for the preview, without needing a real chart. */
const label = (planet: string, aspect: string, target: string, t: TFn): string =>
  t('horo.note.label', {
    planet: planetLabel(planet, t),
    rel: t(`horo.rel.${aspect}` as Parameters<TFn>[0]),
    target: t('horo.note.yourBody', { body: planetLabel(target, t) }),
  })

/** The two sample notifications — real library text where the language has it. */
function samples(lib: ReadingLibrary | null, t: TFn) {
  const morning = lib?.['Venus-flow-Sun']
  const evening = lib?.['Mars-meet-Venus']
  const mLabel = label('Venus', 'trine', 'Sun', t)
  const eLabel = label('Mars', 'conjunction', 'Venus', t)
  return [
    {
      time: '08:00',
      title: morning?.title ?? t('notif.daily.title'),
      body: morning ? `${mLabel} · ${morning.action}` : t('notif.daily.bodyAspect', { aspect: mLabel }),
    },
    {
      time: '21:00',
      title: t('notif.teaser.title'),
      body: evening ? `${eLabel}: ${evening.title}` : t('notif.teaser.bodyFallback', { aspect: eLabel }),
    },
  ]
}

function NotificationMock({ time, title, body }: { time: string; title: string; body: string }) {
  return (
    <div className="flex gap-3 rounded-[1.1rem] border border-white/10 bg-[rgba(22,26,52,0.92)] p-3.5 text-start shadow-[0_10px_30px_-12px_rgba(0,0,0,0.7)]">
      <span
        aria-hidden
        className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-[color:var(--rz-gold)]"
        style={{ background: 'radial-gradient(circle at 50% 35%, rgba(232,194,116,0.22), rgba(6,8,22,0.95) 70%)' }}
      >
        <ResonanceMark className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[0.7rem] text-haze-400">
          Resonance · <span className="data">{time}</span>
        </p>
        <p className="mt-0.5 text-[0.92rem] font-semibold leading-snug text-[color:var(--rz-ivory)]">{title}</p>
        <p className="mt-0.5 text-[0.82rem] leading-snug text-haze-200">{body}</p>
      </div>
    </div>
  )
}

/**
 * "Get your reading every morning" — the one place the app asks Android for
 * notification permission (Android 13+ requires the user to tap Allow; this
 * screen is how we earn that tap). Used as the last onboarding step and, once,
 * as an invite for people who installed before notifications were on by default.
 */
export function NotifAskPanel({ onDone }: { onDone: () => void }) {
  const t = useT()
  const lib = useReadingLibrary()
  const update = useAppStore((s) => s.updateNotificationPrefs)
  const seeNotifAsk = useAppStore((s) => s.seeNotifAsk)
  const [busy, setBusy] = useState(false)

  const finish = (enabled: boolean) => {
    update({ enabled })
    seeNotifAsk()
    void syncNotifications({ ...useAppStore.getState().notifications, enabled }, t)
    onDone()
  }

  const allow = async () => {
    setBusy(true)
    const granted = await enableNotifications(t)
    setBusy(false)
    finish(granted)
  }

  return (
    <div className="flex w-full flex-col text-center">
      <p className="eyebrow-hue">{t('onb.notif.eyebrow')}</p>
      <h2 className="mt-2 font-serif text-[1.95rem] leading-[1.1] text-gilded">
        {t('onb.notif.title')}
      </h2>
      <p className="mx-auto mt-3 max-w-[32ch] text-[0.95rem] leading-relaxed text-haze-200">
        {t('onb.notif.body')}
      </p>

      <div className="mt-6 flex flex-col gap-2.5">
        {samples(lib, t).map((s) => (
          <NotificationMock key={s.time} {...s} />
        ))}
      </div>

      <button
        type="button"
        onClick={() => void allow()}
        disabled={busy}
        className="btn-gold mt-7 min-h-12 w-full px-4 py-3.5 text-[0.98rem] font-semibold transition active:scale-[0.98] disabled:opacity-60"
      >
        {t('onb.notif.allow')}
      </button>
      <button
        type="button"
        onClick={() => finish(false)}
        className="mt-3 text-center text-xs uppercase tracking-[0.14em] text-haze-400 active:text-haze-200"
      >
        {t('onb.notif.later')}
      </button>
    </div>
  )
}

/** The one-time invite for existing users — the same panel as a bottom sheet. */
export function NotifInvite() {
  const seeNotifAsk = useAppStore((s) => s.seeNotifAsk)
  useEffect(() => {
    pushOverlay()
    return () => popOverlay()
  }, [])
  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[60] flex flex-col justify-end bg-midnight-void/80 sm:justify-center sm:p-6"
      onClick={seeNotifAsk}
    >
      <div
        className="animate-bloom-in mx-auto max-h-[100dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-t-[30px] border-t px-6 pb-6 pt-8 sm:rounded-b-[30px] sm:border"
        onClick={(e) => e.stopPropagation()}
        style={{
          background:
            'radial-gradient(120% 60% at 50% 0%, rgba(185,169,255,0.16), transparent 60%), linear-gradient(180deg, #0d1028 0%, #05070f 100%)',
          borderColor: 'rgba(185,169,255,0.35)',
          paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))',
        }}
      >
        <NotifAskPanel onDone={() => undefined} />
      </div>
    </div>
  )
}
