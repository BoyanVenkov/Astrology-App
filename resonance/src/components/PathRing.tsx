import type { ReactNode } from 'react'
import { Aura } from './Aura'
import { computeAura } from '../lib/aura'
import { chakraColor } from '../lib/resonanceData'
import { glowColor } from '../lib/progress'
import { usePath } from '../lib/usePath'
import { useAppStore } from '../store/useAppStore'
import type { ChakraKey } from '../types/resonance'

interface PathRingProps {
  size: number
  /** 0–1 through the current level. */
  progress: number
  chakra: ChakraKey
  /** Ring thickness in px (scaled for small sizes by default). */
  stroke?: number
  className?: string
  /** Show this glow (a key from AURA_GLOWS) instead of the one the user wears. */
  glow?: string | null
  children?: ReactNode
}

/**
 * The aura as an avatar: the user's own aura, tinted with the colour of their
 * level's chakra (or the glow they chose to wear), inside a ring that fills
 * with Light toward the next level.
 */
export function PathRing({ size, progress, chakra, stroke, className = '', glow, children }: PathRingProps) {
  const sessionLog = useAppStore((s) => s.sessionLog)
  const moodLog = useAppStore((s) => s.moodLog)
  const covered = useAppStore((s) => s.streakGuard.covered)
  const worn = useAppStore((s) => s.auraGlow)
  const { level } = usePath()
  const color = chakraColor(chakra)
  const glowHue = glowColor(glow === undefined ? worn : glow, glow === undefined ? level.index : 99)
  const aura = { ...computeAura(chakra, sessionLog, moodLog, covered), hue: glowHue ?? color }

  const w = stroke ?? Math.max(3, Math.round(size * 0.05))
  const r = size / 2 - w / 2 - 1
  const c = 2 * Math.PI * r
  const p = Math.max(0.02, Math.min(1, progress))

  return (
    <span
      className={`relative inline-grid shrink-0 place-items-center ${className}`}
      style={{ width: size, height: size }}
    >
      <svg
        aria-hidden
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="absolute inset-0 -rotate-90"
      >
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.09)" strokeWidth={w} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={glowHue ?? color}
          strokeWidth={w}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - p)}
          style={{
            transition: 'stroke-dashoffset 900ms cubic-bezier(0.22, 1, 0.36, 1)',
            filter: `drop-shadow(0 0 ${Math.round(w * 1.4)}px ${glowHue ?? color})`,
          }}
        />
      </svg>
      {glowHue && (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-full"
          style={{
            background: `radial-gradient(circle, color-mix(in srgb, ${glowHue} 45%, transparent) 0%, transparent 62%)`,
          }}
        />
      )}
      <span
        className="pointer-events-none relative block"
        style={{ width: Math.round(size * 0.86), height: Math.round(size * 0.86) }}
      >
        <Aura state={aura} size={Math.round(size * 0.86)} className="h-full w-full" />
      </span>
      {children}
    </span>
  )
}
