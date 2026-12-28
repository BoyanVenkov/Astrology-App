import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { useAppStore } from '../store/useAppStore'
import {
  cardText,
  dailySeed,
  drawOracle,
  drawReading,
  freshSeed,
  oracleReading,
  spreadBlurb,
  spreadName,
  spreadPosition,
  spreadReading,
  SPREADS,
  spreadOf,
  type DrawnCard,
  type OracleVerdict,
  type Spread,
  type TarotReading,
} from '../lib/tarot'
import {
  drawRunes,
  layoutOf,
  runeDailySeed,
  runeMeta,
  runeText,
} from '../lib/runes'
import { useT, type TFn } from '../lib/i18n'
import { spreadUnlocked, useEntitlements } from '../lib/premium'
import { localDayKey } from '../lib/timezone'
import { LockIcon } from './icons'
import { isGildedDraw } from '../lib/collection'
import { shareDailyCard } from '../lib/shareCards'
import { BackButton } from './Screen'
import { FeatureRow } from './FeatureRow'
import { TarotCardBack, TarotCardFace } from './TarotCard'
import artRuneStone from '../assets/art/icon-rune-stone.webp'
import artOracle from '../assets/art/icon-oracle.webp'
import artTarotSpread from '../assets/art/icon-tarot-spread.webp'
import artWaveMesh from '../assets/art/bg-wave-mesh.webp'

interface TarotReaderProps {
  /** Only set when Tarot is pushed as a sub-screen; as a tab there's nowhere back. */
  onBack?: () => void
  onUpgrade?: (reason?: string) => void
  /** Opens the Runes reader. */
  onOpenRunes?: () => void
}

type View = 'daily' | 'choose' | 'table' | 'oracle'

/* --------------------------------------------------------------- one card */

function CardSlot({
  drawn,
  faceUp,
  onFlip,
  t,
}: {
  drawn: DrawnCard
  faceUp: boolean
  onFlip: () => void
  t: TFn
}) {
  const [tilt, setTilt] = useState({ x: 0, y: 0 })

  const onPointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (faceUp) return
    const r = e.currentTarget.getBoundingClientRect()
    const px = (e.clientX - r.left) / r.width - 0.5
    const py = (e.clientY - r.top) / r.height - 0.5
    setTilt({ x: py * -14, y: px * 14 })
  }
  const resetTilt = () => setTilt({ x: 0, y: 0 })

  return (
    <button
      type="button"
      onClick={onFlip}
      onPointerMove={onPointerMove}
      onPointerLeave={resetTilt}
      onPointerUp={resetTilt}
      disabled={faceUp}
      className="tf-scene block w-full"
      aria-label={faceUp ? cardText(drawn.card, t).name : t('tr.turnCard')}
    >
      {/* float layer — a CSS keyframe animation, untouched by the tilt below */}
      <div>
        {/* tilt layer — instant pointer-driven transform, separate element so
            it never fights the flip's own 0.7s transition below */}
        <div
          style={{
            transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
            transition: 'transform 0.15s ease-out',
          }}
        >
          <div className={`tf-card aspect-[200/340] ${faceUp ? 'is-face' : ''}`}>
            <div className="tf-side relative overflow-hidden rounded-[8%]">
              <TarotCardBack className="h-full w-full drop-shadow-[0_10px_30px_rgba(0,0,0,0.5)]" />
              {/* gold foil sheen — sweeps on its own, brightens on tilt */}
              <span
                aria-hidden
                className="animate-shimmer pointer-events-none absolute inset-0 rounded-[8%]"
                style={{
                  background:
                    'linear-gradient(115deg, transparent 30%, rgba(255,215,0,0.28) 46%, rgba(255,215,0,0.5) 50%, rgba(255,215,0,0.28) 54%, transparent 70%)',
                  backgroundSize: '250% 100%',
                  opacity: 0.6 + Math.min(Math.abs(tilt.y) / 14, 1) * 0.4,
                }}
              />
            </div>
            <div className="tf-side tf-side-face">
              <TarotCardFace
                card={drawn.card}
                reversed={drawn.reversed}
                className="h-full w-full drop-shadow-[0_10px_30px_rgba(0,0,0,0.5)]"
              />
            </div>
          </div>
        </div>
      </div>
    </button>
  )
}

function Interpretation({
  position,
  drawn,
  t,
}: {
  position?: { label: string; prompt: string }
  drawn: DrawnCard
  t: TFn
}) {
  const text = cardText(drawn.card, t)
  return (
    <article className="glass-panel animate-rise-in p-4">
      {position && (
        <p className="eyebrow">
          {position.label}
          <span className="ms-2 normal-case tracking-normal text-haze-500">
            {position.prompt}
          </span>
        </p>
      )}
      <p className="mt-1.5 font-serif text-xl text-white">
        {text.name}
        {drawn.reversed && (
          <span className="ms-2 text-sm uppercase tracking-[0.14em] text-amber-300">
            {t('tr.reversed')}
          </span>
        )}
      </p>
      <p className="mt-1 text-[11px] uppercase tracking-[0.12em] text-haze-400">
        {text.keywords.join(' · ')}
      </p>
      <p className="mt-2 text-sm leading-relaxed text-haze-100">
        {drawn.reversed ? text.reversed : text.upright}
      </p>
    </article>
  )
}

/* -------------------------------------------------------------- the oracle */

const VERDICT_COLOR: Record<OracleVerdict, string> = {
  yes: '#6ee7b7',
  no: '#fb923c',
  wait: '#9aa6c9',
  both: '#a78bfa',
}

function OracleResult({ q, card, t }: { q: string; card: DrawnCard; t: TFn }) {
  const r = oracleReading(card, q, t)
  const parts: { label: string; text: string }[] = [
    { label: t('tr.oracleHeart'), text: r.heart },
    { label: t('tr.oracleMeaning'), text: r.meaning },
    { label: t('tr.oracleAction'), text: r.action },
  ]
  return (
    <article className="glass-panel animate-rise-in p-4">
      <p className="text-[11px] uppercase tracking-[0.14em] text-haze-500">
        {t('tr.youAsked')}
      </p>
      <p className="mt-1 font-serif text-lg leading-snug text-white">“{q}”</p>

      {r.verdictLabel && r.verdict && (
        <span
          className="mt-3 inline-block rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em]"
          style={{
            color: VERDICT_COLOR[r.verdict],
            boxShadow: `inset 0 0 0 1px ${VERDICT_COLOR[r.verdict]}66`,
          }}
        >
          {r.verdictLabel}
        </span>
      )}

      <div className="mt-3 flex flex-col gap-3">
        {parts.map((p) => (
          <div key={p.label}>
            <p
              className="text-[10px] uppercase tracking-[0.16em]"
              style={{ color: 'var(--rz-gold)' }}
            >
              {p.label}
            </p>
            <p className="mt-1 text-sm leading-relaxed text-haze-100">
              {p.text}
            </p>
          </div>
        ))}
      </div>
    </article>
  )
}

/* ---------------------------------------------------------------- reader */

/** After the daily card turns: gilded? new to the deck? a familiar face? — and share it. */
function DrawMoment({
  drawn,
  slot,
  onUpgrade,
  t,
}: {
  drawn: DrawnCard
  slot: React.RefObject<HTMLDivElement | null>
  onUpgrade?: (reason?: string) => void
  t: TFn
}) {
  const { isPro } = useEntitlements()
  const item = useAppStore((s) => s.collection.tarot[drawn.card.id])
  const found = useAppStore((s) => Object.keys(s.collection.tarot).length)
  const today = localDayKey()
  const gilded = isGildedDraw(today, drawn.card.id)
  const text = cardText(drawn.card, t)
  const [busy, setBusy] = useState(false)

  const share = async () => {
    setBusy(true)
    try {
      await shareDailyCard({
        svg: slot.current?.querySelector('.tf-side-face svg') ?? null,
        eyebrow: t('tr.dailyTitle'),
        name: text.name,
        keywords: text.keywords.slice(0, 3).join(' · '),
        line: drawn.reversed ? text.reversed : text.upright,
        gilded: gilded && isPro ? t('gild.label') : undefined,
        caption: t('share.cardCaption', { card: text.name }),
      })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-2.5">
      {gilded ? (
        <div
          className="animate-rise-in rounded-2xl border border-[rgba(232,194,116,0.5)] p-4 text-center"
          style={{ background: 'radial-gradient(120% 140% at 50% 0%, rgba(232,194,116,0.16), rgba(10,12,30,0.8) 70%)' }}
        >
          <p className="font-serif text-[1.2rem] text-gilded">✦ {t('gild.title')}</p>
          <p className="mx-auto mt-1 max-w-[34ch] text-[0.86rem] leading-snug text-haze-200">
            {isPro ? t('gild.kept') : t('gild.free')}
          </p>
          {!isPro && (
            <button
              type="button"
              onClick={() => onUpgrade?.(t('gild.reason'))}
              className="btn-primary mt-3 px-6 py-2.5 text-[0.9rem]"
            >
              {t('gild.keep')}
            </button>
          )}
        </div>
      ) : item && item.first === today && item.count === 1 ? (
        <p className="text-center text-[0.86rem] text-[color:var(--rz-gold)]">✦ {t('gild.newCard', { n: found })}</p>
      ) : item && item.count >= 2 ? (
        <p className="text-center text-[0.86rem] text-haze-300">{t('gild.again', { n: item.count })}</p>
      ) : null}
      <button
        type="button"
        onClick={share}
        disabled={busy}
        className="btn-ghost mx-auto rounded-full px-5 py-2.5 text-[0.88rem] disabled:opacity-50"
      >
        ↗ {t('share.card')}
      </button>
    </div>
  )
}

export function TarotReader({ onBack, onUpgrade, onOpenRunes }: TarotReaderProps) {
  const t = useT()
  const profile = useAppStore((s) => s.profile)
  const drawnDay = useAppStore((s) => s.tarotDrawnDay)
  const runeDrawnDay = useAppStore((s) => s.runeDrawnDay)
  const markTarotDrawn = useAppStore((s) => s.markTarotDrawn)
  const { isPro } = useEntitlements()
  const dailyRune = useMemo(
    () => drawRunes(layoutOf('one'), runeDailySeed(profile)).runes[0],
    [profile],
  )

  const today = localDayKey()
  const daily = useMemo(
    () => drawReading(spreadOf('one'), dailySeed(profile)),
    [profile],
  )

  const slotRef = useRef<HTMLDivElement>(null)
  const [view, setView] = useState<View>('daily')
  const [dailyUp, setDailyUp] = useState(drawnDay === today)

  const [spread, setSpread] = useState<Spread>(SPREADS[1])
  const [reading, setReading] = useState<TarotReading | null>(null)
  const [flipped, setFlipped] = useState<Set<number>>(new Set())
  const [shuffling, setShuffling] = useState(false)

  const [question, setQuestion] = useState('')
  const [oracle, setOracle] = useState<{ q: string; card: DrawnCard } | null>(null)
  const [oracleUp, setOracleUp] = useState(false)

  useEffect(() => {
    if (!shuffling) return
    const id = window.setTimeout(() => setShuffling(false), 1200)
    return () => window.clearTimeout(id)
  }, [shuffling])

  const synthesis = useMemo(
    () => (reading && spread.key !== 'one' ? spreadReading(reading, t) : null),
    [reading, spread.key, t],
  )

  const startReading = (s: Spread) => {
    setSpread(s)
    setReading(drawReading(s, freshSeed()))
    setFlipped(new Set())
    setShuffling(true)
    setView('table')
  }

  const consultOracle = () => {
    const q = question.trim()
    if (q.length < 8) return
    setOracle({ q, card: drawOracle(q, profile) })
    setOracleUp(false)
  }

  const flip = (i: number) =>
    setFlipped((prev) => {
      const next = new Set(prev)
      next.add(i)
      return next
    })

  const posFor = (s: Spread, i: number): { label: string; prompt: string } =>
    spreadPosition(s.key, s.positions[i]?.key ?? '', t)

  /* ------------------------------------------------------------- daily */
  if (view === 'daily') {
    const d = daily.cards[0]
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
        {onBack && <BackButton onClick={onBack} />}

        <div className="relative">
          <div
            aria-hidden
            className="pointer-events-none absolute -inset-x-4 -inset-y-6 -z-10 overflow-hidden [mask-image:radial-gradient(ellipse_at_center,black_35%,transparent_72%)]"
          >
            <img
              src={artWaveMesh}
              alt=""
              className="absolute -left-[30%] -top-[30%] w-[160%] max-w-none opacity-55 mix-blend-screen"
            />
            <span
              className="absolute start-[10%] top-[10%] h-36 w-36 rounded-full opacity-35 blur-3xl"
              style={{ background: 'var(--rz-gold)' }}
            />
          </div>
          <header className="animate-bloom-in px-1 pb-2">
            <p className="eyebrow-hue">{t('tr.eyebrow')}</p>
            <h1 className="mt-2 font-serif text-[1.9rem] leading-[1.1] text-gilded">
              {t('tr.dailyTitle')}
            </h1>
            <p className="mt-1.5 text-[0.95rem] text-haze-300">
              {profile ? t('tr.dailyBlurbChart') : t('tr.dailyBlurbPlain')}
            </p>
          </header>

          <div
            ref={slotRef}
            className="relative mx-auto w-[210px] rounded-[17px]"
            style={dailyUp && isGildedDraw(today, d.card.id) ? { boxShadow: '0 0 0 2px var(--rz-gold), 0 0 34px -4px rgba(232,194,116,0.7)' } : undefined}
          >
            <span
              aria-hidden
              className="animate-pulse-glow pointer-events-none absolute left-1/2 top-1/2 h-56 w-56 -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
              style={{ background: 'var(--rz-gold)', opacity: 0.22 }}
            />
            <CardSlot
              drawn={d}
              faceUp={dailyUp}
              t={t}
              onFlip={() => {
                setDailyUp(true)
                markTarotDrawn(d.card.id)
              }}
            />
          </div>
        </div>

        {dailyUp ? (
          <>
            <DrawMoment drawn={d} slot={slotRef} onUpgrade={onUpgrade} t={t} />
            <Interpretation drawn={d} t={t} />
          </>
        ) : (
          <p className="text-center text-sm text-haze-400">{t('tr.tapTurn')}</p>
        )}

        {onOpenRunes && (
          <FeatureRow
            art={artRuneStone}
            index={0}
            title={t('dash.dailyRune')}
            sub={
              runeDrawnDay === today
                ? runeMeta(dailyRune.key).name +
                  ' · ' +
                  runeText(dailyRune.key, dailyRune.merkstave, t).keywords[0]
                : t('dash.runeNew')
            }
            onClick={onOpenRunes}
          />
        )}

        <FeatureRow
          art={artTarotSpread}
          index={1}
          title={t('tr.drawSpread')}
          sub={t('tr.drawSpreadSub')}
          onClick={() => setView('choose')}
        />

        <FeatureRow
          art={artOracle}
          index={2}
          title={t('tr.askOracle')}
          sub={t('tr.askOracleSub')}
          locked={!isPro}
          onClick={() =>
            isPro ? setView('oracle') : onUpgrade?.(t('tr.reasonOracle'))
          }
        />
      </div>
    )
  }

  /* ------------------------------------------------------------ oracle */
  if (view === 'oracle') {
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
        <BackButton
          onClick={() => {
            setView('daily')
            setOracle(null)
          }}
        />

        <header className="px-1">
          <p className="eyebrow-hue">{t('tr.oracleEyebrow')}</p>
          <h1 className="mt-1 font-serif text-[1.9rem] leading-[1.1] text-gilded">
            {t('tr.askOracle')}
          </h1>
          <p className="mt-1 text-sm text-haze-300">{t('tr.oracleBlurb')}</p>
        </header>

        <textarea
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          rows={3}
          placeholder={t('tr.oraclePlaceholder')}
          className="w-full resize-none rounded-2xl border border-white/12 bg-midnight-950/60 p-4 text-sm text-white outline-none transition focus:border-white/30"
        />

        <button
          type="button"
          onClick={consultOracle}
          disabled={question.trim().length < 8}
          className={`rounded-[0.9rem] px-4 py-3.5 text-sm uppercase ${
            question.trim().length < 8 ? 'btn-ghost opacity-55' : 'btn-primary'
          }`}
        >
          {oracle ? t('tr.askAgain') : t('tr.consult')}
        </button>

        {oracle && (
          <>
            <div className="mx-auto mt-1 w-[210px]">
              <button
                type="button"
                onClick={() => setOracleUp(true)}
                disabled={oracleUp}
                className="tf-scene block w-full"
                aria-label={
                  oracleUp
                    ? cardText(oracle.card.card, t).name
                    : t('tr.turnTheCard')
                }
              >
                <div
                  className={`tf-card aspect-[200/340] ${oracleUp ? 'is-face' : ''}`}
                >
                  <div className="tf-side">
                    <TarotCardBack className="h-full w-full drop-shadow-[0_10px_30px_rgba(0,0,0,0.5)]" />
                  </div>
                  <div className="tf-side tf-side-face">
                    <TarotCardFace
                      card={oracle.card.card}
                      reversed={oracle.card.reversed}
                      className="h-full w-full drop-shadow-[0_10px_30px_rgba(0,0,0,0.5)]"
                    />
                  </div>
                </div>
              </button>
            </div>

            {oracleUp ? (
              <OracleResult q={oracle.q} card={oracle.card} t={t} />
            ) : (
              <p className="text-center text-sm text-haze-400">
                {t('tr.tapTurn')}
              </p>
            )}
          </>
        )}
      </div>
    )
  }

  /* ------------------------------------------------------------ choose */
  if (view === 'choose') {
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
        <BackButton onClick={() => setView('daily')} />

        <header className="px-1">
          <p className="eyebrow-hue">{t('tr.eyebrow')}</p>
          <h1 className="mt-1 font-serif text-[1.9rem] leading-[1.1] text-gilded">
            {t('tr.chooseTitle')}
          </h1>
          <p className="mt-1 text-sm text-haze-300">{t('tr.chooseBlurb')}</p>
        </header>

        <div className="flex flex-col gap-3">
          {SPREADS.map((s) => {
            const unlocked = spreadUnlocked(s.key, isPro)
            return (
              <button
                key={s.key}
                type="button"
                onClick={() =>
                  unlocked
                    ? startReading(s)
                    : onUpgrade?.(t('tr.reasonSpreads'))
                }
                className={`glass-panel p-4 text-start active:scale-[0.99] ${
                  unlocked ? '' : 'opacity-60'
                }`}
              >
                <div className="flex items-center gap-2">
                  <h2 className="font-serif text-lg text-white">
                    {spreadName(s.key, t)}
                  </h2>
                  {unlocked ? (
                    <span className="ms-auto text-xs tabular-nums text-haze-400">
                      {s.positions.length === 1
                        ? t('tr.cardCount.one')
                        : t('tr.cardCount.many', { n: s.positions.length })}
                    </span>
                  ) : (
                    <LockIcon className="ms-auto h-4 w-4 shrink-0 text-haze-400" />
                  )}
                </div>
                <p className="mt-1 text-sm text-haze-300">
                  {spreadBlurb(s.key, t)}
                </p>
              </button>
            )
          })}
        </div>
        {!isPro && (
          <p className="px-1 text-[11px] text-haze-500">{t('tr.freeNote')}</p>
        )}
      </div>
    )
  }

  /* ------------------------------------------------------------- table */
  const cards = reading?.cards ?? []
  const allFlipped = flipped.size >= cards.length && cards.length > 0
  const layout =
    spread.key === 'one'
      ? 'mx-auto w-[210px]'
      : spread.key === 'three'
        ? 'grid grid-cols-3 gap-2'
        : 'grid grid-cols-2 gap-3'

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
      <BackButton onClick={() => setView('choose')} />

      <header className="px-1">
        <p className="eyebrow-hue">
          {t('tr.spreadEyebrow', { spread: spreadName(spread.key, t) })}
        </p>
        <h1 className="mt-1 font-serif text-[1.9rem] leading-[1.1] text-gilded">
          {shuffling
            ? t('tr.shuffling')
            : allFlipped
              ? t('tr.theReading')
              : t('tr.turnEach')}
        </h1>
      </header>

      {shuffling ? (
        <div className="flex h-[280px] items-center justify-center">
          <div className="relative h-[210px] w-[124px]">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="absolute inset-0 animate-card-shuffle"
                style={{ animationDelay: `${i * 0.12}s` }}
              >
                <TarotCardBack className="h-full w-full" />
              </div>
            ))}
          </div>
        </div>
      ) : (
        <>
          <div className={layout}>
            {cards.map((d, i) => (
              <div key={`${d.card.id}-${i}`} className="flex flex-col gap-1">
                {spread.key !== 'one' && (
                  <p className="text-center text-[10px] uppercase tracking-[0.1em] text-haze-500">
                    {posFor(spread, i).label}
                  </p>
                )}
                <CardSlot
                  drawn={d}
                  faceUp={flipped.has(i)}
                  onFlip={() => flip(i)}
                  t={t}
                />
              </div>
            ))}
          </div>

          {!allFlipped && (
            <p className="text-center text-sm text-haze-400">
              {t('tr.turnedOf', { done: flipped.size, total: cards.length })}
            </p>
          )}

          <div className="flex flex-col gap-3">
            {cards.map((d, i) =>
              flipped.has(i) ? (
                <Interpretation
                  key={`int-${d.card.id}-${i}`}
                  position={spread.key === 'one' ? undefined : posFor(spread, i)}
                  drawn={d}
                  t={t}
                />
              ) : null,
            )}
          </div>

          {allFlipped && synthesis && (
            <article className="glass-panel glass-panel-active animate-rise-in flex flex-col gap-2 p-4">
              <p className="eyebrow-hue">{t('sp.reading.heading')}</p>
              <p className="text-sm leading-relaxed text-haze-100">
                {synthesis.throughline}
              </p>
              {synthesis.arc && (
                <p className="text-sm leading-relaxed text-haze-200">
                  {synthesis.arc}
                </p>
              )}
              {synthesis.crossNote && (
                <p className="text-sm leading-relaxed text-haze-200">
                  {synthesis.crossNote}
                </p>
              )}
            </article>
          )}

          {allFlipped && (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setView('choose')}
                className="btn-gold min-h-12 flex-1 px-4 py-3 text-sm font-semibold active:scale-[0.98]"
              >
                {t('tr.newSpread')}
              </button>
              <button
                type="button"
                onClick={() => (onBack ? onBack() : setView('daily'))}
                className="rounded-2xl border border-white/15 bg-white/5 px-4 py-3 text-sm font-semibold uppercase tracking-[0.14em] text-haze-200"
              >
                {t('tr.done')}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
