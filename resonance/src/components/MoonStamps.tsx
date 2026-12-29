import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { signLabel, useLocaleTag, useT } from '../lib/i18n'
import type { MessageKey } from '../lib/locales/en'
import { moonCycle, sealedStamps, stampStep, type MoonCycle } from '../lib/moonStamps'
import { popOverlay, pushOverlay } from '../lib/overlayLock'
import { zodiacGlyph } from '../lib/resonanceData'
import { localDayKey } from '../lib/timezone'
import { useAppStore } from '../store/useAppStore'
import type { MoonStamp } from '../types/resonance'
import { Screen } from './Screen'
import artMoon from '../assets/art/moon-disc.webp'

/**
 * Moon Stamps (v23): set an intention at the new Moon, look back on it at
 * the full Moon, and the cycle's stamp is sealed into your album.
 */

const SUGGEST = ['rest', 'love', 'courage', 'focus', 'letgo', 'create'] as const
const OUTCOMES = ['grew', 'growing', 'notyet'] as const

function useShortDay() {
  const tag = useLocaleTag()
  return (d: Date | string) =>
    (typeof d === 'string' ? new Date(`${d}T12:00:00`) : d).toLocaleDateString(tag, { day: 'numeric', month: 'short' })
}

/** The round, perforated stamp: the new Moon's sign, gold once sealed. */
export function StampArt({ stamp, sign, size = 76 }: { stamp?: MoonStamp; sign: string; size?: number }) {
  const sealed = !!stamp?.sealed
  return (
    <span
      aria-hidden
      className="relative grid shrink-0 place-items-center rounded-full"
      style={{
        width: size,
        height: size,
        background: sealed
          ? 'radial-gradient(circle at 50% 35%, #3a2f63 0%, #120f2a 72%)'
          : 'radial-gradient(circle at 50% 35%, #232a52 0%, #0b0e24 72%)',
        boxShadow: sealed
          ? '0 0 0 2px var(--rz-gold), 0 0 0 5px rgba(232,194,116,0.16), 0 10px 22px -10px rgba(232,194,116,0.55)'
          : '0 0 0 1.5px rgba(205,214,255,0.4)',
      }}
    >
      <span
        className="absolute inset-[5px] rounded-full border border-dashed"
        style={{ borderColor: sealed ? 'rgba(232,194,116,0.55)' : 'rgba(205,214,255,0.25)' }}
      />
      <span
        className="font-serif leading-none"
        style={{ fontSize: size * 0.4, color: sealed ? 'var(--rz-gold-hi)' : 'rgba(225,230,255,0.85)' }}
      >
        {zodiacGlyph(sign)}
      </span>
      {stamp?.outcome && (
        <span
          className="absolute -bottom-0.5 -right-0.5 grid h-5 w-5 place-items-center rounded-full text-[0.62rem] font-bold text-[#1a1206]"
          style={{ background: 'linear-gradient(180deg, var(--rz-gold-hi), var(--rz-gold))' }}
        >
          {stamp.outcome === 'grew' ? '✓' : stamp.outcome === 'growing' ? '↗' : '…'}
        </span>
      )}
    </span>
  )
}

/** Set (new Moon) or seal (full Moon) this cycle's stamp. */
export function MoonStampSheet({ cycle, onClose }: { cycle: MoonCycle; onClose: () => void }) {
  const t = useT()
  const day = useShortDay()
  const stamp = useAppStore((s) => s.extras.moonStamps[cycle.key])
  const stampMoon = useAppStore((s) => s.stampMoon)
  const sealing = cycle.phase === 'lookback' && !!stamp?.intention
  const [text, setText] = useState(stamp?.intention ?? '')
  const [outcome, setOutcome] = useState<MoonStamp['outcome']>(stamp?.outcome)
  const [note, setNote] = useState(stamp?.reflection ?? '')

  useEffect(() => {
    pushOverlay()
    return () => popOverlay()
  }, [])

  const save = () => {
    const today = localDayKey()
    if (sealing) {
      if (!outcome) return
      stampMoon({ ...stamp!, outcome, reflection: note.trim() || undefined, sealed: today })
    } else {
      const intention = text.trim()
      if (intention.length < 2) return
      stampMoon({ ...stamp, newMoon: cycle.key, sign: cycle.sign, intention, set: stamp?.set ?? today })
    }
    onClose()
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[60] flex flex-col justify-end bg-midnight-void/80 sm:justify-center sm:p-6"
      onClick={onClose}
    >
      <div
        className="animate-bloom-in mx-auto max-h-[94dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-t-[30px] border-t px-6 pb-6 pt-7 sm:rounded-b-[30px] sm:border"
        onClick={(e) => e.stopPropagation()}
        style={{
          background:
            'radial-gradient(120% 60% at 50% 0%, rgba(185,169,255,0.16), transparent 60%), linear-gradient(180deg, #0d1028 0%, #05070f 100%)',
          borderColor: 'rgba(185,169,255,0.35)',
          paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))',
        }}
      >
        <div className="flex justify-center">
          <StampArt stamp={stamp} sign={cycle.sign} size={96} />
        </div>
        <p className="eyebrow-hue mt-4 text-center">
          {sealing
            ? t('ms.fullEyebrow', { date: day(cycle.fullMoon) })
            : t('ms.newEyebrow', { sign: signLabel(cycle.sign, t), date: day(cycle.newMoon) })}
        </p>
        <h2 className="mt-1.5 text-center font-serif text-[1.7rem] leading-tight text-gilded">
          {sealing ? t('ms.sealTitle') : t('ms.setTitle')}
        </h2>

        {sealing ? (
          <>
            <p className="mx-auto mt-3 max-w-[30ch] text-center font-serif text-[1.15rem] italic leading-snug text-[color:var(--rz-ivory)]">
              “{stamp?.intention}”
            </p>
            <div className="mt-5 flex flex-col gap-2">
              {OUTCOMES.map((o) => (
                <button
                  key={o}
                  type="button"
                  onClick={() => setOutcome(o)}
                  className={`rounded-2xl border px-4 py-3 text-start text-[0.95rem] transition ${
                    outcome === o
                      ? 'border-[rgba(232,194,116,0.6)] bg-[rgba(232,194,116,0.1)] text-[color:var(--rz-ivory)]'
                      : 'border-white/10 text-haze-200'
                  }`}
                >
                  {t(`ms.out.${o}` as MessageKey)}
                </button>
              ))}
            </div>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value.slice(0, 280))}
              placeholder={t('ms.notePh')}
              rows={3}
              className="mt-3 w-full resize-none rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-[0.95rem] text-[color:var(--rz-ivory)] placeholder:text-haze-500 focus:border-[rgba(185,169,255,0.5)] focus:outline-none"
            />
          </>
        ) : (
          <>
            <p className="mx-auto mt-2 max-w-[32ch] text-center text-[0.92rem] leading-relaxed text-haze-200">
              {t('ms.setBody', { date: day(cycle.fullMoon) })}
            </p>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value.slice(0, 140))}
              placeholder={t('ms.setPh')}
              rows={3}
              className="mt-4 w-full resize-none rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-[1rem] text-[color:var(--rz-ivory)] placeholder:text-haze-500 focus:border-[rgba(185,169,255,0.5)] focus:outline-none"
            />
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {SUGGEST.map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setText(t(`ms.sug.${k}` as MessageKey))}
                  className="rounded-full border border-white/10 px-3 py-1.5 text-[0.8rem] text-haze-200 active:bg-white/5"
                >
                  {t(`ms.sug.${k}` as MessageKey)}
                </button>
              ))}
            </div>
          </>
        )}

        <button
          type="button"
          onClick={save}
          disabled={sealing ? !outcome : text.trim().length < 2}
          className="btn-primary mt-5 w-full px-6 py-3.5 text-[0.95rem] disabled:opacity-40"
        >
          {sealing ? t('ms.seal') : t('ms.save')} · +50 ✦
        </button>
        <button type="button" onClick={onClose} className="btn-ghost mt-3 w-full rounded-full px-6 py-3 text-[0.95rem]">
          {t('col.close')}
        </button>
      </div>
    </div>,
    document.body,
  )
}

/**
 * The Today card. While a cycle is open it invites you to set or seal; once
 * the cycle is sealed or was missed it counts down to the next new Moon, so
 * the ritual never just disappears.
 */
export function MoonStampCard({ onAlbum }: { onAlbum?: () => void }) {
  const t = useT()
  const day = useShortDay()
  const cycle = useMemo(() => moonCycle(), [])
  const stamp = useAppStore((s) => s.extras.moonStamps[cycle.key])
  const [open, setOpen] = useState(false)
  const step = stampStep(cycle, stamp)
  if (step === 'sealed' || step === 'missed') {
    return (
      <button
        type="button"
        onClick={onAlbum}
        className="glass-panel card-press flex items-center gap-4 p-4 text-start"
      >
        <span className="relative grid h-[3.25rem] w-[3.25rem] shrink-0 place-items-center">
          <img
            src={artMoon}
            alt=""
            aria-hidden
            className="absolute inset-0 h-full w-full object-contain opacity-70"
            style={{ filter: 'brightness(0.32) saturate(0.5)' }}
          />
          <span className="relative font-serif text-[1.3rem] text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
            {zodiacGlyph(cycle.nextSign)}
          </span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[0.8rem] font-semibold text-[color:var(--rz-lilac)]">
            {t('ms.cardNextEyebrow', { date: day(cycle.nextNew) })}
          </span>
          <span className="mt-0.5 block font-serif text-[1.05rem] leading-snug text-[color:var(--rz-ivory)]">
            {t('ms.cardNext', { sign: signLabel(cycle.nextSign, t) })}
          </span>
          <span className="mt-1 block text-[0.8rem] text-haze-400">
            {step === 'sealed' ? t('ms.cardSealedNote') : t('ms.cardNextSub')}
          </span>
        </span>
      </button>
    )
  }

  const waiting = step === 'waiting'
  return (
    <>
      <button
        type="button"
        onClick={() => !waiting && setOpen(true)}
        className="glass-panel card-press animate-rise-in flex items-center gap-4 p-4 text-start"
        style={{
          backgroundImage: 'radial-gradient(90% 120% at 0% 50%, rgba(185,169,255,0.12), transparent 60%)',
        }}
      >
        <span className="relative grid h-[4.25rem] w-[4.25rem] shrink-0 place-items-center">
          <img
            src={artMoon}
            alt=""
            aria-hidden
            className="absolute inset-0 h-full w-full object-contain opacity-80"
            // a new Moon is dark: only the full Moon (time to seal) shines
            style={step === 'seal' ? undefined : { filter: 'brightness(0.32) saturate(0.5)' }}
          />
          <span className="relative font-serif text-[1.6rem] text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
            {zodiacGlyph(cycle.sign)}
          </span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[0.8rem] font-semibold text-[color:var(--rz-lilac)]">
            {step === 'seal'
              ? t('ms.cardFull')
              : t('ms.cardNew', { sign: signLabel(cycle.sign, t) })}
          </span>
          <span className="mt-0.5 block font-serif text-[1.15rem] leading-snug text-[color:var(--rz-ivory)]">
            {step === 'set' ? t('ms.cardSet') : step === 'seal' ? t('ms.cardSeal') : `“${stamp?.intention}”`}
          </span>
          <span className="mt-1 block text-[0.8rem] text-haze-400">
            {waiting ? t('ms.cardWaiting', { date: day(cycle.fullMoon) }) : t('ms.cardLight')}
          </span>
        </span>
      </button>
      {open && <MoonStampSheet cycle={cycle} onClose={() => setOpen(false)} />}
    </>
  )
}

/** One lunar phase as a small disc: the steps of the ritual, drawn. */
function PhaseDot({ phase }: { phase: 'new' | 'waxing' | 'full' }) {
  const background =
    phase === 'new'
      ? 'radial-gradient(circle at 35% 30%, #262b4a, #0a0c1c 70%)'
      : phase === 'waxing'
        ? 'linear-gradient(90deg, #0d1028 50%, #f3ead2 50%)'
        : 'radial-gradient(circle at 38% 32%, #fffaf0, #e9dcc0 55%, #b9a98a 100%)'
  return (
    <span
      aria-hidden
      className="h-7 w-7 shrink-0 rounded-full"
      style={{
        background,
        border: '1px solid rgba(205,214,255,0.3)',
        boxShadow: phase === 'full' ? '0 0 14px rgba(255,244,214,0.45)' : undefined,
      }}
    />
  )
}

/** The ritual in four lines, always at the top of the album. */
function HowItWorks({ sign }: { sign: string }) {
  const t = useT()
  const steps: { key: MessageKey; icon: ReactNode }[] = [
    { key: 'ms.how1', icon: <PhaseDot phase="new" /> },
    { key: 'ms.how2', icon: <PhaseDot phase="waxing" /> },
    { key: 'ms.how3', icon: <PhaseDot phase="full" /> },
    { key: 'ms.how4', icon: <StampArt stamp={{ sealed: 'how' } as MoonStamp} sign={sign} size={28} /> },
  ]
  return (
    <section className="glass-panel p-5">
      <p className="eyebrow-hue">{t('ms.howTitle')}</p>
      <ol className="mt-3 flex flex-col gap-3">
        {steps.map(({ key, icon }) => {
          const [head, ...rest] = t(key).split(/:\s|：/)
          return (
            <li key={key} className="flex items-center gap-3.5">
              <span className="grid w-8 shrink-0 place-items-center">{icon}</span>
              <span className="text-[0.92rem] leading-snug text-haze-200">
                {rest.length > 0 ? (
                  <>
                    <span className="font-semibold text-[color:var(--rz-ivory)]">{head}</span>
                    {' · '}
                    {rest.join(': ')}
                  </>
                ) : (
                  head
                )}
              </span>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

/** The album: every cycle you took part in, newest first. */
export function MoonStampsScreen({ onBack }: { onBack: () => void }) {
  const t = useT()
  const day = useShortDay()
  const stamps = useAppStore((s) => s.extras.moonStamps)
  const cycle = useMemo(() => moonCycle(), [])
  const [open, setOpen] = useState(false)
  const list = sealedStamps(stamps)
  const step = stampStep(cycle, stamps[cycle.key])
  const sealed = list.filter((s) => s.sealed).length

  return (
    <Screen
      eyebrow={t('col.eyebrow')}
      title={t('ms.title')}
      subtitle={t('ms.sub', { n: sealed })}
      onBack={onBack}
    >
      <HowItWorks sign={cycle.sign} />
      {(step === 'set' || step === 'seal') && (
        <button type="button" onClick={() => setOpen(true)} className="btn-primary w-full px-6 py-3.5 text-[0.95rem]">
          {step === 'set' ? t('ms.cardSet') : t('ms.cardSeal')}
        </button>
      )}
      {(step === 'sealed' || step === 'missed') && (
        <p className="glass-panel px-4 py-3 text-center text-[0.9rem] leading-relaxed text-haze-200">
          <span className="font-semibold text-[color:var(--rz-lilac)]">
            {t('ms.cardNextEyebrow', { date: day(cycle.nextNew) })}
          </span>
          {' · '}
          {t('ms.cardNext', { sign: signLabel(cycle.nextSign, t) })}
        </p>
      )}
      {list.length === 0 ? (
        <section className="glass-panel flex flex-col items-center gap-3 p-6 text-center">
          {/* the slot the next stamp will fill: this cycle's, or the next one's once this one is gone */}
          <StampArt
            stamp={stamps[cycle.key]}
            sign={step === 'sealed' || step === 'missed' ? cycle.nextSign : cycle.sign}
            size={84}
          />
          <p className="max-w-[30ch] text-[0.92rem] leading-relaxed text-haze-200">{t('ms.emptySlot')}</p>
        </section>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {list.map((s) => (
            <li key={s.newMoon} className="glass-panel flex items-center gap-4 p-4">
              <StampArt stamp={s} sign={s.sign} size={64} />
              <div className="min-w-0 flex-1">
                <p className="text-[0.78rem] font-semibold text-[color:var(--rz-lilac)]">
                  {t('ms.rowHead', { sign: signLabel(s.sign, t), date: day(s.newMoon) })}
                </p>
                <p className="mt-0.5 font-serif text-[1.05rem] leading-snug text-[color:var(--rz-ivory)]">“{s.intention}”</p>
                <p className="mt-1 text-[0.8rem] text-haze-400">
                  {s.outcome ? t(`ms.out.${s.outcome}` as MessageKey) : t('ms.open')}
                </p>
                {s.reflection && <p className="mt-1 text-[0.84rem] italic text-haze-300">{s.reflection}</p>}
              </div>
            </li>
          ))}
        </ul>
      )}
      {open && <MoonStampSheet cycle={cycle} onClose={() => setOpen(false)} />}
    </Screen>
  )
}
