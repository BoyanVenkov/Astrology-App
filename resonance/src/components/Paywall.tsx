import { useEffect, useState } from 'react'
import { useAuth } from '../lib/auth'
import { useT } from '../lib/i18n'
import type { MessageKey } from '../lib/locales/en'
import { PRO_PRICING } from '../lib/premium'
import {
  buyPackage,
  fetchProPackages,
  freeTrialDays,
  linkRevenueCatUser,
  restoreEntitlement,
  type ProPackages,
} from '../lib/revenuecat'
import { LockIcon } from './icons'

interface PaywallProps {
  onClose: () => void
  reason?: string
  /** Open the sign-in sheet — a purchase needs an account. */
  onNeedAuth?: () => void
}

const FEATURE_KEYS: MessageKey[] = [
  'pay.feat.compat',
  'pay.feat.chakra',
  'pay.feat.practice',
  'pay.feat.tarot',
  'pay.feat.horoscope',
  'pay.feat.oracle',
  'pay.feat.journal',
]

export function Paywall({ onClose, reason, onNeedAuth }: PaywallProps) {
  const t = useT()
  const { status, user } = useAuth()
  const needsAuth = status !== 'signed-in'
  const [plan, setPlan] = useState<'monthly' | 'yearly'>('yearly')
  const [busy, setBusy] = useState<'buy' | 'restore' | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [packages, setPackages] = useState<ProPackages | null>(null)

  // Real store pricing once the offering loads — the plan strings below are
  // just the placeholder shown before that (or if RevenueCat isn't configured).
  useEffect(() => {
    let cancelled = false
    void fetchProPackages().then((p) => {
      if (!cancelled) setPackages(p)
    })
    return () => {
      cancelled = true
    }
  }, [])

  const monthlyPkg = packages?.monthly ?? null
  const yearlyPkg = packages?.annual ?? null
  const monthlyPrice = monthlyPkg?.product.priceString ?? PRO_PRICING.monthly
  const yearlyPrice = yearlyPkg?.product.priceString ?? PRO_PRICING.yearly
  const yearlyPerMonth =
    yearlyPkg?.product.pricePerMonthString ?? PRO_PRICING.yearlyPerMonth
  const savePct =
    monthlyPkg && yearlyPkg
      ? Math.round(
          (1 - yearlyPkg.product.price / (monthlyPkg.product.price * 12)) * 100,
        )
      : PRO_PRICING.savePct
  const trialDays = freeTrialDays(yearlyPkg)
  const trial = plan === 'yearly' && trialDays > 0

  // Sign-in (elsewhere) kicks off linking the RevenueCat SDK to this account
  // in the background — it isn't guaranteed to have finished by the time
  // someone taps straight through to "buy" here. Purchasing on the wrong
  // identity attributes the entitlement to it permanently with no visible
  // sign anything went wrong, so re-confirm (idempotent, cheap if already
  // linked) and retry once before ever calling into a real purchase/restore.
  const ensureLinked = async (): Promise<boolean> => {
    if (!user?.id) return true
    if (await linkRevenueCatUser(user.id)) return true
    return linkRevenueCatUser(user.id)
  }

  const buy = async () => {
    if (needsAuth) {
      onNeedAuth?.()
      return
    }
    const pkg = plan === 'yearly' ? yearlyPkg : monthlyPkg
    if (!pkg) {
      setErr(t('pay.notAvailable'))
      return
    }
    setBusy('buy')
    setErr(null)
    if (!(await ensureLinked())) {
      setBusy(null)
      setErr(t('pay.somethingWrong'))
      return
    }
    const res = await buyPackage(pkg)
    setBusy(null)
    if (res.ok) onClose()
    else if (!res.cancelled) setErr(res.error ?? t('pay.somethingWrong'))
  }

  const restore = async () => {
    if (needsAuth) {
      onNeedAuth?.()
      return
    }
    setBusy('restore')
    setErr(null)
    if (!(await ensureLinked())) {
      setBusy(null)
      setErr(t('pay.somethingWrong'))
      return
    }
    const ok = await restoreEntitlement()
    setBusy(null)
    if (ok) onClose()
    else setErr(t('pay.nothingToRestore'))
  }

  const priceWithPeriod =
    plan === 'yearly'
      ? t('pay.perYear', { price: yearlyPrice })
      : t('pay.perMonth', { price: monthlyPrice })

  const cta = needsAuth
    ? t('pay.ctaSignIn')
    : trial
      ? t('pay.ctaTrial', { n: trialDays })
      : t('pay.ctaMonthly', { price: priceWithPeriod })

  const terms = trial
    ? t('pay.termsFreeTrial', { n: trialDays, yearly: yearlyPrice, perMonth: yearlyPerMonth })
    : plan === 'yearly'
      ? t('pay.termsTrial', { yearly: yearlyPrice, perMonth: yearlyPerMonth })
      : t('pay.termsMonthly', { monthly: monthlyPrice })
  const pct = savePct > 0 ? savePct : PRO_PRICING.savePct

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col justify-end bg-midnight-void/70 backdrop-blur-sm sm:justify-center sm:p-6"
      onClick={onClose}
    >
      <div
        className="glass-panel mx-auto max-h-[100dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-b-none p-6 sm:max-h-[92dvh] sm:rounded-b-[1.25rem]"
        onClick={(e) => e.stopPropagation()}
        style={{ paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))' }}
      >
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-white/20" />
        <div className="flex items-center gap-2">
          <LockIcon className="h-4 w-4 text-gold-300" />
          <p className="eyebrow">{t('pay.eyebrow')}</p>
        </div>
        <h2 className="mt-1 font-serif text-2xl text-gilded">
          {reason ?? t('pay.title')}
        </h2>

        <ul className="mt-4 flex flex-col gap-2 text-sm text-haze-200">
          {FEATURE_KEYS.map((k) => (
            <li key={k} className="flex gap-2">
              <span className="text-gold-300">✦</span>
              {t(k)}
            </li>
          ))}
        </ul>

        {/* yearly first: the big, preselected card — monthly is a quiet row under it */}
        <button
          type="button"
          onClick={() => setPlan('yearly')}
          aria-pressed={plan === 'yearly'}
          className={`relative mt-5 w-full rounded-[1.25rem] border p-4 text-start transition ${
            plan === 'yearly'
              ? 'border-[rgba(232,194,116,0.7)] bg-[rgba(232,194,116,0.13)] shadow-[0_0_34px_-10px_var(--rz-gold-glow)]'
              : 'border-white/12 bg-white/[0.04]'
          }`}
        >
          <span
            className="absolute -top-2.5 end-4 rounded-full px-2.5 py-0.5 text-[0.68rem] font-bold text-[#1a1206]"
            style={{ background: 'linear-gradient(180deg, var(--rz-gold-hi), var(--rz-gold))' }}
          >
            {t('pay.bestValue', { pct })}
          </span>
          <span className="flex items-center justify-between gap-3">
            <span>
              <span className="block text-[0.8rem] font-semibold text-[color:var(--rz-lilac)]">
                {t('pay.yearly')}
              </span>
              <span className="mt-0.5 block font-serif text-[1.7rem] leading-none text-[color:var(--rz-ivory)]">
                {t('pay.justPerMonth', { perMonth: yearlyPerMonth })}
              </span>
              <span className="data mt-1.5 block text-[0.78rem] text-haze-300">
                {t('pay.perYear', { price: yearlyPrice })}
              </span>
            </span>
            {trialDays > 0 && (
              <span className="shrink-0 rounded-full border border-[rgba(232,194,116,0.55)] px-3 py-1.5 text-center text-[0.78rem] font-semibold leading-tight text-gold-200">
                {t('pay.trialBadge', { n: trialDays })}
              </span>
            )}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setPlan('monthly')}
          aria-pressed={plan === 'monthly'}
          className={`mt-2 flex w-full items-center justify-between rounded-2xl border px-4 py-2.5 text-start text-[0.82rem] transition ${
            plan === 'monthly'
              ? 'border-[rgba(232,194,116,0.6)] bg-[rgba(232,194,116,0.1)] text-white'
              : 'border-white/8 bg-transparent text-haze-300'
          }`}
        >
          <span>{t('pay.monthly')}</span>
          <span className="data">{t('pay.perMonth', { price: monthlyPrice })}</span>
        </button>

        <button
          type="button"
          onClick={() => void buy()}
          disabled={busy !== null}
          className="btn-gold min-h-12 mt-4 w-full px-4 py-3.5 text-sm font-semibold transition active:scale-[0.98] disabled:opacity-50"
        >
          {busy === 'buy' ? t('pay.oneMoment') : cta}
        </button>

        <p className="mt-2.5 text-center text-[11px] leading-relaxed text-haze-500">
          {needsAuth ? t('pay.accountNote') : ''}
          {terms}
        </p>

        {err && (
          <p className="mt-2 text-center text-xs text-red-300">{err}</p>
        )}

        <div className="mt-3 flex items-center justify-between text-[11px] text-haze-400">
          <button
            type="button"
            onClick={() => void restore()}
            disabled={busy !== null}
          >
            {busy === 'restore' ? t('pay.restoreChecking') : t('pay.restore')}
          </button>
          <button type="button" onClick={onClose}>
            {t('pay.maybeLater')}
          </button>
        </div>
      </div>
    </div>
  )
}
