import { useEffect } from 'react'
import { useAppStore } from '../store/useAppStore'
import { glowColor } from './progress'
import { usePath } from './usePath'

/**
 * The aura glow a user wears (unlocked by levels, picked in You → Path) tints
 * the app's *atmosphere*: the bottom menu's active tab, the ✦ Practice orb,
 * the Today hero's moonlight and rings, and the ambient sky behind every tab.
 *
 * Text, gold buttons and card surfaces never change, so readability and the
 * brand stay intact. Every consumer reads these variables with a fallback
 * (`var(--rz-aura, var(--rz-gold))` and so on), so with no glow worn the
 * variables are simply absent and the app looks exactly as before.
 */

const VARS = [
  '--rz-aura',
  '--rz-aura-hi',
  '--rz-aura-lo',
  '--rz-aura-text',
  '--rz-aura-soft',
  '--rz-aura-glow',
  '--rz-aura-tab',
  '--rz-aura-tab2',
  '--rz-aura-line',
  '--rz-aura-bloom',
  '--rz-aura-bloom2',
  '--rz-aura-wash',
] as const

const rgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.replace('#', ''), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

const mix = (hex: string, to: [number, number, number], amt: number): string => {
  const [r, g, b] = rgb(hex)
  const m = (a: number, t: number) => Math.round(a + (t - a) * amt)
  return `rgb(${m(r, to[0])}, ${m(g, to[1])}, ${m(b, to[2])})`
}

export function auraVars(hex: string): Record<(typeof VARS)[number], string> {
  const [r, g, b] = rgb(hex)
  const a = (x: number) => `rgba(${r}, ${g}, ${b}, ${x})`
  return {
    '--rz-aura': hex,
    '--rz-aura-hi': mix(hex, [255, 255, 255], 0.55),
    '--rz-aura-lo': mix(hex, [20, 12, 8], 0.35),
    // lifted toward white so the active tab label stays easy to read
    '--rz-aura-text': mix(hex, [255, 255, 255], 0.35),
    '--rz-aura-soft': a(0.17),
    '--rz-aura-glow': a(0.45),
    '--rz-aura-tab': a(0.22),
    '--rz-aura-tab2': a(0.07),
    '--rz-aura-line': a(0.4),
    '--rz-aura-bloom': a(0.26),
    '--rz-aura-bloom2': a(0.09),
    '--rz-aura-wash': a(0.2),
  }
}

/** Mount once (Layout): publishes the worn glow as CSS variables, or clears them. */
export function useAuraTheme(): void {
  const worn = useAppStore((s) => s.auraGlow)
  const { level } = usePath()
  const color = glowColor(worn, level.index)

  useEffect(() => {
    const root = document.documentElement
    if (color) {
      const vars = auraVars(color)
      for (const k of VARS) root.style.setProperty(k, vars[k])
      root.dataset.aura = worn ?? ''
    } else {
      for (const k of VARS) root.style.removeProperty(k)
      delete root.dataset.aura
    }
  }, [color, worn])
}
