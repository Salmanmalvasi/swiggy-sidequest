import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Flame,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Star,
  Store,
  Truck,
  Utensils,
} from 'lucide-react';
import { MealPlan, TierType } from '../types';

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
    subtitle: string;
    badgeBg: string;
    badgeText: string;
    borderAccent: string;
    icon: React.ReactNode;
  }
> = {
  comfort: {
    label: '1. Comfort Zone',
    subtitle: 'Familiar favorite · Optimized cart',
    badgeBg: 'bg-amber-50 border-amber-200',
    badgeText: 'text-amber-800',
    borderAccent: 'border-amber-200/80',
    icon: <Flame className="h-3.5 w-3.5 text-amber-600" />,
  },
  adjacent: {
    label: '2. Adjacent Discovery',
    subtitle: 'New restaurant · Close to your taste',
    badgeBg: 'bg-orange-50 border-orange-200',
    badgeText: 'text-[#D45B00]',
    borderAccent: 'border-orange-200',
    icon: <Compass className="h-3.5 w-3.5 text-[#FC8019]" />,
  },
  wildcard: {
    label: '3. Wildcard Quest',
    subtitle: 'New cuisine or format · Quality-gated',
    badgeBg: 'bg-violet-50 border-violet-200',
    badgeText: 'text-violet-800',
    borderAccent: 'border-violet-200',
    icon: <Sparkles className="h-3.5 w-3.5 text-violet-600" />,
  },
};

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
  const underBudget = plan.bill.allInTotal <= budget;

  return (
    <div
      className={`flex flex-col justify-between rounded-2xl border bg-white p-5 shadow-sm transition-all hover:shadow-md ${meta.borderAccent}`}
    >
      <div>
        {/* Top Row: Tier Badge + Swap */}
        <div className="mb-3 flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold ${meta.badgeBg} ${meta.badgeText}`}
          >
            {meta.icon}
            {meta.label}
          </span>
          <button
            type="button"
            onClick={() => onSwap(plan.tier)}
            className="inline-flex items-center gap-1 rounded-full border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-xs font-semibold text-neutral-600 transition hover:border-neutral-300 hover:bg-neutral-100 hover:text-neutral-900"
            title="Swap just this tier while keeping your budget lock"
          >
            <RefreshCw className="h-3 w-3" />
            Swap
          </button>
        </div>

        {/* Fulfillment + Partner Trust Chips */}
        <div className="mb-2 flex flex-wrap items-center gap-1.5">
          <span
            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide ${
              isDineout
                ? 'bg-[#6C3BF5]/10 text-[#6C3BF5]'
                : 'bg-[#FC8019]/10 text-[#D96200]'
            }`}
          >
            {isDineout ? (
              <>
                <Store className="h-3 w-3" /> Swiggy Dineout · {plan.candidate.distanceKm} km walk
              </>
            ) : (
              <>
                <Truck className="h-3 w-3" /> Delivery · {plan.candidate.etaOrWalkMins} mins
              </>
            )}
          </span>
          {plan.candidate.firstTimerCombo && (
            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
              First-Timer Combo
            </span>
          )}
          {plan.candidate.swiggySeal && (
            <span className="inline-flex items-center gap-0.5 rounded-md bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-700">
              <ShieldCheck className="h-3 w-3" /> Swiggy Seal
            </span>
          )}
        </div>

        {/* Restaurant Name & Rating */}
        <div className="mb-3 flex items-start justify-between gap-2">
          <div>
            <h3 className="text-lg font-extrabold tracking-tight text-neutral-900">
              {plan.candidate.name}
            </h3>
            <p className="text-xs font-medium text-neutral-500">
              {plan.candidate.cuisine} · {plan.candidate.repeatOrderRate}% repeat rate
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1 rounded-lg bg-emerald-600 px-2 py-1 text-xs font-bold text-white">
            <Star className="h-3 w-3 fill-white" />
            {plan.candidate.rating.toFixed(1)}
          </div>
        </div>

        {/* All-In Price Hero Box */}
        <div
          className={`mb-3 rounded-xl p-3.5 ${
            isDineout ? 'bg-violet-50/70' : 'bg-[#FFF7F0]'
          }`}
        >
          <div className="flex items-baseline justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                {isDineout ? 'Est. Final Table Bill' : 'Final Payable (All-In)'}
              </span>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-extrabold text-neutral-900">
                  {isDineout ? '~' : ''}₹{plan.bill.allInTotal}
                </span>
                <span className="text-xs font-bold text-neutral-600">
                  (₹{plan.bill.perPerson}/person)
                </span>
              </div>
            </div>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                underBudget
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {underBudget ? `Under ₹${budget}` : 'Within 3% flex'}
            </span>
          </div>
          <p className="mt-1.5 flex items-center gap-1 text-xs font-semibold text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            {plan.valueHeadline}
          </p>
        </div>

        {/* Exact Items Included */}
        <div className="mb-3 rounded-xl border border-neutral-100 bg-neutral-50/70 p-3">
          <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-neutral-400">
            <span className="flex items-center gap-1">
              <Utensils className="h-3 w-3" /> What You Get ({groupSize}{' '}
              {groupSize === 1 ? 'person' : 'people'})
            </span>
            <span>{plan.matchScore}% taste match</span>
          </div>
          <ul className="space-y-1.5">
            {plan.items.map((item) => (
              <li
                key={item.name}
                className="flex items-start justify-between gap-2 text-xs text-neutral-800"
              >
                <span className="flex items-start gap-1.5 font-medium">
                  <span
                    className={`mt-1 inline-block h-2 w-2 shrink-0 rounded-full ${
                      item.isVeg ? 'bg-emerald-600' : 'bg-rose-600'
                    }`}
                  />
                  <span>
                    <strong>{item.qty}×</strong> {item.name}
                  </span>
                </span>
                <span className="shrink-0 font-semibold text-neutral-500">
                  ₹{item.qty * item.unitPrice}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* Why It Fits */}
        <p className="mb-3 text-xs leading-relaxed text-neutral-600">
          <span className="font-bold text-neutral-800">Why this fits: </span>
          {plan.whyItFits}
        </p>

        {/* Expandable Bill Breakdown */}
        <button
          type="button"
          onClick={() => setShowBreakdown((v) => !v)}
          className="mb-3 flex w-full items-center justify-between rounded-lg border border-neutral-200 px-3 py-2 text-xs font-semibold text-neutral-600 transition hover:bg-neutral-50"
        >
          <span>View transparent bill breakdown</span>
          {showBreakdown ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
        </button>

        {showBreakdown && (
          <div className="mb-3 space-y-1 rounded-xl border border-neutral-200 bg-neutral-50 p-3 text-xs text-neutral-600">
            <div className="flex justify-between">
              <span>Menu subtotal</span>
              <span className="font-semibold text-neutral-800">₹{plan.bill.menuSubtotal}</span>
            </div>
            <div className="flex justify-between text-emerald-700">
              <span>{isDineout ? 'Student Rewards Dineout Off' : 'Auto-applied Coupon'}</span>
              <span className="font-bold">−₹{plan.bill.couponOrDineoutSavings}</span>
            </div>
            {!isDineout && (
              <>
                <div className="flex justify-between">
                  <span>Restaurant packaging</span>
                  <span>₹{plan.bill.packagingFee}</span>
                </div>
                <div className="flex justify-between">
                  <span>Delivery fee</span>
                  <span>
                    {plan.bill.deliveryFee === 0 ? (
                      <span className="font-semibold text-emerald-700">FREE (One Lite)</span>
                    ) : (
                      `₹${plan.bill.deliveryFee}`
                    )}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Platform fee</span>
                  <span>₹{plan.bill.platformFee}</span>
                </div>
              </>
            )}
            <div className="flex justify-between">
              <span>GST (5% food {isDineout ? '' : '+ 18% fee'})</span>
              <span>₹{plan.bill.gst}</span>
            </div>
            <div className="mt-1 flex justify-between border-t border-neutral-200 pt-1.5 font-extrabold text-neutral-900">
              <span>All-In Payable</span>
              <span>
                {isDineout ? '~' : ''}₹{plan.bill.allInTotal}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Primary Action */}
      <button
        type="button"
        onClick={() => onSelect(plan)}
        className={`mt-1 w-full rounded-xl py-3 text-sm font-extrabold text-white shadow-sm transition active:scale-[0.99] ${
          isDineout
            ? 'bg-[#6C3BF5] hover:bg-[#5B2DE0]'
            : 'bg-[#FC8019] hover:bg-[#E8700E]'
        }`}
      >
        {isDineout
          ? `Book Table for ${groupSize} (~₹${plan.bill.perPerson}/person)`
          : groupSize > 1
            ? `Load Group Cart · ₹${plan.bill.allInTotal} All-In`
            : `Load Cart & Pay · ₹${plan.bill.allInTotal} All-In`}
      </button>
    </div>
  );
};
