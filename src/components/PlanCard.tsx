import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Flame,
  Info,
  RefreshCw,
  Sparkles,
  Star,
  Store,
  Truck,
  Users,
  Utensils,
} from 'lucide-react';
import { DietPreference, MealPlan, TierType } from '../types';
import { formatInr } from '../utils/storage';

interface PlanCardProps {
  plan: MealPlan;
  groupSize: number;
  budget: number;
  onSwap: (tier: TierType) => void;
  onSelect: (plan: MealPlan) => void;
}

const TIER_META: Record<
  TierType,
  {
    label: string;
    badgeBg: string;
    badgeText: string;
    borderAccent: string;
    ringAccent: string;
    icon: React.ReactNode;
  }
> = {
  comfort: {
    label: '1. Comfort Zone',
    badgeBg: 'bg-amber-50 border-amber-200/90',
    badgeText: 'text-amber-900',
    borderAccent: 'border-amber-200/80',
    ringAccent: 'ring-amber-300/60',
    icon: <Flame className="h-3.5 w-3.5 text-amber-600" />,
  },
  adjacent: {
    label: '2. Adjacent Discovery',
    badgeBg: 'bg-orange-50 border-orange-200/90',
    badgeText: 'text-[#C85300]',
    borderAccent: 'border-orange-200',
    ringAccent: 'ring-orange-300/60',
    icon: <Compass className="h-3.5 w-3.5 text-[#FC8019]" />,
  },
  wildcard: {
    label: '3. Wildcard Quest',
    badgeBg: 'bg-violet-50 border-violet-200/90',
    badgeText: 'text-violet-900',
    borderAccent: 'border-violet-200',
    ringAccent: 'ring-violet-300/60',
    icon: <Sparkles className="h-3.5 w-3.5 text-[#6C3BF5]" />,
  },
};

function dietDotColor(tag: DietPreference): string {
  switch (tag) {
    case 'veg':
      return 'bg-emerald-600';
    case 'nonveg':
      return 'bg-rose-600';
    case 'jain':
      return 'bg-amber-500';
    case 'vegan':
      return 'bg-teal-600';
  }
}

export const PlanCard: React.FC<PlanCardProps> = ({
  plan,
  groupSize,
  budget,
  onSwap,
  onSelect,
}) => {
  const [showBreakdown, setShowBreakdown] = useState(false);
  const meta = TIER_META[plan.tier];
  const isDineout = plan.candidate.mode === 'dineout';

  return (
    <article
      id={`plan-card-${plan.tier}`}
      className={`flex flex-col justify-between rounded-2xl border bg-white p-5 shadow-xs transition-all hover:shadow-md ${
        plan.recommendedForDial
          ? `${meta.borderAccent} ring-2 ${meta.ringAccent}`
          : meta.borderAccent
      }`}
    >
      <div>
        {/* Top Row: Tier Badge + Dial Fit + Swap */}
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-extrabold ${meta.badgeBg} ${meta.badgeText}`}
            >
              {meta.icon}
              {meta.label}
            </span>
            {plan.recommendedForDial && (
              <span className="rounded-full bg-neutral-900 px-2 py-0.5 text-[10px] font-bold text-white">
                Dial Sweet Spot
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={plan.alternativeCount <= 1}
            onClick={() => onSwap(plan.tier)}
            className="inline-flex shrink-0 items-center gap-1 rounded-full border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-xs font-bold text-neutral-700 transition hover:border-neutral-300 hover:bg-neutral-100 hover:text-neutral-900 disabled:cursor-not-allowed disabled:opacity-45"
            title={
              plan.alternativeCount > 1
                ? 'Swap to another budget-locked option in this tier'
                : 'Only 1 venue fits current filters & budget'
            }
          >
            <RefreshCw className="h-3 w-3" />
            <span>
              Swap{' '}
              {plan.alternativeCount > 1
                ? `${plan.currentAlternativeIndex + 1}/${plan.alternativeCount}`
                : ''}
            </span>
          </button>
        </div>

        {/* Format + Honest Dietary / Discovery Chips */}
        <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
          <span
            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold ${
              isDineout
                ? 'bg-[#6C3BF5]/10 text-[#6C3BF5]'
                : 'bg-[#FC8019]/10 text-[#C85300]'
            }`}
          >
            {isDineout ? (
              <>
                <Store className="h-3 w-3" /> Dineout · {plan.candidate.distanceKm} km (
                {plan.candidate.etaOrWalkMins} min walk)
              </>
            ) : (
              <>
                <Truck className="h-3 w-3" /> Delivery · ~{plan.candidate.etaOrWalkMins}{' '}
                mins
              </>
            )}
          </span>

          {plan.candidate.isPureVeg && (
            <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
              Pure-Veg Kitchen
            </span>
          )}
          {plan.candidate.supportsJain && (
            <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
              Jain
            </span>
          )}
          {plan.pricingTierUsed === 'combo' && (
            <span className="rounded-md bg-neutral-100 px-2 py-0.5 text-[11px] font-semibold text-neutral-700">
              Value Portion
            </span>
          )}
        </div>

        {/* Restaurant Name, Cuisine & Illustrative Rating */}
        <div className="mb-3.5 flex items-start justify-between gap-2">
          <div>
            <h3 className="text-lg font-extrabold leading-snug tracking-tight text-neutral-900">
              {plan.candidate.name}
            </h3>
            <p className="mt-0.5 text-xs font-medium text-neutral-500">
              {plan.candidate.cuisine} · Novelty{' '}
              <strong className="text-neutral-700">{plan.noveltyScore}/100</strong>
            </p>
          </div>
          <div
            className="flex shrink-0 flex-col items-end"
            title="Illustrative prototype catalog rating (simulated)"
          >
            <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2 py-0.5 text-xs font-bold text-white">
              <Star className="h-3 w-3 fill-white" />
              {plan.candidate.illustrativeRating.toFixed(1)}
            </span>
            <span className="mt-0.5 text-[9px] font-semibold uppercase tracking-wide text-neutral-400">
              Illustrative
            </span>
          </div>
        </div>

        {/* WorthIt Pricing Hero Box */}
        <div
          className={`mb-3.5 rounded-xl border p-3.5 ${
            isDineout
              ? 'border-violet-200/70 bg-violet-50/50'
              : 'border-orange-200/60 bg-[#FFF8F2]'
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-neutral-500">
                {isDineout ? 'Estimated Table Bill' : 'Final Payable (All-In)'}
              </span>
              <div className="mt-0.5 flex items-baseline gap-1.5">
                <span className="text-2xl font-extrabold tracking-tight text-neutral-900">
                  {isDineout ? '~' : ''}
                  {formatInr(plan.bill.finalPayable)}
                </span>
                <span className="text-xs font-bold text-neutral-600">
                  ({isDineout ? '~' : ''}
                  {formatInr(plan.bill.perPerson)}/person)
                </span>
              </div>
            </div>
            <span className="shrink-0 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-800">
              {formatInr(plan.bill.budgetRemaining)} left
            </span>
          </div>

          <p className="mt-2 flex items-start gap-1.5 text-xs font-semibold text-emerald-800">
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
            <span>{plan.valueHeadline}</span>
          </p>

          {/* Explicit Dineout Estimation & Offer Credibility Notice */}
          {isDineout && (
            <div className="mt-2.5 flex items-start gap-1.5 rounded-lg border border-violet-200/80 bg-white/80 px-2.5 py-2 text-[11px] leading-snug text-violet-950">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#6C3BF5]" />
              <span>
                <strong>Estimate only:</strong> Based on sample dishes &amp; an{' '}
                <strong>unverified illustrative offer</strong>. Actual payable is
                settled on your final restaurant bill at the venue.
              </span>
            </div>
          )}
        </div>

        {/* What You Get (Dietary-Matched Meal Plan) */}
        <div className="mb-3.5 rounded-xl border border-neutral-100 bg-[#FAF9F6] p-3">
          <div className="mb-2 flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-neutral-400">
            <span className="flex items-center gap-1">
              <Utensils className="h-3 w-3" /> Planned Order ({groupSize}{' '}
              {groupSize === 1 ? 'person' : 'people'})
            </span>
            <span className="text-neutral-600">
              {plan.tasteCompatibilityScore}% match
            </span>
          </div>
          <ul className="space-y-1.5">
            {plan.items.map((item) => (
              <li
                key={`${item.dietTag}-${item.name}`}
                className="flex items-start justify-between gap-2 text-xs text-neutral-800"
              >
                <span className="flex items-start gap-1.5 font-medium leading-snug">
                  <span
                    className={`mt-1.5 inline-block h-2 w-2 shrink-0 rounded-full ${dietDotColor(
                      item.dietTag,
                    )}`}
                    title={item.dietTag}
                  />
                  <span>
                    <strong className="font-bold">{item.qty}×</strong> {item.name}
                  </span>
                </span>
                <span className="shrink-0 font-semibold text-neutral-500">
                  {formatInr(item.qty * item.unitPrice)}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* Group Taste Compatibility Box */}
        <div className="mb-3 rounded-xl border border-neutral-200/70 bg-neutral-50/70 p-3">
          <div className="mb-1 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-neutral-800">
              <Users className="h-3.5 w-3.5 text-[#FC8019]" />
              {groupSize === 1 ? 'Taste & Diet Fit' : 'Group Compatibility'}
            </span>
            <span className="text-[11px] font-extrabold text-emerald-700">
              {plan.groupCompatibility.score}% fit
            </span>
          </div>
          <p className="text-[11px] leading-relaxed text-neutral-600">
            {plan.groupCompatibility.explanation}
          </p>
          {groupSize > 1 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {plan.groupCompatibility.memberStatuses.map((ms) => (
                <span
                  key={ms.memberId}
                  title={ms.note}
                  className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                    ms.fit === 'great'
                      ? 'bg-emerald-100/80 text-emerald-800'
                      : ms.fit === 'good'
                        ? 'bg-sky-100/80 text-sky-800'
                        : 'bg-neutral-200/80 text-neutral-700'
                  }`}
                >
                  {ms.memberName}: {ms.fit === 'great' ? 'Strong' : ms.fit === 'good' ? 'Good' : 'Balanced'}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Why This Fits */}
        <p className="mb-3 text-xs leading-relaxed text-neutral-600">
          <span className="font-bold text-neutral-800">Why this fits: </span>
          {plan.whyItFits}
        </p>

        {/* Expandable Transparent Financial Breakdown (All 7 Required Lines + Baseline) */}
        <button
          type="button"
          onClick={() => setShowBreakdown((v) => !v)}
          className="mb-3 flex w-full items-center justify-between rounded-xl border border-neutral-200 bg-white px-3 py-2 text-xs font-bold text-neutral-700 transition hover:bg-neutral-50"
        >
          <span>
            {isDineout
              ? 'View estimated bill & delivery comparison'
              : 'View full all-in bill & baseline'}
          </span>
          {showBreakdown ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
        </button>

        {showBreakdown && (
          <div className="mb-3.5 space-y-1.5 rounded-xl border border-neutral-200 bg-[#FAF9F6] p-3 text-xs text-neutral-700">
            <div className="flex justify-between">
              <span>{isDineout ? 'Estimated item subtotal' : 'Item subtotal'}</span>
              <span className="font-bold text-neutral-900">
                {formatInr(plan.bill.itemSubtotal)}
              </span>
            </div>

            <div className="flex justify-between gap-2 text-emerald-700">
              <span className="leading-tight">
                Discounts{' '}
                <span className="block text-[10px] font-medium text-neutral-500">
                  {plan.bill.discountLabel}
                </span>
              </span>
              <span className="shrink-0 font-bold">
                {plan.bill.discountAmount > 0
                  ? `−${formatInr(plan.bill.discountAmount)}`
                  : '₹0'}
              </span>
            </div>

            <div className="flex justify-between">
              <span>Packaging charges</span>
              <span className="font-semibold">
                {plan.bill.packagingCharges === 0
                  ? isDineout
                    ? '₹0 (Dine-in)'
                    : '₹0'
                  : formatInr(plan.bill.packagingCharges)}
              </span>
            </div>

            <div className="flex justify-between">
              <span>Platform fees</span>
              <span className="font-semibold">
                {plan.bill.platformFee === 0
                  ? isDineout
                    ? '₹0 (Dine-in)'
                    : '₹0'
                  : formatInr(plan.bill.platformFee)}
              </span>
            </div>

            <div className="flex justify-between">
              <span>Delivery charges</span>
              <span className="font-semibold">
                {plan.bill.deliveryCharges === 0 ? (
                  <span className="text-emerald-700">
                    {isDineout ? '₹0 (Dine-in)' : '₹0 (Simulated waiver)'}
                  </span>
                ) : (
                  formatInr(plan.bill.deliveryCharges)
                )}
              </span>
            </div>

            <div className="flex justify-between gap-2">
              <span className="leading-tight">
                Taxes
                <span className="block text-[10px] text-neutral-400">
                  {plan.bill.taxFormulaLabel}
                </span>
              </span>
              <span className="shrink-0 font-semibold">
                {formatInr(plan.bill.taxes)}
              </span>
            </div>

            <div className="mt-1.5 flex justify-between border-t border-neutral-200 pt-2 text-sm font-extrabold text-neutral-900">
              <span>{isDineout ? 'Estimated Table Bill' : 'Final Payable'}</span>
              <span>
                {isDineout ? '~' : ''}
                {formatInr(plan.bill.finalPayable)}
              </span>
            </div>

            <div className="flex justify-between text-[11px] font-semibold text-neutral-500">
              <span>Per person ({groupSize})</span>
              <span>
                {isDineout ? '~' : ''}
                {formatInr(plan.bill.perPerson)} · {formatInr(plan.bill.budgetRemaining)}{' '}
                under {formatInr(budget)} cap
              </span>
            </div>

            {isDineout && (
              <div className="rounded-lg bg-violet-50 px-2.5 py-1.5 text-[10px] leading-snug text-violet-900">
                <strong>Actual payable at restaurant:</strong> Final bill depends on
                actual dishes ordered, venue taxes/service charges, and live offer
                eligibility at settlement.
              </div>
            )}

            {/* Explicit Comparison Baseline Audit Box */}
            <div className="mt-2 rounded-lg border border-neutral-200/80 bg-white p-2.5 text-[11px]">
              <div className="flex items-center justify-between font-bold text-neutral-800">
                <span>{plan.bill.baseline.label}</span>
                <span>{formatInr(plan.bill.baseline.totalPayable)}</span>
              </div>
              <p className="mt-0.5 text-[10px] leading-snug text-neutral-500">
                {plan.bill.baseline.description}
              </p>
              {plan.bill.savingsVsBaseline > 0 && (
                <div className="mt-1 font-bold text-emerald-700">
                  Calculated difference: {formatInr(plan.bill.baseline.totalPayable)} −{' '}
                  {formatInr(plan.bill.finalPayable)} ={' '}
                  {formatInr(plan.bill.savingsVsBaseline)} lower
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Primary Action Button */}
      <button
        type="button"
        onClick={() => onSelect(plan)}
        className={`mt-1 w-full rounded-xl py-3 text-sm font-extrabold text-white shadow-xs transition active:scale-[0.99] ${
          isDineout
            ? 'bg-[#6C3BF5] hover:bg-[#5A2BE0]'
            : 'bg-[#FC8019] hover:bg-[#E56D0B]'
        }`}
      >
        {isDineout
          ? `Preview Table Booking · Est. ${formatInr(plan.bill.perPerson)}/person`
          : groupSize > 1
            ? `Preview Group Cart · ${formatInr(plan.bill.finalPayable)} All-In`
            : `Preview Order · ${formatInr(plan.bill.finalPayable)} All-In`}
      </button>
    </article>
  );
};
