import { useCallback } from 'react'
import type {
  AstrologicalTransit,
  ChakraKey,
  Locale,
  Mood,
  TransitParts,
} from '../types/resonance'
import { useAppStore } from '../store/useAppStore'
import { en, type MessageKey } from './locales/en'

/**
 * A small, offline, dependency-free i18n layer. English is the source
 * catalogue and the key type; every other locale must supply every key
 * (a `Record<MessageKey, string>`), so a missing translation won't compile.
 * `{name}` placeholders are substituted by `translate()`.
 */

type Catalog = Partial<Record<MessageKey, string>>

/**
 * English ships in the main bundle (it is the source and the fallback); every
 * other language is its own chunk, fetched only when it is actually used, so a
 * phone never parses 14 languages it will never show. `loadLocale` must resolve
 * before a locale becomes active — main.tsx awaits the saved one before the
 * first render, and the language picker awaits it before switching.
 */
const CATALOGS: Partial<Record<Locale, Catalog>> = { en }

const LOADERS: Record<Exclude<Locale, 'en'>, () => Promise<Catalog>> = {
  bg: () => import('./locales/bg').then((m) => m.bg),
  es: () => import('./locales/es').then((m) => m.es),
  it: () => import('./locales/it').then((m) => m.it),
  fr: () => import('./locales/fr').then((m) => m.fr),
  de: () => import('./locales/de').then((m) => m.de),
  pt: () => import('./locales/pt').then((m) => m.pt),
  sv: () => import('./locales/sv').then((m) => m.sv),
  zh: () => import('./locales/zh').then((m) => m.zh),
  ja: () => import('./locales/ja').then((m) => m.ja),
  hi: () => import('./locales/hi').then((m) => m.hi),
  sw: () => import('./locales/sw').then((m) => m.sw),
  tr: () => import('./locales/tr').then((m) => m.tr),
  ar: () => import('./locales/ar').then((m) => m.ar),
  pl: () => import('./locales/pl').then((m) => m.pl),
}

/** Fetch a language's catalogue (no-op once loaded). Never rejects — on a
 *  failed chunk load the app simply keeps showing English for that language. */
export async function loadLocale(locale: Locale): Promise<void> {
  if (CATALOGS[locale] || locale === 'en') return
  try {
    CATALOGS[locale] = await LOADERS[locale]()
  } catch (e) {
    console.warn('i18n: could not load locale', locale, e)
  }
}

export type { Locale }
export type { MessageKey }

export interface LocaleInfo {
  code: Locale
  /** The language's own name, in its own script. */
  native: string
  /** The language's English name. */
  english: string
  /** A short line of the script, for the picker. */
  sample: string
}

export const LOCALES: LocaleInfo[] = [
  { code: 'en', native: 'English', english: 'English', sample: 'The sky, read for you' },
  { code: 'bg', native: 'Български', english: 'Bulgarian', sample: 'Небето, разчетено за теб' },
  { code: 'es', native: 'Español', english: 'Spanish', sample: 'El cielo, leído para ti' },
  { code: 'it', native: 'Italiano', english: 'Italian', sample: 'Il cielo, letto per te' },
  { code: 'fr', native: 'Français', english: 'French', sample: 'Le ciel, lu pour toi' },
  { code: 'de', native: 'Deutsch', english: 'German', sample: 'Der Himmel, für dich gelesen' },
  { code: 'pt', native: 'Português', english: 'Portuguese', sample: 'O céu, lido para você' },
  { code: 'sv', native: 'Svenska', english: 'Swedish', sample: 'Himlen, läst för dig' },
  { code: 'zh', native: '中文', english: 'Chinese', sample: '为你解读的星空' },
  { code: 'ja', native: '日本語', english: 'Japanese', sample: 'あなたのために読む空' },
  { code: 'hi', native: 'हिन्दी', english: 'Hindi', sample: 'आपके लिए पढ़ा गया आकाश' },
  { code: 'sw', native: 'Kiswahili', english: 'Swahili', sample: 'Anga, iliyosomwa kwa ajili yako' },
  { code: 'tr', native: 'Türkçe', english: 'Turkish', sample: 'Gökyüzü, senin için okundu' },
  { code: 'ar', native: 'العربية', english: 'Arabic', sample: 'السماء، تُقرأ من أجلك' },
  { code: 'pl', native: 'Polski', english: 'Polish', sample: 'Niebo, odczytane dla ciebie' },
]

export type TranslateParams = Record<string, string | number>

export function translate(
  locale: Locale,
  key: MessageKey,
  params?: TranslateParams,
): string {
  const raw = CATALOGS[locale]?.[key] ?? en[key] ?? key
  if (!params) return raw
  return raw.replace(/\{(\w+)\}/g, (_, name: string) =>
    name in params ? String(params[name]) : `{${name}}`,
  )
}

export type TFn = (key: MessageKey, params?: TranslateParams) => string

/** Hook — re-renders the component when the locale changes. */
export function useT(): TFn {
  const locale = useAppStore((s) => s.locale)
  return useCallback<TFn>((key, params) => translate(locale, key, params), [locale])
}

/** For non-React code (rare — most generated text is handled elsewhere). */
export const t: TFn = (key, params) =>
  translate(useAppStore.getState().locale, key, params)

/** BCP-47 tag for `Intl` / `toLocale*` formatting. */
const LOCALE_TAGS: Record<Locale, string> = {
  en: 'en-US',
  bg: 'bg-BG',
  es: 'es-ES',
  it: 'it-IT',
  fr: 'fr-FR',
  de: 'de-DE',
  pt: 'pt-BR',
  sv: 'sv-SE',
  zh: 'zh-CN',
  ja: 'ja-JP',
  hi: 'hi-IN',
  sw: 'sw-KE',
  tr: 'tr-TR',
  ar: 'ar',
  pl: 'pl-PL',
}
export const localeTag = (locale: Locale): string => LOCALE_TAGS[locale]

/** Right-to-left scripts. */
const RTL_LOCALES = new Set<string>(['ar'])
export const isRtl = (locale: Locale): boolean => RTL_LOCALES.has(locale)

/** Hook — is the active locale written right-to-left? */
export function useIsRtl(): boolean {
  return isRtl(useAppStore((s) => s.locale))
}

/** Hook — the BCP-47 tag for the active locale. */
export function useLocaleTag(): string {
  return localeTag(useAppStore((s) => s.locale))
}

/** Keep `<html lang>` and `<html dir>` in step so fonts, hyphenation and
 *  layout direction resolve per script. */
export function applyHtmlLang(locale: Locale): void {
  try {
    document.documentElement.lang = locale
    document.documentElement.dir = isRtl(locale) ? 'rtl' : 'ltr'
  } catch {
    /* ignore */
  }
}

/* ---- localized display names for engine identifiers ---- */

/**
 * Splits a catalogue "keyword list" string into trimmed, non-empty parts.
 * Catalogue authors don't all use an ASCII comma — zh/ja use the ideographic
 * comma (、 U+3001) and ar uses the Arabic comma (، U+060C) — so a plain
 * `.split(',')` silently returns the whole string as one un-split "keyword"
 * for those locales. Splitting on any of the three keeps every locale correct
 * without each catalogue having to standardise on one glyph.
 */
export const splitKeywords = (s: string): string[] =>
  s
    .split(/[,、،]/)
    .map((k) => k.trim())
    .filter(Boolean)

export const chakraLabel = (key: ChakraKey, tr: TFn): string =>
  tr(`chakra.${key}` as MessageKey)

export const moodLabel = (m: Mood, tr: TFn): string =>
  tr(`mood.${m}` as MessageKey)

export const auraLabel = (score: number, tr: TFn): string => {
  if (score >= 0.8) return tr('aura.radiant')
  if (score >= 0.62) return tr('aura.bright')
  if (score >= 0.42) return tr('aura.steady')
  if (score >= 0.25) return tr('aura.dim')
  return tr('aura.depleted')
}

export const signLabel = (sign: string, tr: TFn): string =>
  tr(`sign.${sign}` as MessageKey)
export const seasonLabel = (season: string, tr: TFn): string =>
  tr(`geo.season.${season}` as MessageKey)
export const planetLabel = (body: string, tr: TFn): string =>
  tr(`planet.${body}` as MessageKey)
export const phaseLabel = (phase: string, tr: TFn): string =>
  tr(`phase.${phase}` as MessageKey)
export const aspectLabel = (name: string, tr: TFn): string =>
  tr(`aspect.${name}` as MessageKey)
export const houseArena = (n: number, tr: TFn): string =>
  tr(`house.${n}` as MessageKey)
export const ordinal = (n: number, tr: TFn): string =>
  tr(`ord.${n}` as MessageKey)

export const breathName = (key: string, tr: TFn): string =>
  tr(`breath.${key}.name` as MessageKey)
export const breathTag = (key: string, tr: TFn): string =>
  tr(`breath.${key}.tag` as MessageKey)
export const breathGuide = (key: string, tr: TFn): string =>
  tr(`breath.${key}.guide` as MessageKey)
export const breathStep = (label: string, tr: TFn): string =>
  tr(`breath.step.${label}` as MessageKey)
export const medName = (key: string, tr: TFn): string =>
  tr(`med.${key}.name` as MessageKey)
export const medTag = (key: string, tr: TFn): string =>
  tr(`med.${key}.tag` as MessageKey)
export const breathHint = (kind: string, tr: TFn): string =>
  tr(`breath.hint.${kind}` as MessageKey)

const KNOWN_HZ = new Set([174, 285, 396, 417, 432, 528, 639, 741, 852, 963])
export const solfeggioIntention = (hz: number, tr: TFn): string =>
  KNOWN_HZ.has(hz)
    ? tr(`freq.intention.${hz}` as MessageKey)
    : tr('freq.intention.default')

/* ---- generated reading text — recomposed per locale at display ---- */

/** The chakra's localised detail (name, sanskrit, element, location, theme). */
export const chakraDetail = (
  key: ChakraKey,
  tr: TFn,
): {
  name: string
  sanskrit: string
  element: string
  location: string
  theme: string
} => ({
  name: tr(`chakra.${key}` as MessageKey),
  sanskrit: tr(`chakra.${key}.sanskrit` as MessageKey),
  element: tr(`chakra.${key}.element` as MessageKey),
  location: tr(`chakra.${key}.location` as MessageKey),
  theme: tr(`chakra.${key}.theme` as MessageKey),
})

/** The esoteric guidance line — composed from planet × chakra pieces. */
export const esotericGuidance = (
  chakra: ChakraKey,
  planet: string,
  tr: TFn,
): string =>
  tr('esoteric.line', {
    planet: planetLabel(planet, tr),
    verb: tr(`esoteric.verb.${planet}` as MessageKey),
    chakra: tr(`chakra.${chakra}` as MessageKey),
    focus: tr(`esoteric.focus.${chakra}` as MessageKey),
    colour: tr(`esoteric.colour.${planet}` as MessageKey),
  })

export const transitTarget = (p: TransitParts, tr: TFn): string => {
  const body = p.targetBody
    ? planetLabel(p.targetBody, tr)
    : signLabel(p.sign, tr)
  return p.targetNatal ? tr('transit.natalTarget', { body }) : body
}

/** The day's transit as a headline — "Saturn square natal Neptune". */
export const transitTitle = (
  transit: Pick<AstrologicalTransit, 'title' | 'parts'>,
  tr: TFn,
): string => {
  const p = transit.parts
  if (!p) return transit.title
  if (p.aspect === 'in') {
    return tr('transit.title.inSign', {
      planet: planetLabel(p.planet, tr),
      sign: signLabel(p.sign, tr),
    })
  }
  return tr('transit.title.aspect', {
    a: planetLabel(p.trigger ?? p.planet, tr),
    rel: tr(`transit.rel.${p.aspect}` as MessageKey),
    b: transitTarget(p, tr),
  })
}

/** The day's transit as a paragraph — headline, house, guidance, closing cue. */
export const transitInfluence = (
  transit: Pick<AstrologicalTransit, 'influence' | 'parts'>,
  tr: TFn,
): string => {
  const p = transit.parts
  if (!p) return transit.influence
  const rx = p.retrograde ? tr('transit.rx') : ''
  const rel = tr(`transit.rel.${p.aspect}` as MessageKey)
  let headline: string
  if (p.aspect === 'in') {
    headline = tr('transit.headline.inSign', {
      planet: planetLabel(p.planet, tr),
      rx,
      sign: signLabel(p.sign, tr),
    })
  } else if (p.trigger) {
    headline = tr('transit.headline.trigger', {
      a: planetLabel(p.trigger, tr),
      rel,
      b: transitTarget(p, tr),
    })
  } else {
    headline = tr('transit.headline.aspect', {
      planet: planetLabel(p.planet, tr),
      rx,
      rel,
      b: transitTarget(p, tr),
    })
  }
  const house =
    p.house != null && p.house >= 1
      ? tr('transit.house', {
          ord: ordinal(p.house, tr),
          arena: houseArena(p.house, tr),
        })
      : ''
  return tr('transit.influence', {
    headline,
    house,
    esoteric: esotericGuidance(p.chakra, p.planet, tr),
    guide: p.vulnerable ? tr('transit.guide.ground') : tr('transit.guide.amplify'),
  })
}
