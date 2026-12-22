import React, { useState } from 'react';
import { Calendar, Check, CreditCard, ShieldCheck } from 'lucide-react';
import { daysUntil, formatFullDate } from '../../lib/date';
import { useFitZone } from '../../store/useFitZoneStore';
import type { MembershipPlan, MembershipTierId } from '../../types';
import { Modal } from '../ui/Modal';

export function MembershipView() {
  const { db, currentUser, renewOrSwitchMembership } = useFitZone();
  const [billing, setBilling] = useState<'monthly' | 'annual'>('monthly');
  const [checkoutPlan, setCheckoutPlan] = useState<MembershipPlan | null>(null);
  const [paymentMethod, setPaymentMethod] = useState('Visa •••• 4821');
  const [cardLast4, setCardLast4] = useState('4821');

  if (!currentUser) return null;

  const activeTier = db.membershipPlans.find((p) => p.id === currentUser.membershipTierId);
  const remainingDays = daysUntil(currentUser.membershipExpiry);
  const userPayments = db.payments.filter((p) => p.userId === currentUser.id);

  const handleConfirmPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkoutPlan) return;
    const label =
      paymentMethod === 'New Card'
        ? `Card •••• ${cardLast4.replace(/\D/g, '').slice(-4) || '0000'}`
        : paymentMethod;
    renewOrSwitchMembership(checkoutPlan.id, billing, label);
    setCheckoutPlan(null);
  };

  return (
    <div className="space-y-6 animate-view-enter">
      {/* Current Membership Summary */}
      <section className="flex flex-col gap-5 rounded-2xl border border-white/10 bg-[#111315] p-6 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-xs font-medium text-[#A3FF12]">
            {remainingDays >= 0 ? 'Active Membership' : 'Expired Membership'} · {activeTier?.name ?? 'Basic'} Tier
          </p>
          <h2 className="mt-1 font-display text-3xl font-bold text-[#F4F5F6]">
            {activeTier?.name} Plan
          </h2>
          <p className="mt-1.5 flex items-center gap-2 text-sm text-[#9DA3AE] tabular-nums">
            <Calendar className="h-4 w-4 text-[#A3FF12]" />
            <span>
              {remainingDays >= 0
                ? `Valid until ${formatFullDate(currentUser.membershipExpiry)} (${remainingDays} days remaining)`
                : `Expired on ${formatFullDate(currentUser.membershipExpiry)}`}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {activeTier && (
            <button
              type="button"
              onClick={() => setCheckoutPlan(activeTier)}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#A3FF12] px-5 text-sm font-semibold text-[#08090A] hover:bg-[#B6FF42] whitespace-nowrap shrink-0"
            >
              <CreditCard className="h-4 w-4" />
              Renew Membership
            </button>
          )}
        </div>
      </section>

      {/* Billing Cycle Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-2xl font-bold text-[#F4F5F6]">Membership Plans</h3>
          <p className="text-xs text-[#9DA3AE]">Choose the training access level that fits your weekly schedule.</p>
        </div>
        <div className="flex items-center gap-1 rounded-xl border border-white/8 bg-[#111315] p-1">
          <button
            type="button"
            onClick={() => setBilling('monthly')}
            className={`rounded-lg px-4 py-1.5 text-xs font-medium transition-colors ${
              billing === 'monthly' ? 'bg-[#A3FF12] text-[#08090A]' : 'text-[#9DA3AE]'
            }`}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setBilling('annual')}
            className={`rounded-lg px-4 py-1.5 text-xs font-medium transition-colors ${
              billing === 'annual' ? 'bg-[#A3FF12] text-[#08090A]' : 'text-[#9DA3AE]'
            }`}
          >
            Annual (2 mo free)
          </button>
        </div>
      </div>

      {/* Plans Comparison Grid */}
      <section className="grid gap-5 lg:grid-cols-3">
        {db.membershipPlans.map((plan) => {
          const isCurrent = plan.id === currentUser.membershipTierId;
          const displayPrice = billing === 'annual' ? plan.annualPrice : plan.monthlyPrice;
          return (
            <div
              key={plan.id}
              className={`flex flex-col justify-between rounded-2xl border p-6 transition-colors ${
                plan.highlighted
                  ? 'border-[#A3FF12]/60 bg-[#141714]'
                  : 'border-white/8 bg-[#111315]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-display text-3xl font-bold text-[#F4F5F6]">{plan.name}</h4>
                  <span className="text-xs text-[#A3FF12] font-medium">
                    {isCurrent ? 'Current plan' : plan.highlighted ? 'Recommended' : ''}
                  </span>
                </div>
                <p className="mt-1.5 text-sm text-[#9DA3AE]">{plan.tagline}</p>

                <div className="mt-6 flex items-baseline gap-1.5 border-y border-white/8 py-5 tabular-nums">
                  <span className="font-display text-5xl font-extrabold text-[#F4F5F6]">
                    ${displayPrice}
                  </span>
                  <span className="text-xs text-[#9DA3AE]">
                    / {billing === 'annual' ? 'year' : 'month'}
                  </span>
                </div>

                <div className="mt-4 space-y-1 text-xs text-[#C8CDD5]">
                  <div>Access: <span className="text-[#F4F5F6] font-medium">{plan.maxBookingsPerWeek}</span></div>
                  <div>Coaching: <span className="text-[#F4F5F6] font-medium">{plan.coachingSessions}</span></div>
                </div>

                <ul className="mt-5 space-y-2.5 text-sm text-[#C8CDD5]">
                  {plan.features.map((feat, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#A3FF12]" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => setCheckoutPlan(plan)}
                className={`mt-7 h-11 w-full rounded-xl text-sm font-semibold transition-colors ${
                  plan.highlighted || isCurrent
                    ? 'bg-[#A3FF12] text-[#08090A] hover:bg-[#B6FF42]'
                    : 'border border-white/12 bg-[#171A1E] text-[#F4F5F6] hover:border-[#A3FF12]/50'
                }`}
              >
                {isCurrent ? `Renew ${plan.name}` : `Switch to ${plan.name}`}
              </button>
            </div>
          );
        })}
      </section>

      {/* Payment History */}
      <section className="overflow-hidden rounded-2xl border border-white/8 bg-[#111315]">
        <div className="border-b border-white/8 px-6 py-4">
          <h3 className="font-display text-2xl font-bold text-[#F4F5F6]">Payment History</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead>
              <tr className="border-b border-white/6 text-xs text-[#6B7280]">
                <th className="px-6 py-3 font-medium">Invoice</th>
                <th className="px-4 py-3 font-medium">Plan</th>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium">Method</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-6 py-3 text-right font-medium">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {userPayments.map((p) => (
                <tr key={p.id} className="hover:bg-white/[0.02]">
                  <td className="px-6 py-3.5 font-mono text-xs text-[#F4F5F6] tabular-nums">
                    {p.invoiceNo}
                  </td>
                  <td className="px-4 py-3.5 text-[#C8CDD5]">{p.planName}</td>
                  <td className="px-4 py-3.5 text-xs text-[#9DA3AE] tabular-nums">
                    {formatFullDate(p.date)}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-[#9DA3AE]">{p.method}</td>
                  <td className="px-4 py-3.5 text-xs font-medium text-[#A3FF12]">{p.status}</td>
                  <td className="px-6 py-3.5 text-right font-mono text-xs font-semibold text-[#F4F5F6] tabular-nums">
                    ${p.amount.toFixed(2)}
                  </td>
                </tr>
              ))}
              {userPayments.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-sm text-[#6B7280]">
                    No invoices recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Renewal / Upgrade Modal */}
      <Modal
        open={Boolean(checkoutPlan)}
        onClose={() => setCheckoutPlan(null)}
        title={checkoutPlan ? `Confirm ${checkoutPlan.name} Plan` : 'Confirm Plan'}
        subtitle={`Billing cycle: ${billing} · Instant access renewal`}
      >
        {checkoutPlan && (
          <form onSubmit={handleConfirmPayment} className="space-y-4">
            <div className="rounded-xl border border-white/8 bg-[#171A1E] p-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-[#9DA3AE]">Selected Tier</span>
                <span className="font-semibold text-[#F4F5F6]">{checkoutPlan.name}</span>
              </div>
              <div className="mt-2 flex items-center justify-between text-sm tabular-nums">
                <span className="text-[#9DA3AE]">Duration</span>
                <span className="text-[#F4F5F6]">
                  {billing === 'annual' ? '365 days' : '30 days'}
                </span>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-white/8 pt-3 text-base font-bold tabular-nums">
                <span>Total Due</span>
                <span className="text-[#A3FF12]">
                  ${billing === 'annual' ? checkoutPlan.annualPrice : checkoutPlan.monthlyPrice}.00
                </span>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs text-[#C8CDD5]">Payment Method</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#171A1E] px-3.5 py-2.5 text-sm text-[#F4F5F6] focus:border-[#A3FF12] focus:outline-none"
              >
                <option value="Visa •••• 4821">Visa •••• 4821</option>
                <option value="Apple Pay">Apple Pay</option>
                <option value="Google Pay">Google Pay</option>
                <option value="New Card">New Card</option>
              </select>
            </div>

            {paymentMethod === 'New Card' && (
              <div>
                <label className="mb-1.5 block text-xs text-[#C8CDD5]">Last 4 digits (demo checkout)</label>
                <input
                  type="text"
                  maxLength={4}
                  value={cardLast4}
                  onChange={(e) => setCardLast4(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#171A1E] px-3.5 py-2.5 font-mono text-sm text-[#F4F5F6] focus:border-[#A3FF12] focus:outline-none"
                />
              </div>
            )}

            <div className="flex items-center gap-2 text-xs text-[#9DA3AE]">
              <ShieldCheck className="h-4 w-4 text-[#A3FF12]" />
              Local test transaction: generates a receipt and extends your membership expiry immediately.
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-[#A3FF12] py-3 text-sm font-semibold text-[#08090A] hover:bg-[#B6FF42]"
            >
              Complete Renewal
            </button>
          </form>
        )}
      </Modal>
    </div>
  );
}
