import { useState, type ReactNode } from 'react'
import type { TabKey } from '../types/resonance'
import { useDayHue } from '../lib/dayhue'
import { useAuraTheme } from '../lib/auraTheme'
import { useT, type TFn } from '../lib/i18n'
import { useOverlayOpen } from '../lib/overlayLock'
import type { MessageKey } from '../lib/locales/en'
import { useAppStore } from '../store/useAppStore'
import { crystalName } from '../lib/crystals'
import { ResonanceLockup } from './Logo'
import { TabBackdrop } from './TabBackdrop'
import { SceneBackdrop, type SceneKey } from './SceneBackdrop'
import { GemArt } from './ui'
import { useEntitlements } from '../lib/premium'
import {
  BreathIcon,
  ChevronIcon,
  CompassIcon,
  DashboardIcon,
  GearIcon,
  JournalIcon,
  MoonIcon,
  OracleIcon,
  OrbitIcon,
  PulseIcon,
  LockIcon,
  ChakraIcon,
  RingsIcon,
  RuneIcon,
  ScrollIcon,
  SkyIcon,
  SparkIcon,
  ApothecaryIcon,
  TarotIcon,
  YouIcon,
} from './icons'

/** Screens the sidebar can open directly — a subset of App's `Sub`. */
export type NavSub =
  | 'horoscope'
  | 'chart'
  | 'transits'
  | 'moon'
  | 'chakras'
  | 'compat'
  | 'oracle'
  | 'runes'
  | 'stones'
  | 'library'
  | 'journal'
  | 'mood'
  | 'settings'
  | 'badges'
  | 'moonstamps'
  | 'deck'
  | 'week'
  | 'letter'

interface LayoutProps {
  active: TabKey
  /** The pushed screen on top of the tab, if any — drives the sidebar's gold chip. */
  sub: string | null
  onTabChange: (tab: TabKey) => void
  /** Open a pushed screen (App applies the Pro gates). */
  onOpen: (sub: NavSub) => void
  onPractice: () => void
  practiceLabel: string
  /** Renders the settings control (tab roots only). */
  onSettings?: () => void
  children: ReactNode
}

type Icon = (props: { className?: string }) => ReactNode

type TabDef = { key: TabKey; labelKey: MessageKey; Icon: Icon }

const TABS: TabDef[] = [
  { key: 'today', labelKey: 'nav.today', Icon: DashboardIcon },
  { key: 'sky', labelKey: 'nav.sky', Icon: SkyIcon },
  { key: 'tarot', labelKey: 'nav.readings', Icon: TarotIcon },
  { key: 'you', labelKey: 'nav.you', Icon: YouIcon },
]
const BOTTOM_LEFT = TABS.slice(0, 2)
const BOTTOM_RIGHT = TABS.slice(2)

/** One sidebar row — a tab root, a pushed screen, or the practice sheet. */
type SideItem =
  | { kind: 'tab'; key: TabKey; labelKey: MessageKey; Icon: Icon }
  | { kind: 'sub'; key: NavSub; labelKey: MessageKey; Icon: Icon; pro?: boolean }
  | { kind: 'practice'; key: 'practice'; labelKey: MessageKey; Icon: Icon }

/**
 * The whole app, one home per feature, grouped the way the phone dock is:
 * Today · The Sky · (✦ Practice) · Divination (the Tarot tab) · Personal (You).
 */
const SIDEBAR: { titleKey?: MessageKey; items: SideItem[] }[] = [
  {
    items: [{ kind: 'tab', key: 'today', labelKey: 'nav.today', Icon: DashboardIcon }],
  },
  {
    titleKey: 'sky.eyebrow',
    items: [
      { kind: 'tab', key: 'sky', labelKey: 'nav.overview', Icon: SkyIcon },
      { kind: 'sub', key: 'horoscope', labelKey: 'scr.quick.eyebrow', Icon: ScrollIcon, pro: true },
      { kind: 'sub', key: 'chart', labelKey: 'sky.tileChart', Icon: CompassIcon },
      { kind: 'sub', key: 'transits', labelKey: 'sky.tileTransits', Icon: OrbitIcon },
      { kind: 'sub', key: 'moon', labelKey: 'sky.tileMoon', Icon: MoonIcon },
      { kind: 'sub', key: 'compat', labelKey: 'sky.tileCompat', Icon: RingsIcon, pro: true },
      { kind: 'sub', key: 'oracle', labelKey: 'sky.tileOracle', Icon: OracleIcon },
    ],
  },
  {
    titleKey: 'nav.secPractice',
    items: [
      { kind: 'practice', key: 'practice', labelKey: 'tp.today', Icon: SparkIcon },
      { kind: 'sub', key: 'chakras', labelKey: 'sky.chakraField', Icon: ChakraIcon },
      { kind: 'sub', key: 'library', labelKey: 'tp.fullLibrary', Icon: BreathIcon },
      { kind: 'sub', key: 'stones', labelKey: 'sky.tileStones', Icon: ApothecaryIcon },
    ],
  },
  {
    titleKey: 'nav.secDivination',
    items: [
      { kind: 'tab', key: 'tarot', labelKey: 'nav.readings', Icon: TarotIcon },
      { kind: 'sub', key: 'runes', labelKey: 'rune.eyebrow', Icon: RuneIcon },
    ],
  },
  {
    titleKey: 'nav.secPersonal',
    items: [
      { kind: 'sub', key: 'journal', labelKey: 'you.journal', Icon: JournalIcon },
      { kind: 'sub', key: 'mood', labelKey: 'you.mood', Icon: PulseIcon },
      { kind: 'tab', key: 'you', labelKey: 'nav.profile', Icon: YouIcon },
      { kind: 'sub', key: 'settings', labelKey: 'nav.settings', Icon: GearIcon },
    ],
  },
]

const NAV_PREF = 'rz-nav-collapsed'
const readCollapsed = (): boolean => {
  try {
    return localStorage.getItem(NAV_PREF) === '1'
  } catch {
    return false
  }
}

/* ---------------------------------------------------------- practice orb */

function PracticeOrb({
  onClick,
  label,
  active = false,
  className = '',
}: {
  onClick: () => void
  label: string
  /** A Practice screen is open — a steady bright ring around the orb. */
  active?: boolean
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${label}`}
      className={`card-press relative grid place-items-center rounded-full border ${className}`}
      style={{
        background:
          'radial-gradient(circle at 50% 30%, var(--rz-aura-hi, var(--rz-gold-hi)), var(--rz-aura, var(--rz-gold)) 45%, var(--rz-aura-lo, var(--rz-gold-lo)) 100%)',
        borderColor: 'rgba(251,236,196,0.6)',
        boxShadow:
          '0 0 30px -4px var(--rz-aura-glow, var(--rz-gold-glow)), 0 8px 20px -6px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.5)',
      }}
    >
      {/* a soft ambient ring pulsing outward — the orb breathing */}
      <span
        aria-hidden
        className="animate-freq-ring pointer-events-none absolute inset-0 rounded-full"
        style={{ boxShadow: `0 0 0 1.5px var(--rz-aura, var(--rz-gold))` }}
      />
      <span
        aria-hidden
        className="absolute inset-1.5 rounded-full border border-white/25"
      />
      {active && (
        <span
          aria-hidden
          className="absolute -inset-1.5 rounded-full"
          style={{ boxShadow: '0 0 0 2px var(--rz-aura-hi, var(--rz-gold-hi)), 0 0 22px 2px var(--rz-aura-glow, var(--rz-gold-glow))' }}
        />
      )}
      <SparkIcon className="h-[45%] w-[45%] animate-pulse-glow text-[#1a1206]" />
    </button>
  )
}

/* --------------------------------------------------------- bottom tab bar */

function BottomTab({
  def,
  active,
  onClick,
  t,
}: {
  def: TabDef
  active: boolean
  onClick: () => void
  t: TFn
}) {
  const Icon = def.Icon
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className="card-press relative flex min-h-[3.4rem] flex-1 flex-col items-center justify-center gap-[3px] rounded-xl px-1 py-1.5 text-[11.5px] font-semibold tracking-[0.01em] transition-colors"
      style={{ color: active ? 'var(--rz-aura-text, var(--rz-gold))' : 'rgba(193,203,228,0.94)' }}
    >
      <span
        aria-hidden
        className="absolute inset-x-1 inset-y-0.5 rounded-xl transition-opacity"
        style={{
          opacity: active ? 1 : 0,
          background:
            'linear-gradient(180deg, var(--rz-aura-tab, rgba(232,194,116,0.2)), var(--rz-aura-tab2, rgba(185,134,47,0.08)))',
          boxShadow: 'inset 0 0 0 1px var(--rz-aura-line, rgba(232,194,116,0.34))',
        }}
      />
      {/* the active indicator — a thin glowing line riding the top edge */}
      <span
        aria-hidden
        className="absolute inset-x-3 top-0 h-[2px] rounded-full transition-opacity"
        style={{
          opacity: active ? 1 : 0,
          background: 'var(--rz-aura, var(--rz-gold))',
          boxShadow: '0 0 8px 1px var(--rz-aura-glow, var(--rz-gold-glow))',
        }}
      />
      <span className="relative flex flex-col items-center gap-[3px]">
        <Icon className="h-6 w-6" />
        <span>{t(def.labelKey)}</span>
      </span>
    </button>
  )
}

/* ------------------------------------------------- sidebar (>= md) */

function SideRow({
  item,
  active,
  expanded,
  locked,
  onClick,
  t,
}: {
  item: SideItem
  active: boolean
  expanded: boolean
  /** A Pro screen on the free tier — tapping opens the paywall. */
  locked: boolean
  onClick: () => void
  t: TFn
}) {
  const Icon = item.Icon
  const label = t(item.labelKey)
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      aria-label={expanded ? undefined : label}
      title={expanded ? undefined : label}
      className={`group relative flex w-full items-center rounded-xl transition-colors duration-200 active:scale-[0.98] ${
        expanded
          ? 'min-h-[2.35rem] gap-3.5 px-3.5 text-start'
          : 'h-10 justify-center'
      } ${
        active
          ? 'text-[#1a1206]'
          : 'text-[#c6cde4] hover:bg-white/[0.05] hover:text-white'
      }`}
    >
      {active && (
        <span
          aria-hidden
          className="absolute inset-0 rounded-xl"
          style={{
            background:
              'linear-gradient(100deg, var(--rz-gold-hi) 0%, var(--rz-gold) 50%, var(--rz-gold-lo) 100%)',
            boxShadow:
              'inset 0 1px 0 rgba(255,255,255,0.5), 0 8px 22px -10px var(--rz-gold-glow), 0 0 0 1px rgba(251,236,196,0.25)',
          }}
        />
      )}
      <Icon
        className={`relative h-[1.3rem] w-[1.3rem] shrink-0 ${
          active ? '' : 'text-[color:var(--rz-gold)] opacity-90'
        }`}
      />
      {expanded && (
        <span
          className={`relative min-w-0 truncate text-[0.9rem] leading-tight ${
            active ? 'font-semibold' : 'font-medium'
          }`}
        >
          {label}
        </span>
      )}
      {expanded && locked && (
        <LockIcon className="relative ms-auto h-3.5 w-3.5 shrink-0 opacity-60" />
      )}
    </button>
  )
}

/** The concept's footer card — today's stone, one tap to the apothecary. */
function StoneOfDay({
  expanded,
  onClick,
  t,
}: {
  expanded: boolean
  onClick: () => void
  t: TFn
}) {
  const stone = useAppStore((s) => s.dailyCrystals[0])
  if (!stone) return null
  const name = crystalName(stone.name, t)
  if (!expanded)
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={`${t('dash.stoneOfDay')}: ${name}`}
        title={name}
        className="card-press mx-auto grid h-12 w-12 place-items-center rounded-2xl border border-[rgba(232,194,116,0.28)] bg-white/[0.04]"
      >
        <GemArt name={stone.name} color={stone.color} className="h-10 w-10" />
      </button>
    )
  return (
    <button
      type="button"
      onClick={onClick}
      className="glass-panel glass-gold card-lift relative flex w-full items-center gap-3 overflow-visible p-3 text-start"
    >
      <span className="relative grid h-14 w-14 shrink-0 place-items-center">
        <GemArt
          name={stone.name}
          color={stone.color}
          className="h-14 w-14 drop-shadow-[0_8px_10px_rgba(0,0,0,0.55)]"
        />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[0.72rem] font-semibold uppercase leading-tight tracking-[0.12em] text-[color:var(--rz-gold)]">
          {t('dash.stoneOfDay')}
        </span>
        <span className="mt-1 block truncate font-serif text-[1rem] text-white">
          {name}
        </span>
      </span>
      <ChevronIcon className="h-4 w-4 shrink-0 -scale-x-100 text-[color:var(--rz-gold)] rtl:scale-x-100" />
    </button>
  )
}

/** A subscriber's mark — a small gold crest beside the lockup, so Pro is felt, not just bought. */
function ProCrest({ className = '' }: { className?: string }) {
  return (
    <span
      className={`inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-[0.68rem] font-bold uppercase tracking-[0.16em] text-[#1a1206] ${className}`}
      style={{
        background:
          'linear-gradient(180deg, var(--rz-gold-hi) 0%, var(--rz-gold) 50%, var(--rz-gold-lo) 100%)',
        boxShadow:
          'inset 0 1px 0 rgba(255,255,255,0.55), 0 0 18px -4px var(--rz-gold-glow), 0 4px 10px -4px rgba(0,0,0,0.6)',
      }}
    >
      <SparkIcon className="h-3.5 w-3.5" />
      Pro
    </span>
  )
}

/** Top-right controls on wide screens — settings + the profile medallion. */
function TopBar({
  onSettings,
  onProfile,
  t,
}: {
  onSettings: () => void
  onProfile: () => void
  t: TFn
}) {
  return (
    <div className="pointer-events-none absolute end-6 top-5 z-20 hidden items-center gap-2.5 md:flex lg:end-10 lg:top-7">
      <button
        type="button"
        onClick={onSettings}
        aria-label={t('nav.settings')}
        className="glass-veil pointer-events-auto grid h-11 w-11 place-items-center rounded-full border border-gold-400/60 text-gold-200 shadow-[0_0_16px_-2px_var(--rz-gold-glow)] transition hover:text-gold-100 active:scale-90"
      >
        <GearIcon className="h-6 w-6" strokeWidth={2} />
      </button>
      <button
        type="button"
        onClick={onProfile}
        aria-label={t('nav.you')}
        className="pointer-events-auto grid h-11 w-11 place-items-center rounded-full p-[2px] transition active:scale-90"
        style={{
          background:
            'conic-gradient(from 200deg, var(--rz-gold-hi), var(--rz-gold-lo), var(--rz-gold), var(--rz-gold-hi))',
          boxShadow: '0 0 18px -4px var(--rz-gold-glow)',
        }}
      >
        <span className="grid h-full w-full place-items-center rounded-full bg-[#0b0f24] text-[color:var(--rz-gold)]">
          <YouIcon className="h-5 w-5" />
        </span>
      </button>
    </div>
  )
}

export function Layout({
  active,
  sub,
  onTabChange,
  onOpen,
  onPractice,
  practiceLabel,
  onSettings,
  children,
}: LayoutProps) {
  useDayHue()
  useAuraTheme()
  const t = useT()
  const navHidden = useOverlayOpen()
  const [collapsed, setCollapsed] = useState(readCollapsed)
  const toggleCollapsed = () =>
    setCollapsed((c) => {
      try {
        localStorage.setItem(NAV_PREF, c ? '0' : '1')
      } catch {
        /* private mode — the preference just won't persist */
      }
      return !c
    })

  const { isPro } = useEntitlements()
  const allItems = SIDEBAR.flatMap((g) => g.items)
  // a pushed screen lights its own row; a tab lights only when no row of
  // its own is showing (Fasting lights Moon, its parent)
  const litSub = sub === 'fasting' ? 'moon' : sub
  // the Practice section's screens light the orb on the phone dock
  const practiceActive = sub === 'library' || sub === 'stones' || sub === 'chakras'
  // each section's own place behind the content (Today has its moon hero)
  const scene: SceneKey | null = practiceActive
    ? 'practice'
    : active === 'today'
      ? null
      : active
  const isActive = (item: SideItem) =>
    item.kind === 'sub'
      ? litSub === item.key
      : item.kind === 'tab'
        ? active === item.key && (litSub === null || !allItems.some((i) => i.key === litSub))
        : false
  const select = (item: SideItem) =>
    item.kind === 'tab'
      ? onTabChange(item.key)
      : item.kind === 'sub'
        ? onOpen(item.key)
        : onPractice()

  // md: always the icon rail; lg+: the full labelled sidebar unless collapsed.
  const railW = 'md:w-[4.75rem]'
  const fullW = collapsed ? 'lg:w-[4.75rem]' : 'lg:w-[16rem]'
  const mainMs = collapsed ? 'md:ms-[4.75rem]' : 'md:ms-[4.75rem] lg:ms-[16rem]'

  const sidebar = (expanded: boolean) => (
    <>
      <div
        className={`flex shrink-0 items-center ${
          expanded ? 'justify-between px-3 pb-6 pt-1' : 'flex-col gap-3 pb-4'
        }`}
      >
        {expanded ? (
          <ResonanceLockup />
        ) : (
          <PracticeOrb
            onClick={onPractice}
            label={practiceLabel}
            className="h-12 w-12 shrink-0"
          />
        )}
        <button
          type="button"
          onClick={toggleCollapsed}
          aria-label={expanded ? t('nav.collapse') : t('nav.expand')}
          aria-expanded={expanded}
          className="hidden h-8 w-8 place-items-center rounded-full border border-white/10 text-haze-300 transition hover:border-[rgba(232,194,116,0.4)] hover:text-[color:var(--rz-gold)] lg:grid"
        >
          <ChevronIcon
            className={`h-4 w-4 ${expanded ? 'rtl:-scale-x-100' : '-scale-x-100 rtl:scale-x-100'}`}
          />
        </button>
      </div>

      <div className="no-scrollbar -mx-1 flex min-h-0 flex-1 flex-col overflow-y-auto px-1">
        {SIDEBAR.map((group, gi) => (
          <div
            key={gi}
            role="group"
            aria-label={group.titleKey ? t(group.titleKey) : undefined}
            className={`flex flex-col gap-0.5 ${
              gi > 0 ? (expanded ? 'mt-3' : 'mt-2 border-t border-white/[0.07] pt-2') : ''
            }`}
          >
            {expanded && group.titleKey && (
              <p className="px-3.5 pb-1 text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-haze-400">
                {t(group.titleKey)}
              </p>
            )}
            {group.items.map((item) => (
              <SideRow
                key={item.key}
                item={item}
                active={isActive(item)}
                expanded={expanded}
                locked={item.kind === 'sub' && !!item.pro && !isPro}
                onClick={() => select(item)}
                t={t}
              />
            ))}
          </div>
        ))}
      </div>

      <div className="mt-3 shrink-0 [@media(max-height:960px)]:hidden">
        <StoneOfDay
          expanded={expanded}
          onClick={() => onOpen('stones')}
          t={t}
        />
      </div>
    </>
  )

  return (
    <div className="rz-settle relative flex min-h-[100dvh] w-full flex-col md:flex-row">
      {/* per-tab atmosphere, pinned to the viewport behind everything */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-0 mx-auto h-[100dvh] w-full max-w-xl overflow-hidden md:max-w-none"
      >
        <TabBackdrop tab={active} />
        {scene && <SceneBackdrop scene={scene} />}
      </div>

      {/* ---- sidebar (tablet / desktop) ---- */}
      {!navHidden && (
        <nav
          aria-label="Resonance"
          className={`fixed inset-y-0 start-0 z-30 hidden flex-col border-e border-white/[0.08] py-4 transition-[width] duration-300 ease-resonance md:flex ${railW} ${fullW} ${
            collapsed ? 'px-2' : 'px-2 lg:px-3.5'
          }`}
          style={{
            background:
              'linear-gradient(180deg, #0b0e22 0%, #05060f 100%)',
            boxShadow: '1px 0 0 rgba(232,194,116,0.05), 24px 0 60px -40px rgba(0,0,0,0.9)',
            paddingTop: 'max(1.1rem, env(safe-area-inset-top))',
          }}
        >
          {/* rail on md; the full sidebar on lg unless collapsed */}
          <div className={`flex min-h-0 flex-1 flex-col ${collapsed ? '' : 'lg:hidden'}`}>
            {sidebar(false)}
          </div>
          {!collapsed && (
            <div className="hidden min-h-0 flex-1 flex-col lg:flex">
              {sidebar(true)}
            </div>
          )}
        </nav>
      )}

      {/* ---- main column ---- */}
      <div
        className={`relative z-10 flex min-w-0 flex-1 flex-col transition-[margin] duration-300 ease-resonance ${mainMs}`}
      >
        <div style={{ height: 'env(safe-area-inset-top)' }} aria-hidden />
        {onSettings ? (
          <>
            {/* phone header — Pro crest on the start, lockup centred, gear on the end */}
            <div className="flex items-center justify-center px-3 py-3 md:hidden">
              {isPro && <ProCrest className="absolute start-3" />}
              <ResonanceLockup />
              <button
                type="button"
                onClick={onSettings}
                aria-label={t('nav.settings')}
                className="absolute end-3 grid h-11 w-11 place-items-center rounded-full border border-gold-400/60 bg-gold-500/15 text-gold-200 shadow-[0_0_16px_-2px_var(--rz-gold-glow),0_2px_10px_-3px_rgba(0,0,0,0.55)] transition active:scale-90 active:bg-gold-500/25"
              >
                <GearIcon className="h-6 w-6" strokeWidth={2} />
              </button>
            </div>
            <TopBar
              onSettings={onSettings}
              onProfile={() => onTabChange('you')}
              t={t}
            />
          </>
        ) : (
          <div className="h-3 md:h-5" aria-hidden />
        )}

        <main
          className={`mx-auto flex w-full max-w-[34rem] flex-1 flex-col px-4 md:max-w-none md:px-6 lg:px-8 ${
            onSettings ? 'md:pt-5 lg:pt-6' : ''
          }`}
          style={{
            paddingBottom: navHidden
              ? 'calc(1.5rem + env(safe-area-inset-bottom))'
              : 'calc(7rem + env(safe-area-inset-bottom))',
          }}
        >
          {/* tab roots that aren't Today keep the old comfortable measure */}
          <div
            className={`w-full md:mx-auto md:pb-8 ${
              active === 'today' && sub === null
                ? 'max-w-[90rem]'
                : `md:max-w-5xl ${onSettings ? 'md:pt-12' : ''}`
            }`}
          >
            {children}
          </div>
        </main>
      </div>

      {/* ---- floating tab dock (phone / small tablet) ---- */}
      {/* a solid fill, not a live backdrop blur: a blur fixed over the scrolling page is
          recomputed by the GPU on every scroll frame, the largest single cost on Today */}
      {!navHidden && (
        <nav
          className="fixed inset-x-3 z-30 mx-auto max-w-[27rem] rounded-[1.75rem] border border-white/[0.12] md:hidden"
          style={{
            bottom: 'calc(0.75rem + env(safe-area-inset-bottom))',
            background:
              'linear-gradient(180deg, #0b0f22 0%, #05060f 100%)',
            boxShadow:
              '0 1px 0 0 rgba(255,255,255,0.07) inset, 0 20px 46px -16px rgba(0,0,0,0.75), 0 0 32px -14px var(--rz-gold-glow)',
          }}
        >
          <div className="flex items-end px-1.5 pb-1.5 pt-1.5">
            {BOTTOM_LEFT.map((d) => (
              <BottomTab
                key={d.key}
                def={d}
                active={!practiceActive && active === d.key}
                onClick={() => onTabChange(d.key)}
                t={t}
              />
            ))}
            <div className="flex flex-1 flex-col items-center">
              <PracticeOrb
                onClick={onPractice}
                label={practiceLabel}
                active={practiceActive}
                className="-mt-7 h-[3.6rem] w-[3.6rem]"
              />
              <span
                aria-hidden
                className="mt-1 text-[11.5px] font-semibold tracking-[0.01em] text-[color:var(--rz-gold)]"
              >
                {t('nav.secPractice')}
              </span>
            </div>
            {BOTTOM_RIGHT.map((d) => (
              <BottomTab
                key={d.key}
                def={d}
                active={!practiceActive && active === d.key}
                onClick={() => onTabChange(d.key)}
                t={t}
              />
            ))}
          </div>
        </nav>
      )}
    </div>
  )
}
