import type { BirthProfile, SavedPerson } from '../types/resonance'
import { isValidTimeZone, zonedWallTimeToUtc } from './timezone'

/**
 * Compatibility invites, with no server: your code *is* your birth data,
 * packed into a short "RZ-…" string. A friend who enters it gets you added
 * to their people with your pair's full reading unlocked — free, up to
 * INVITE_FREE_CAP people — and sends their own code back so you can read it
 * too. (Pro reads everyone anyway; the code is just the quick way in.)
 */

export const INVITE_FREE_CAP = 3

const PREFIX = 'RZ-'
const RE = /RZ-[A-Za-z0-9_-]{16,}/

const toB64url = (s: string) =>
  btoa(String.fromCharCode(...new TextEncoder().encode(s)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')

const fromB64url = (s: string) => {
  const b = atob(s.replace(/-/g, '+').replace(/_/g, '/'))
  return new TextDecoder().decode(Uint8Array.from(b, (c) => c.charCodeAt(0)))
}

/** Two characters of checksum so a mistyped code fails cleanly. */
const check = (s: string) => {
  let h = 7
  for (let i = 0; i < s.length; i += 1) h = (h * 31 + s.charCodeAt(i)) % 4096
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789abcdefghijkmnopqrstuvwxyz'
  return abc[h % abc.length] + abc[Math.floor(h / abc.length) % abc.length]
}

export function encodeInvite(name: string, p: BirthProfile): string {
  const fields = [
    name.trim().slice(0, 24).replace(/~/g, ''),
    p.date.replace(/-/g, ''),
    p.timeKnown ? p.time.replace(':', '') : 'x',
    p.timeZone,
    p.lat != null ? p.lat.toFixed(2) : '',
    p.lon != null ? p.lon.toFixed(2) : '',
    (p.placeLabel ?? '').slice(0, 40).replace(/~/g, ''),
  ].join('~')
  const body = toB64url(fields)
  return `${PREFIX}${body}${check(body)}`
}

/** Read a code (or a whole pasted message containing one). Null if it isn't valid. */
export function decodeInvite(text: string): SavedPerson | null {
  // the code as written (a pasted message has the store link right after it);
  // failing that, a code someone typed with stray spaces
  const m = text.match(RE) ?? text.replace(/\s+/g, '').match(RE)
  if (!m) return null
  const raw = m[0].slice(PREFIX.length)
  const body = raw.slice(0, -2)
  if (check(body) !== raw.slice(-2)) return null
  try {
    const [name, ymd, hm, timeZone, lat, lon, place] = fromB64url(body).split('~')
    if (!name || !/^\d{8}$/.test(ymd) || !isValidTimeZone(timeZone)) return null
    const date = `${ymd.slice(0, 4)}-${ymd.slice(4, 6)}-${ymd.slice(6, 8)}`
    const timeKnown = /^\d{4}$/.test(hm)
    const time = timeKnown ? `${hm.slice(0, 2)}:${hm.slice(2)}` : '12:00'
    const [y, mo, d] = date.split('-').map(Number)
    const [h, mi] = time.split(':').map(Number)
    const utc = zonedWallTimeToUtc(y, mo, d, h, mi, timeZone)
    if (Number.isNaN(utc.getTime())) return null
    return {
      id: `inv-${check(body)}${body.slice(-6)}`,
      name,
      date,
      time,
      timeKnown,
      timeZone,
      lat: lat ? Number(lat) : undefined,
      lon: lon ? Number(lon) : undefined,
      placeLabel: place || undefined,
      utc: utc.toISOString(),
    }
  } catch {
    return null
  }
}
