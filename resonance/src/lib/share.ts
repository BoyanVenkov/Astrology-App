import { Capacitor } from '@capacitor/core'
import { Directory, Filesystem } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'
import { track } from './analytics'

/**
 * Share cards (v24): 1080 × 1920 story images drawn on a canvas — the
 * card of the day, a badge, your cosmic signature, the week — each with the
 * app's name and store link, shared through the system share sheet.
 */

export const STORE_URL = 'https://play.google.com/store/apps/details?id=com.venkovdigital.resonance'

export const W = 1080
export const H = 1920
export const SERIF = '"Fraunces Variable", "Noto Serif", "Noto Serif Devanagari", serif'
export const SANS = '"Inter Variable", "Noto Sans", system-ui, sans-serif'
export const GOLD = '#e8c274'
export const IVORY = '#f6eedd'
export const LILAC = '#b9a9ff'

async function fontsReady() {
  try {
    await Promise.all([
      document.fonts.load(`600 80px ${SERIF}`),
      document.fonts.load(`500 40px ${SANS}`),
    ])
  } catch {
    /* draw with fallbacks */
  }
}

/** A star field the same every time (seeded), so shares look consistent. */
function stars(ctx: CanvasRenderingContext2D) {
  let seed = 7
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  for (let i = 0; i < 220; i++) {
    const r = rnd() * 2.2 + 0.4
    ctx.globalAlpha = 0.15 + rnd() * 0.6
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.arc(rnd() * W, rnd() * H, r, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1
}

/** Wrap text into lines that fit `maxWidth`; returns the y after the last line. */
export function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 12,
): number {
  const words = text.split(/\s+/)
  const lines: string[] = []
  let line = ''
  for (const w of words) {
    const test = line ? `${line} ${w}` : w
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line)
      line = w
    } else line = test
  }
  if (line) lines.push(line)
  const shown = lines.slice(0, maxLines)
  if (lines.length > maxLines) shown[maxLines - 1] = `${shown[maxLines - 1].replace(/\s+\S*$/, '')}…`
  shown.forEach((l, i) => ctx.fillText(l, x, y + i * lineHeight))
  return y + shown.length * lineHeight
}

/** Draw an on-screen SVG element (e.g. the tarot card face) into the canvas. */
export function drawSvg(ctx: CanvasRenderingContext2D, svg: SVGSVGElement, x: number, y: number, w: number, h: number) {
  return new Promise<void>((resolve) => {
    const clone = svg.cloneNode(true) as SVGSVGElement
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
    clone.setAttribute('width', String(w))
    clone.setAttribute('height', String(h))
    const src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(clone))}`
    const img = new Image()
    img.onload = () => {
      ctx.drawImage(img, x, y, w, h)
      resolve()
    }
    img.onerror = () => resolve()
    img.src = src
  })
}

/** A story canvas: night background, your content, then the brand footer. */
export async function storyCanvas(
  draw: (ctx: CanvasRenderingContext2D) => Promise<void> | void,
  accent = '#2a2356',
): Promise<HTMLCanvasElement> {
  await fontsReady()
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')!
  const bg = ctx.createLinearGradient(0, 0, 0, H)
  bg.addColorStop(0, '#0d1030')
  bg.addColorStop(0.55, '#070919')
  bg.addColorStop(1, '#030409')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, W, H)
  const glow = ctx.createRadialGradient(W / 2, 640, 40, W / 2, 640, 900)
  glow.addColorStop(0, accent)
  glow.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, W, H)
  stars(ctx)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  await draw(ctx)
  // footer: the brand and where to get it
  ctx.textAlign = 'center'
  ctx.fillStyle = GOLD
  ctx.font = `600 54px ${SERIF}`
  ctx.fillText('Resonance', W / 2, H - 170)
  ctx.fillStyle = 'rgba(246,238,221,0.7)'
  ctx.font = `500 32px ${SANS}`
  ctx.fillText('Astrology · tarot · chakras  ·  Google Play', W / 2, H - 112)
  return canvas
}

/** Hand a finished canvas to the system share sheet (or download on the web). */
export async function shareCanvas(canvas: HTMLCanvasElement, text: string, what: string): Promise<void> {
  const dataUrl = canvas.toDataURL('image/png')
  track('share', { what })
  const body = `${text}\n${STORE_URL}`
  if (Capacitor.isNativePlatform()) {
    const file = await Filesystem.writeFile({
      path: `resonance-${what}-${Date.now()}.png`,
      data: dataUrl.split(',')[1],
      directory: Directory.Cache,
    })
    await Share.share({ text: body, files: [file.uri], dialogTitle: 'Resonance' })
    return
  }
  const blob = await (await fetch(dataUrl)).blob()
  const file = new File([blob], `resonance-${what}.png`, { type: 'image/png' })
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean }
  if (nav.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file], text: body }).catch(() => undefined)
    return
  }
  const a = document.createElement('a')
  a.href = dataUrl
  a.download = `resonance-${what}.png`
  a.click()
}

/** Just text + the link (invites). */
export async function shareText(text: string, what: string): Promise<void> {
  track('share', { what })
  const body = `${text}\n${STORE_URL}`
  if (Capacitor.isNativePlatform()) {
    await Share.share({ text: body, dialogTitle: 'Resonance' })
    return
  }
  if (navigator.share) await navigator.share({ text: body }).catch(() => undefined)
  else await navigator.clipboard?.writeText(body).catch(() => undefined)
}
