import { useState } from 'react'
import { useT } from '../lib/i18n'
import { INVITE_FREE_CAP, decodeInvite, encodeInvite } from '../lib/invite'
import { useEntitlements } from '../lib/premium'
import { shareText } from '../lib/share'
import { track } from '../lib/analytics'
import { useAppStore } from '../store/useAppStore'

/**
 * "Compare charts with a friend": share your code, enter theirs. Entering a
 * code adds that person with your pair's full reading unlocked — free, for
 * up to INVITE_FREE_CAP people — so every invite is also a reason to install.
 */
export function InvitePanel({ onRedeemed }: { onRedeemed: (id: string) => void }) {
  const t = useT()
  const { isPro } = useEntitlements()
  const profile = useAppStore((s) => s.profile)
  const myName = useAppStore((s) => s.extras.myName)
  const invites = useAppStore((s) => s.extras.invites)
  const addPerson = useAppStore((s) => s.addPerson)
  const patch = useAppStore((s) => s.patchExtras)
  const [name, setName] = useState(myName ?? '')
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<string | null>(null)

  if (!profile) return null
  const left = Math.max(0, INVITE_FREE_CAP - invites.length)

  const share = async () => {
    const n = name.trim()
    if (!n) return setError(t('inv.needName'))
    setError(null)
    patch((e) => ({ ...e, myName: n }))
    await shareText(t('inv.message', { code: encodeInvite(n, profile) }), 'invite')
  }

  const redeem = () => {
    const person = decodeInvite(code)
    if (!person) return setError(t('inv.bad'))
    const known = invites.includes(person.id)
    if (!isPro && !known && left === 0) return setError(t('inv.full', { n: INVITE_FREE_CAP }))
    setError(null)
    addPerson(person)
    if (!known) patch((e) => ({ ...e, invites: [...e.invites, person.id] }))
    track('invite_redeemed')
    setCode('')
    setDone(person.name)
    onRedeemed(person.id)
  }

  return (
    <section className="glass-panel w-full p-4 text-start">
      <h3 className="px-1 font-serif text-[1.2rem] text-[color:var(--rz-ivory)]">{t('inv.title')}</h3>
      <p className="mt-1 px-1 text-[0.85rem] leading-relaxed text-haze-300">
        {isPro ? t('inv.subPro') : t('inv.sub', { n: INVITE_FREE_CAP })}
      </p>

      <label className="mt-4 block px-1 text-[0.78rem] font-semibold text-[color:var(--rz-lilac)]">{t('inv.yourName')}</label>
      <div className="mt-1.5 flex gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={24}
          placeholder={t('inv.namePh')}
          className="field-input min-w-0 flex-1"
        />
        <button type="button" onClick={() => void share()} className="btn-primary shrink-0 px-4 py-2.5 text-[0.88rem]">
          ↗ {t('inv.share')}
        </button>
      </div>

      <label className="mt-4 block px-1 text-[0.78rem] font-semibold text-[color:var(--rz-lilac)]">{t('inv.enter')}</label>
      <div className="mt-1.5 flex gap-2">
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="RZ-…"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          className="field-input data min-w-0 flex-1"
        />
        <button
          type="button"
          onClick={redeem}
          disabled={!code.trim()}
          className="btn-ghost shrink-0 rounded-full px-4 py-2.5 text-[0.88rem] disabled:opacity-40"
        >
          {t('inv.open')}
        </button>
      </div>

      {error && <p className="mt-2 px-1 text-[0.82rem] text-[#f4a3a3]">{error}</p>}
      {done && !error && <p className="mt-2 px-1 text-[0.82rem] text-[#9fe0c8]">{t('inv.done', { name: done })}</p>}
      {!isPro && (
        <p className="mt-3 px-1 text-[0.75rem] text-haze-500">{t('inv.left', { n: left, total: INVITE_FREE_CAP })}</p>
      )}
    </section>
  )
}
