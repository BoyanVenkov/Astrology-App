import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { CABINET_CRYSTALS } from '../data/esoteric'
import { BADGES, BADGE_GROUPS, mercuryRetrogradeNow, type BadgeDef } from '../lib/badges'
import { useBadges } from '../lib/useBadges'
import { crystalDesc, crystalName } from '../lib/crystals'
import { useLocaleTag, useT, type TFn } from '../lib/i18n'
import type { MessageKey } from '../lib/locales/en'
import { popOverlay, pushOverlay } from '../lib/overlayLock'
import { useEntitlements } from '../lib/premium'
import { CHAKRA_ORDER, chakraColor } from '../lib/resonanceData'
import { RUNES, RUNE_KEYS, runeText, type RuneKey } from '../lib/runes'
import { TAROT_DECK, cardText, type Arcana, type TarotCard } from '../lib/tarot'
import { useAppStore } from '../store/useAppStore'
import type { CollectedItem, Crystal } from '../types/resonance'
import { LockIcon } from './icons'
import { RuneGlyph } from './RuneGlyph'
import { Screen } from './Screen'
import { TarotCardBack, TarotCardFace } from './TarotCard'
import { CARD_BACKS, cardBackUnlocked } from '../lib/cardBacks'
import { shareBadge } from '../lib/shareCards'
import { GemArt } from './ui'
import stoneArt from '../assets/art/rune-stone-blank.webp'

/**
 * The four collections (v23): Your Deck, the Rune Bag, the Crystal Cabinet
 * and the badge cabinet. Everything shown was really found through the daily
 * draws (recorded since v21), so they open already part-full.
 *
 * Built for smooth scrolling on phones: no looping animation, no live blur,
 * and each shelf skips layout and paint while it is off screen.
 */

const OFFSCREEN = (h: number): CSSProperties => ({
  contentVisibility: 'auto',
  containIntrinsicSize: `auto ${h}px`,
})

const GOLD_BAR = 'linear-gradient(90deg, var(--rz-gold), var(--rz-gold-hi))'

function useDay() {
  const tag = useLocaleTag()
  return (day: string) =>
    new Date(`${day}T12:00:00`).toLocaleDateString(tag, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
}

function Meter({ value, total, className = '' }: { value: number; total: number; className?: string }) {
  const pct = total ? Math.round((value / total) * 100) : 0
  return (
    <div className={`h-1.5 overflow-hidden rounded-full bg-white/[0.08] ${className}`}>
      <div className="h-full rounded-full" style={{ width: `${pct}%`, background: GOLD_BAR }} />
    </div>
  )
}

function Shelf({
  title,
  count,
  total,
  accent,
  height,
  children,
}: {
  title: string
  count: number
  total: number
  accent?: string
  height: number
  children: ReactNode
}) {
  return (
    <section className="glass-panel p-4" style={OFFSCREEN(height)}>
      <header className="flex items-center gap-2.5 px-1">
        {accent && (
          <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: accent }} />
        )}
        <h3 className="flex-1 font-serif text-[1.2rem] leading-tight text-[color:var(--rz-ivory)]">{title}</h3>
        <span className="data text-[0.82rem] text-haze-300">
          {count}/{total}
        </span>
      </header>
      <Meter value={count} total={total} className="mx-1 mt-2.5" />
      {children}
    </section>
  )
}

/**
 * A bottom sheet for one item; locks the tab bar while open. Portalled to
 * <body>: the screen it opens from animates in with a transform, which would
 * otherwise trap a `position: fixed` sheet inside it.
 */
function DetailSheet({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  const t = useT()
  useEffect(() => {
    pushOverlay()
    return () => popOverlay()
  }, [])
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[60] flex flex-col justify-end bg-midnight-void/80 sm:justify-center sm:p-6"
      onClick={onClose}
    >
      <div
        className="animate-bloom-in mx-auto max-h-[92dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-t-[30px] border-t px-6 pb-6 pt-7 sm:rounded-b-[30px] sm:border"
        onClick={(e) => e.stopPropagation()}
        style={{
          background:
            'radial-gradient(120% 60% at 50% 0%, rgba(232,194,116,0.12), transparent 60%), linear-gradient(180deg, #0d1028 0%, #05070f 100%)',
          borderColor: 'rgba(232,194,116,0.3)',
          paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))',
        }}
      >
        {children}
        <button type="button" onClick={onClose} className="btn-ghost mt-3 w-full rounded-full px-6 py-3 text-[0.95rem]">
          {t('col.close')}
        </button>
      </div>
    </div>,
    document.body,
  )
}

function SheetTitle({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="mt-4 text-center">
      <h2 className="font-serif text-[1.7rem] leading-tight text-gilded">{title}</h2>
      {sub && <p className="mt-1 text-[0.85rem] text-haze-300">{sub}</p>}
    </div>
  )
}

function FoundLine({ item }: { item: CollectedItem }) {
  const t = useT()
  const day = useDay()
  return (
    <p className="mt-3 text-center text-[0.82rem] text-haze-300">
      {t('col.firstFound', { date: day(item.first) })} · {t('col.foundN', { n: item.count })}
    </p>
  )
}

function Passage({ label, text }: { label: string; text: string }) {
  return (
    <div className="mt-5">
      <p className="text-[0.8rem] font-semibold text-[color:var(--rz-lilac)]">{label}</p>
      <p className="mt-1 text-[0.95rem] leading-relaxed text-haze-100">{text}</p>
    </div>
  )
}

function LockRow({ label, onClick }: { label: string; onClick: () => void }) {
  const t = useT()
  return (
    <button
      type="button"
      onClick={onClick}
      className="mt-5 flex w-full items-center gap-3 rounded-2xl border border-[rgba(232,194,116,0.3)] bg-[rgba(232,194,116,0.06)] px-4 py-3.5 text-start"
    >
      <LockIcon className="h-4 w-4 shrink-0 text-[color:var(--rz-gold)]" />
      <span className="flex-1 text-[0.92rem] text-[color:var(--rz-ivory)]">{label}</span>
      <span className="rounded-full bg-[var(--rz-gold)] px-2.5 py-0.5 text-[0.72rem] font-bold text-[#1a1206]">
        {t('badge.pro')}
      </span>
    </button>
  )
}

function Keywords({ words }: { words: string[] }) {
  if (!words.length) return null
  return (
    <ul className="mt-3 flex flex-wrap justify-center gap-1.5">
      {words.map((w) => (
        <li key={w} className="rounded-full border border-white/10 px-2.5 py-1 text-[0.78rem] text-haze-200">
          {w}
        </li>
      ))}
    </ul>
  )
}

/* ================================================================== deck */

const ARCANA: Arcana[] = ['major', 'wands', 'cups', 'swords', 'pentacles']

const ROMAN = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV',
  'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI']

const slotLabel = (c: TarotCard) => (c.arcana === 'major' ? ROMAN[c.rank] : String(c.rank))

/** The gold ring a gilded card wears in the grid and in its sheet. */
const GILDED_RING = '0 0 0 1.5px var(--rz-gold), 0 0 16px -2px rgba(232,194,116,0.65)'

function CardCell({ card, item, onOpen }: { card: TarotCard; item?: CollectedItem; onOpen: () => void }) {
  const t = useT()
  if (!item)
    return (
      <button
        type="button"
        onClick={onOpen}
        aria-label={t('col.notFound')}
        className="grid aspect-[200/340] w-full place-items-center rounded-[7px] border border-dashed border-white/[0.13] bg-white/[0.02]"
      >
        <span className="font-serif text-[0.95rem] text-haze-500">{slotLabel(card)}</span>
      </button>
    )
  return (
    <button type="button" onClick={onOpen} className="card-press relative block w-full">
      <span className="block rounded-[7px]" style={item.gilded ? { boxShadow: GILDED_RING } : undefined}>
        <TarotCardFace card={card} className="block h-auto w-full" />
      </span>
      {item.gilded && (
        <span
          aria-hidden
          className="absolute -right-1 -top-1 grid h-[1.1rem] w-[1.1rem] place-items-center rounded-full text-[0.62rem] text-[#1a1206]"
          style={{ background: 'linear-gradient(180deg, var(--rz-gold-hi), var(--rz-gold))' }}
        >
          ✦
        </span>
      )}
    </button>
  )
}

function CardSheet({
  card,
  item,
  isPro,
  onClose,
  onUpgrade,
  onDraw,
}: {
  card: TarotCard
  item?: CollectedItem
  isPro: boolean
  onClose: () => void
  onUpgrade: (reason?: string) => void
  onDraw: () => void
}) {
  const t = useT()
  const day = useDay()
  const text = cardText(card, t)
  return (
    <DetailSheet onClose={onClose}>
      {item ? (
        <>
          <span
            className="mx-auto block w-36 rounded-[12px]"
            style={item.gilded ? { boxShadow: GILDED_RING } : undefined}
          >
            <TarotCardFace card={card} className="block h-auto w-full" />
          </span>
          <SheetTitle title={text.name} sub={t(`col.suit.${card.arcana}` as MessageKey)} />
          <Keywords words={text.keywords} />
          <FoundLine item={item} />
          {item.gilded && (
            <p className="mt-1 text-center text-[0.82rem] font-semibold text-[color:var(--rz-gold)]">
              ✦ {t('col.gildedOn', { date: day(item.gilded) })}
            </p>
          )}
          <Passage label={t('col.upright')} text={text.upright} />
          {isPro ? (
            <Passage label={t('col.reversed')} text={text.reversed} />
          ) : (
            <LockRow label={t('col.lockReversed')} onClick={() => onUpgrade(t('col.lockReversed'))} />
          )}
        </>
      ) : (
        <>
          <div className="mx-auto grid aspect-[200/340] w-32 place-items-center rounded-[12px] border border-dashed border-white/15 bg-white/[0.02]">
            <span className="font-serif text-2xl text-haze-500">{slotLabel(card)}</span>
          </div>
          <SheetTitle title={t('col.notFound')} sub={t(`col.suit.${card.arcana}` as MessageKey)} />
          <p className="mx-auto mt-3 max-w-[32ch] text-center text-[0.92rem] leading-relaxed text-haze-200">
            {t('col.notFoundCard')}
          </p>
          <button
            type="button"
            onClick={() => {
              onClose()
              onDraw()
            }}
            className="btn-primary mt-5 w-full px-6 py-3.5 text-[0.95rem]"
          >
            {t('col.drawToday')}
          </button>
        </>
      )}
    </DetailSheet>
  )
}

function GildPanel({ isPro, gilded, onUpgrade }: { isPro: boolean; gilded: number; onUpgrade: (r?: string) => void }) {
  const t = useT()
  return (
    <section className="glass-panel glass-panel-active flex items-center gap-4 p-4">
      <span
        aria-hidden
        className="grid h-12 w-12 shrink-0 place-items-center rounded-full font-serif text-xl text-[#1a1206]"
        style={{ background: 'linear-gradient(180deg, var(--rz-gold-hi), var(--rz-gold))' }}
      >
        ✦
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-serif text-[1.15rem] leading-tight text-gilded">
          {t('col.gildTitle')}
          {isPro && gilded > 0 && (
            <span className="data ms-2 text-[0.85rem] text-[color:var(--rz-gold)]">{t('col.gildedN', { n: gilded })}</span>
          )}
        </p>
        <p className="mt-1 text-[0.84rem] leading-snug text-haze-300">{t(isPro ? 'col.gildPro' : 'col.gildFree')}</p>
        {!isPro && (
          <button
            type="button"
            onClick={() => onUpgrade(t('col.gildTitle'))}
            className="mt-2.5 text-[0.86rem] font-semibold text-[color:var(--rz-gold)]"
          >
            {t('col.gildCta')} →
          </button>
        )}
      </div>
    </section>
  )
}

/** Card backs: classic, one per sky badge, gilded for Pro. Tap an unlocked one to use it. */
function CardBackPicker({ onUpgrade }: { onUpgrade: (r?: string) => void }) {
  const t = useT()
  const { isPro } = useEntitlements()
  const badges = useAppStore((s) => s.progress.badges ?? {})
  const chosen = useAppStore((s) => s.extras.cardBack) ?? 'classic'
  const patch = useAppStore((s) => s.patchExtras)
  return (
    <section className="glass-panel p-4" style={OFFSCREEN(260)}>
      <h3 className="px-1 font-serif text-[1.2rem] text-[color:var(--rz-ivory)]">{t('cb.title')}</h3>
      <p className="mt-0.5 px-1 text-[0.8rem] text-haze-400">{t('cb.sub')}</p>
      <ul className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-6">
        {CARD_BACKS.map((b) => {
          const open = cardBackUnlocked(b, badges, isPro)
          const on = open && chosen === b.id
          return (
            <li key={b.id}>
              <button
                type="button"
                onClick={() =>
                  open
                    ? patch((e) => ({ ...e, cardBack: b.id === 'classic' ? null : b.id }))
                    : b.pro
                      ? onUpgrade(t('cb.gilded'))
                      : undefined
                }
                className="card-press flex w-full flex-col items-center gap-1.5 text-center"
              >
                <span className="relative block w-full rounded-[9px]" style={on ? { boxShadow: GILDED_RING } : undefined}>
                  <TarotCardBack variant={b.id} className={`block h-auto w-full ${open ? '' : 'opacity-30 grayscale'}`} />
                  {!open && (
                    <span className="absolute inset-0 grid place-items-center">
                      <LockIcon className="h-5 w-5 text-[color:var(--rz-gold)]" />
                    </span>
                  )}
                </span>
                <span className={`text-[0.76rem] leading-tight ${open ? 'text-haze-100' : 'text-haze-500'}`}>
                  {t(`cb.${b.id}` as MessageKey)}
                </span>
                <span className="text-[0.68rem] leading-tight text-haze-500">
                  {on
                    ? t('cb.wearing')
                    : open
                      ? '\u00a0'
                      : b.pro
                        ? t('cb.lockPro')
                        : t('cb.lockBadge', { badge: t(`badge.${b.badge}.n` as MessageKey) })}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export function DeckScreen({
  onBack,
  onUpgrade,
  onDraw,
}: {
  onBack: () => void
  onUpgrade: (reason?: string) => void
  onDraw: () => void
}) {
  const t = useT()
  const { isPro } = useEntitlements()
  const tarot = useAppStore((s) => s.collection.tarot)
  const [open, setOpen] = useState<TarotCard | null>(null)
  const found = TAROT_DECK.filter((c) => tarot[c.id]).length
  const gilded = TAROT_DECK.filter((c) => tarot[c.id]?.gilded).length

  return (
    <Screen
      eyebrow={t('col.eyebrow')}
      title={t('col.deck')}
      subtitle={t('col.deckSub', { n: found, total: TAROT_DECK.length })}
      onBack={onBack}
    >
      <GildPanel isPro={isPro} gilded={gilded} onUpgrade={onUpgrade} />
      {ARCANA.map((a) => {
        const cards = TAROT_DECK.filter((c) => c.arcana === a)
        return (
          <Shelf
            key={a}
            title={t(`col.suit.${a}` as MessageKey)}
            count={cards.filter((c) => tarot[c.id]).length}
            total={cards.length}
            height={a === 'major' ? 760 : 520}
          >
            <ul className="mt-4 grid grid-cols-4 gap-2.5 sm:grid-cols-6">
              {cards.map((c) => (
                <li key={c.id}>
                  <CardCell card={c} item={tarot[c.id]} onOpen={() => setOpen(c)} />
                </li>
              ))}
            </ul>
          </Shelf>
        )
      })}
      <CardBackPicker onUpgrade={onUpgrade} />
      {open && (
        <CardSheet
          card={open}
          item={tarot[open.id]}
          isPro={isPro}
          onClose={() => setOpen(null)}
          onUpgrade={onUpgrade}
          onDraw={onDraw}
        />
      )}
    </Screen>
  )
}

/* ============================================================== rune bag */

const CARVED: CSSProperties = {
  color: '#e9c873',
  filter: 'drop-shadow(0 -1px 0 rgba(0,0,0,0.85)) drop-shadow(0 0 6px rgba(233,200,115,0.4))',
}

function RuneTile({ rune, found, onOpen }: { rune: RuneKey; found: boolean; onOpen: () => void }) {
  return (
    <button type="button" onClick={onOpen} className="card-press flex w-full flex-col items-center gap-1">
      <span className="relative grid aspect-[12/11] w-full place-items-center">
        {found ? (
          <img src={stoneArt} alt="" aria-hidden className="absolute inset-0 h-full w-full object-contain" />
        ) : (
          <span aria-hidden className="absolute inset-[10%] rounded-[45%] border border-dashed border-white/[0.13]" />
        )}
        <RuneGlyph
          runeKey={rune}
          className="relative h-[42%] w-auto"
          style={found ? CARVED : { color: 'rgba(255,255,255,0.14)' }}
          strokeWidth={2.6}
        />
      </span>
      <span className={`text-[0.78rem] ${found ? 'text-haze-100' : 'text-haze-500'}`}>{RUNES[rune].name}</span>
    </button>
  )
}

export function RuneBagScreen({
  onBack,
  onUpgrade,
  onCast,
}: {
  onBack: () => void
  onUpgrade: (reason?: string) => void
  onCast: () => void
}) {
  const t = useT()
  const { isPro } = useEntitlements()
  const bag = useAppStore((s) => s.collection.rune)
  const [open, setOpen] = useState<RuneKey | null>(null)
  const found = RUNE_KEYS.filter((k) => bag[k]).length
  const aettir = [RUNE_KEYS.slice(0, 8), RUNE_KEYS.slice(8, 16), RUNE_KEYS.slice(16)]

  return (
    <Screen
      eyebrow={t('col.eyebrow')}
      title={t('col.runeBag')}
      subtitle={t('col.runeSub', { n: found, total: RUNE_KEYS.length })}
      onBack={onBack}
    >
      <section className="glass-panel p-4">
        <Meter value={found} total={RUNE_KEYS.length} className="mx-1" />
        {aettir.map((row, i) => (
          <ul key={i} className="mt-4 grid grid-cols-4 gap-x-2.5 gap-y-3 sm:grid-cols-8">
            {row.map((k) => (
              <li key={k}>
                <RuneTile rune={k} found={!!bag[k]} onOpen={() => setOpen(k)} />
              </li>
            ))}
          </ul>
        ))}
      </section>
      {open && (
        <RuneSheet
          rune={open}
          item={bag[open]}
          isPro={isPro}
          onClose={() => setOpen(null)}
          onUpgrade={onUpgrade}
          onCast={onCast}
          t={t}
        />
      )}
    </Screen>
  )
}

function RuneSheet({
  rune,
  item,
  isPro,
  onClose,
  onUpgrade,
  onCast,
  t,
}: {
  rune: RuneKey
  item?: CollectedItem
  isPro: boolean
  onClose: () => void
  onUpgrade: (reason?: string) => void
  onCast: () => void
  t: TFn
}) {
  const up = runeText(rune, false, t)
  const merk = RUNES[rune].reversible ? runeText(rune, true, t) : null
  return (
    <DetailSheet onClose={onClose}>
      <div className="relative mx-auto grid aspect-[12/11] w-36 place-items-center">
        {item && <img src={stoneArt} alt="" aria-hidden className="absolute inset-0 h-full w-full object-contain" />}
        <RuneGlyph
          runeKey={rune}
          className="relative h-[44%] w-auto"
          style={item ? CARVED : { color: 'rgba(255,255,255,0.2)' }}
          strokeWidth={2.6}
        />
      </div>
      {item ? (
        <>
          <SheetTitle title={up.name} sub={up.meaning} />
          <Keywords words={up.keywords} />
          <FoundLine item={item} />
          <Passage label={t('col.upright')} text={up.body} />
          {merk &&
            (isPro ? (
              <Passage label={t('col.merkstave')} text={merk.body} />
            ) : (
              <LockRow label={t('col.lockMerk')} onClick={() => onUpgrade(t('col.lockMerk'))} />
            ))}
        </>
      ) : (
        <>
          <SheetTitle title={RUNES[rune].name} sub={t('col.notFound')} />
          <p className="mx-auto mt-3 max-w-[32ch] text-center text-[0.92rem] leading-relaxed text-haze-200">
            {t('col.notFoundRune')}
          </p>
          <button
            type="button"
            onClick={() => {
              onClose()
              onCast()
            }}
            className="btn-primary mt-5 w-full px-6 py-3.5 text-[0.95rem]"
          >
            {t('col.castToday')}
          </button>
        </>
      )}
    </DetailSheet>
  )
}

/* ======================================================= crystal cabinet */

export function CrystalCabinet({ onBack }: { onBack: () => void }) {
  const t = useT()
  const cabinet = useAppStore((s) => s.collection.crystal)
  const [open, setOpen] = useState<Crystal | null>(null)
  const found = CABINET_CRYSTALS.filter((c) => cabinet[c.name]).length

  return (
    <Screen
      eyebrow={t('col.eyebrow')}
      title={t('col.cabinet')}
      subtitle={t('col.cabinetSub', { n: found, total: CABINET_CRYSTALS.length })}
      onBack={onBack}
    >
      {CHAKRA_ORDER.map((ch) => {
        const stones = CABINET_CRYSTALS.filter((c) => c.chakra === ch)
        if (!stones.length) return null
        return (
          <Shelf
            key={ch}
            title={t(`chakra.${ch}` as MessageKey)}
            accent={chakraColor(ch)}
            count={stones.filter((c) => cabinet[c.name]).length}
            total={stones.length}
            height={230}
          >
            <ul className="mt-4 grid grid-cols-4 gap-2.5 sm:grid-cols-6">
              {stones.map((c) => {
                const have = !!cabinet[c.name]
                return (
                  <li key={c.name}>
                    <button
                      type="button"
                      onClick={() => setOpen(c)}
                      className="card-press flex w-full flex-col items-center gap-1 text-center"
                    >
                      <GemArt name={c.name} color={c.color} silhouette={!have} className="h-14 w-14" />
                      <span className={`line-clamp-2 text-[0.74rem] leading-tight ${have ? 'text-haze-100' : 'text-haze-500'}`}>
                        {have ? crystalName(c.name, t) : '?'}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </Shelf>
        )
      })}
      {open && (
        <DetailSheet onClose={() => setOpen(null)}>
          <GemArt
            name={open.name}
            color={open.color}
            silhouette={!cabinet[open.name]}
            className="mx-auto block h-28 w-28"
          />
          {cabinet[open.name] ? (
            <>
              <SheetTitle title={crystalName(open.name, t)} sub={t(`chakra.${open.chakra}` as MessageKey)} />
              <FoundLine item={cabinet[open.name]} />
              <Passage label={t('col.cabinet')} text={crystalDesc(open, t)} />
            </>
          ) : (
            <>
              <SheetTitle title={t('col.notFound')} sub={t(`chakra.${open.chakra}` as MessageKey)} />
              <p className="mx-auto mt-3 max-w-[32ch] text-center text-[0.92rem] leading-relaxed text-haze-200">
                {t('col.notFoundStone')}
              </p>
            </>
          )}
        </DetailSheet>
      )}
    </Screen>
  )
}

/* ========================================================= badge cabinet */

export function Medallion({ badge, earned, size = 64 }: { badge: BadgeDef; earned: boolean; size?: number }) {
  const ring = earned
    ? {
        background: 'radial-gradient(circle at 50% 35%, #2a2350 0%, #0d1028 70%)',
        boxShadow: '0 0 0 2px var(--rz-gold), 0 0 0 4px rgba(232,194,116,0.18), 0 8px 20px -8px rgba(232,194,116,0.5)',
      }
    : { background: 'rgba(255,255,255,0.025)', boxShadow: 'inset 0 0 0 1.5px rgba(255,255,255,0.13)' }
  const ink = earned ? 'var(--rz-gold-hi)' : 'rgba(255,255,255,0.22)'
  const long = badge.mark.length > 2
  return (
    <span
      aria-hidden
      className="grid shrink-0 place-items-center rounded-full"
      style={{ width: size, height: size, ...ring }}
    >
      {badge.rune ? (
        <RuneGlyph runeKey={badge.rune} className="h-[42%] w-auto" style={{ color: ink }} strokeWidth={2.6} />
      ) : (
        <span
          className="font-serif leading-none"
          style={{ color: ink, fontSize: size * (long ? 0.26 : 0.38) }}
        >
          {badge.mark}
        </span>
      )}
    </span>
  )
}

export function BadgeCabinet({ onBack, onUpgrade }: { onBack: () => void; onUpgrade: (reason?: string) => void }) {
  const t = useT()
  const day = useDay()
  const { isPro } = useEntitlements()
  const { have, met } = useBadges()
  const [open, setOpen] = useState<BadgeDef | null>(null)
  const earned = BADGES.filter((b) => have[b.id]).length
  const rxNow = useMemo(() => mercuryRetrogradeNow(), [])

  return (
    <Screen
      eyebrow={t('col.eyebrow')}
      title={t('col.badges')}
      subtitle={t('col.badgesSub', { n: earned, total: BADGES.length })}
      onBack={onBack}
    >
      {BADGE_GROUPS.map((g) => {
        const list = BADGES.filter((b) => b.group === g)
        return (
          <Shelf
            key={g}
            title={t(`badge.group.${g}` as MessageKey)}
            count={list.filter((b) => have[b.id]).length}
            total={list.length}
            height={list.length > 6 ? 520 : 300}
          >
            {g === 'sky' && (
              <p className="mt-2.5 px-1 text-[0.8rem] leading-snug text-haze-400">
                {rxNow && !have['merc-rx'] ? `☿ ${t('badge.inRx')} ` : ''}
                {t('badge.skyNote')}
              </p>
            )}
            <ul className="mt-4 grid grid-cols-3 gap-x-2 gap-y-4 sm:grid-cols-6">
              {list.map((b) => {
                const got = !!have[b.id]
                const p = met[b.id]
                return (
                  <li key={b.id}>
                    <button
                      type="button"
                      onClick={() => setOpen(b)}
                      className="card-press flex w-full flex-col items-center gap-1.5 text-center"
                    >
                      <span className="relative">
                        <Medallion badge={b} earned={got} />
                        {b.pro && !isPro && !got && (
                          <LockIcon className="absolute -bottom-0.5 -right-0.5 h-4 w-4 text-[color:var(--rz-gold)]" />
                        )}
                      </span>
                      <span
                        className={`line-clamp-3 text-[0.76rem] leading-tight ${got ? 'text-[color:var(--rz-ivory)]' : 'text-haze-400'}`}
                      >
                        {t(`badge.${b.id}.n` as MessageKey)}
                      </span>
                      {!got && p?.target && (p.value ?? 0) > 0 && (
                        <span className="data text-[0.7rem] text-haze-500">
                          {p.value}/{p.target}
                        </span>
                      )}
                    </button>
                  </li>
                )
              })}
            </ul>
          </Shelf>
        )
      })}
      {open && (
        <DetailSheet onClose={() => setOpen(null)}>
          <div className="flex justify-center">
            <Medallion badge={open} earned={!!have[open.id]} size={104} />
          </div>
          <SheetTitle title={t(`badge.${open.id}.n` as MessageKey)} />
          <p className="mx-auto mt-2 max-w-[34ch] text-center text-[0.95rem] leading-relaxed text-haze-200">
            {t(`badge.${open.id}.d` as MessageKey)}
          </p>
          {have[open.id] ? (
            <>
              <p className="mt-4 text-center text-[0.88rem] font-semibold text-[color:var(--rz-gold)]">
                ✦ {t('badge.earned', { date: day(have[open.id]) })}
              </p>
              <button
                type="button"
                onClick={() =>
                  void shareBadge({
                    mark: open.rune ? 'ᛟ' : open.mark,
                    name: t(`badge.${open.id}.n` as MessageKey),
                    desc: t(`badge.${open.id}.d` as MessageKey),
                    earned: t('badge.earned', { date: day(have[open.id]) }),
                    eyebrow: t('badge.new'),
                    caption: t('share.badgeCaption', { badge: t(`badge.${open.id}.n` as MessageKey) }),
                  })
                }
                className="btn-primary mt-4 w-full px-6 py-3.5 text-[0.95rem]"
              >
                ↗ {t('share.badge')}
              </button>
            </>
          ) : (
            <>
              {met[open.id]?.target ? (
                <div className="mx-auto mt-4 max-w-[16rem]">
                  <Meter value={met[open.id].value ?? 0} total={met[open.id].target ?? 1} />
                  <p className="data mt-1.5 text-center text-[0.82rem] text-haze-300">
                    {t('badge.progress', { value: met[open.id].value ?? 0, target: met[open.id].target ?? 0 })}
                  </p>
                </div>
              ) : (
                <p className="mt-4 text-center text-[0.85rem] text-haze-400">{t('badge.notYet')}</p>
              )}
              {open.pro && !isPro && (
                <LockRow label={t(`badge.${open.id}.n` as MessageKey)} onClick={() => onUpgrade(t('col.gildTitle'))} />
              )}
            </>
          )}
        </DetailSheet>
      )}
    </Screen>
  )
}
