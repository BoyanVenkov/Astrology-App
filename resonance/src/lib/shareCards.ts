import { GOLD, H, IVORY, LILAC, SANS, SERIF, W, drawSvg, shareCanvas, storyCanvas, wrapText } from './share'

/** The four share cards: card of the day, a badge, cosmic signature, the week. */

export async function shareDailyCard(o: {
  svg: SVGSVGElement | null
  eyebrow: string
  name: string
  keywords: string
  line: string
  gilded?: string
  caption: string
}) {
  const canvas = await storyCanvas(async (ctx) => {
    ctx.fillStyle = LILAC
    ctx.font = `600 36px ${SANS}`
    ctx.fillText(o.eyebrow.toUpperCase(), W / 2, 210)
    const cw = 520
    const ch = (cw * 340) / 200
    if (o.gilded) {
      ctx.shadowColor = 'rgba(232,194,116,0.85)'
      ctx.shadowBlur = 60
      ctx.fillStyle = GOLD
      ctx.beginPath()
      ctx.roundRect((W - cw) / 2 - 8, 270 - 8, cw + 16, ch + 16, 46)
      ctx.fill()
      ctx.shadowBlur = 0
    }
    if (o.svg) await drawSvg(ctx, o.svg, (W - cw) / 2, 270, cw, ch)
    let y = 270 + ch + 120
    ctx.fillStyle = GOLD
    ctx.font = `600 84px ${SERIF}`
    ctx.fillText(o.name, W / 2, y)
    y += 64
    ctx.fillStyle = 'rgba(246,238,221,0.65)'
    ctx.font = `500 34px ${SANS}`
    ctx.fillText(o.keywords, W / 2, y)
    if (o.gilded) {
      y += 60
      ctx.fillStyle = GOLD
      ctx.font = `600 34px ${SANS}`
      ctx.fillText(`✦ ${o.gilded}`, W / 2, y)
    }
    ctx.fillStyle = IVORY
    ctx.font = `400 42px ${SERIF}`
    wrapText(ctx, o.line, W / 2, y + 90, 860, 58, 4)
  })
  await shareCanvas(canvas, o.caption, 'card')
}

export async function shareBadge(o: { mark: string; name: string; desc: string; earned: string; eyebrow: string; caption: string }) {
  const canvas = await storyCanvas((ctx) => {
    ctx.fillStyle = LILAC
    ctx.font = `600 36px ${SANS}`
    ctx.fillText(o.eyebrow.toUpperCase(), W / 2, 420)
    const cx = W / 2
    const cy = 760
    ctx.shadowColor = 'rgba(232,194,116,0.6)'
    ctx.shadowBlur = 70
    const disc = ctx.createRadialGradient(cx, cy - 60, 20, cx, cy, 230)
    disc.addColorStop(0, '#3a2f68')
    disc.addColorStop(1, '#0d1028')
    ctx.fillStyle = disc
    ctx.beginPath()
    ctx.arc(cx, cy, 230, 0, Math.PI * 2)
    ctx.fill()
    ctx.shadowBlur = 0
    ctx.strokeStyle = GOLD
    ctx.lineWidth = 10
    ctx.stroke()
    ctx.strokeStyle = 'rgba(232,194,116,0.25)'
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.arc(cx, cy, 262, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillStyle = '#f6dc9c'
    ctx.font = `600 ${o.mark.length > 2 ? 120 : 190}px ${SERIF}`
    ctx.textBaseline = 'middle'
    ctx.fillText(o.mark, cx, cy + 8)
    ctx.textBaseline = 'alphabetic'
    ctx.fillStyle = GOLD
    ctx.font = `600 78px ${SERIF}`
    let y = wrapText(ctx, o.name, W / 2, 1150, 900, 88, 2)
    ctx.fillStyle = IVORY
    ctx.font = `400 40px ${SANS}`
    y = wrapText(ctx, o.desc, W / 2, y + 30, 820, 56, 3)
    ctx.fillStyle = GOLD
    ctx.font = `600 36px ${SANS}`
    ctx.fillText(`✦ ${o.earned}`, W / 2, y + 50)
  })
  await shareCanvas(canvas, o.caption, 'badge')
}

export async function shareSignature(o: {
  eyebrow: string
  rows: { glyph: string; label: string; value: string }[]
  line: string
  caption: string
}) {
  const canvas = await storyCanvas((ctx) => {
    ctx.fillStyle = LILAC
    ctx.font = `600 36px ${SANS}`
    ctx.fillText(o.eyebrow.toUpperCase(), W / 2, 330)
    let y = 560
    for (const r of o.rows) {
      ctx.fillStyle = '#f6dc9c'
      ctx.font = `400 150px ${SERIF}`
      ctx.fillText(r.glyph, W / 2, y)
      ctx.fillStyle = 'rgba(246,238,221,0.6)'
      ctx.font = `600 32px ${SANS}`
      ctx.fillText(r.label.toUpperCase(), W / 2, y + 66)
      ctx.fillStyle = GOLD
      ctx.font = `600 66px ${SERIF}`
      ctx.fillText(r.value, W / 2, y + 140)
      y += 380
    }
    ctx.fillStyle = IVORY
    ctx.font = `400 40px ${SERIF}`
    wrapText(ctx, o.line, W / 2, Math.min(y - 40, H - 330), 860, 56, 3)
  }, '#3a2a5e')
  await shareCanvas(canvas, o.caption, 'signature')
}

export async function shareWeek(o: {
  eyebrow: string
  title: string
  stats: { value: string; label: string }[]
  lines: string[]
  /** One per day, Monday → Sunday: a bright day, a heavier one, or no check-in. */
  bars?: ('bright' | 'dim' | null)[]
  caption: string
}) {
  const canvas = await storyCanvas((ctx) => {
    if (o.bars?.length) {
      // the week's moods as seven pillars, above the brand footer
      const bw = 64
      const gap = 30
      const x0 = W / 2 - (o.bars.length * bw + (o.bars.length - 1) * gap) / 2
      const base = H - 300
      o.bars.forEach((b, i) => {
        const h = b ? 230 : 60
        const g = ctx.createLinearGradient(0, base - h, 0, base)
        if (b === 'bright') {
          g.addColorStop(0, '#f6dc9c')
          g.addColorStop(1, GOLD)
        } else if (b === 'dim') {
          g.addColorStop(0, LILAC)
          g.addColorStop(1, '#6f78bd')
        } else {
          g.addColorStop(0, 'rgba(255,255,255,0.12)')
          g.addColorStop(1, 'rgba(255,255,255,0.12)')
        }
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.roundRect(x0 + i * (bw + gap), base - h, bw, h, bw / 2)
        ctx.fill()
      })
    }
    ctx.fillStyle = LILAC
    ctx.font = `600 36px ${SANS}`
    ctx.fillText(o.eyebrow.toUpperCase(), W / 2, 300)
    ctx.fillStyle = GOLD
    ctx.font = `600 92px ${SERIF}`
    let y = wrapText(ctx, o.title, W / 2, 420, 900, 104, 2)
    const colW = W / o.stats.length
    o.stats.forEach((s, i) => {
      const x = colW * i + colW / 2
      ctx.fillStyle = '#f6dc9c'
      ctx.font = `600 110px ${SERIF}`
      ctx.fillText(s.value, x, y + 160)
      ctx.fillStyle = 'rgba(246,238,221,0.65)'
      ctx.font = `500 32px ${SANS}`
      ctx.fillText(s.label, x, y + 215)
    })
    y += 340
    ctx.fillStyle = IVORY
    ctx.font = `400 42px ${SERIF}`
    for (const l of o.lines) y = wrapText(ctx, l, W / 2, y, 860, 58, 3) + 34
  })
  await shareCanvas(canvas, o.caption, 'week')
}
