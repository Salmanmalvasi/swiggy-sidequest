import React from 'react';
import {
  Flame,
  IndianRupee,
  Sparkles,
  Store,
  Truck,
  Wallet,
} from 'lucide-react';
import { MealPlan, TierType } from '../types';
import { formatInr } from '../utils/storage';

interface ComparisonSummaryProps {
  plans: MealPlan[];
  groupSize: number;
  budget: number;
  onJumpToTier: (tier: TierType) => void;
}

const TIER_SHORT: Record<TierType, { title: string; dot: string }> = {
  comfort: { title: 'Comfort Zone', dot: 'bg-amber-500' },
  adjacent: { title: 'Adjacent Discovery', dot: 'bg-[#FC8019]' },
  wildcard: { title: 'Wildcard Quest', dot: 'bg-[#6C3BF5]' },
};

function noveltyDescriptor(score: number): string {
  if (score <= 30) return 'Familiar';
  if (score <= 65) return 'Adjacent';
  return 'Adventurous';
}

export const ComparisonSummary: React.FC<ComparisonSummaryProps> = ({
  plans,
  groupSize,
  budget,
  onJumpToTier,
}) => {
  if (plans.length === 0) return null;

  // Dynamically identify Cheapest, Most Familiar, and Most Adventurous from active plans
  const cheapestPlan = plans.reduce((best, p) =>
    p.bill.finalPayable < best.bill.finalPayable ? p : best,
  );
  const mostFamiliarPlan = plans.reduce((best, p) =>
    p.noveltyScore < best.noveltyScore ? p : best,
  );
  const mostAdventurousPlan = plans.reduce((best, p) =>
    p.noveltyScore > best.noveltyScore ? p : best,
  );

  return (
    <section
      aria-label="Plan comparison summary"
      className="mb-6 overflow-hidden rounded-2xl border border-neutral-200/90 bg-white shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-100 bg-[#FAF9F6] px-4 py-3 sm:px-5">
        <div>
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-neutral-800">
            At-a-Glance WorthIt Comparison
          </h2>
          <p className="text-[11px] text-neutral-500">
            All {plans.length} plans stay within your {formatInr(budget)} cap (
            {formatInr(Number((budget / groupSize).toFixed(2)))}/person)
          </p>
        </div>

        {/* Highlight Legend Pills */}
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-emerald-800">
            <IndianRupee className="h-3 w-3" />
            Cheapest: {cheapestPlan.candidate.name}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-amber-800">
            <Flame className="h-3 w-3" />
            Most Familiar: {mostFamiliarPlan.candidate.name}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2.5 py-1 text-violet-800">
            <Sparkles className="h-3 w-3" />
            Most Adventurous: {mostAdventurousPlan.candidate.name}
          </span>
        </div>
      </div>

      {/* Desktop Compact Table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-neutral-100 text-[11px] font-bold uppercase tracking-wider text-neutral-400">
              <th className="px-5 py-2.5">Plan &amp; Venue</th>
              <th className="px-3 py-2.5">Format</th>
              <th className="px-3 py-2.5">Total Cost</th>
              <th className="px-3 py-2.5">Per Person</th>
              <th className="px-3 py-2.5">Novelty</th>
              <th className="px-3 py-2.5">Compatibility</th>
              <th className="px-5 py-2.5 text-right">Budget Left</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {plans.map((plan) => {
              const isCheapest = plan.tier === cheapestPlan.tier;
              const isFamiliar = plan.tier === mostFamiliarPlan.tier;
              const isAdventurous = plan.tier === mostAdventurousPlan.tier;
              const isDineout = plan.candidate.mode === 'dineout';

              return (
                <tr
                  key={plan.tier}
                  onClick={() => onJumpToTier(plan.tier)}
                  className="cursor-pointer transition hover:bg-[#FAF9F6]"
                >
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2">
                      <span
                        className={`h-2 w-2 shrink-0 rounded-full ${TIER_SHORT[plan.tier].dot}`}
                      />
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-extrabold text-neutral-900">
                            {plan.candidate.name}
                          </span>
                          {isCheapest && (
                            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800">
                              Cheapest
                            </span>
                          )}
                          {isFamiliar && (
                            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-800">
                              Most Familiar
                            </span>
                          )}
                          {isAdventurous && (
                            <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-extrabold text-violet-800">
                              Most Adventurous
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-neutral-500">
                          {TIER_SHORT[plan.tier].title} · {plan.candidate.cuisine}
                        </div>
                      </div>
                    </div>
                  </td>

                  <td className="px-3 py-3">
                    <span
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold ${
                        isDineout
                          ? 'bg-violet-50 text-[#6C3BF5]'
                          : 'bg-orange-50 text-[#C85300]'
                      }`}
                    >
                      {isDineout ? (
                        <>
                          <Store className="h-3 w-3" /> Dineout
                        </>
                      ) : (
                        <>
                          <Truck className="h-3 w-3" /> Delivery
                        </>
                      )}
                    </span>
                  </td>

                  <td className="px-3 py-3">
                    <div className="font-extrabold text-neutral-900">
                      {isDineout ? 'Est. ' : ''}
                      {formatInr(plan.bill.finalPayable)}
                    </div>
                    <div className="text-[10px] text-neutral-400">
                      {isDineout ? 'Est. table bill' : 'All-in locked'}
                    </div>
                  </td>

                  <td className="px-3 py-3 font-bold text-neutral-800">
                    {isDineout ? '~' : ''}
                    {formatInr(plan.bill.perPerson)}
                  </td>

                  <td className="px-3 py-3">
                    <div className="flex items-center gap-1.5">
                      <span className="font-extrabold text-neutral-900">
                        {plan.noveltyScore}/100
                      </span>
                      <span className="text-[11px] text-neutral-500">
                        · {noveltyDescriptor(plan.noveltyScore)}
                      </span>
                    </div>
                  </td>

                  <td className="px-3 py-3">
                    <div className="flex items-center gap-1.5">
                      <div className="h-1.5 w-14 overflow-hidden rounded-full bg-neutral-200">
                        <div
                          className="h-full rounded-full bg-emerald-500"
                          style={{ width: `${plan.tasteCompatibilityScore}%` }}
                        />
                      </div>
                      <span className="font-bold text-neutral-800">
                        {plan.tasteCompatibilityScore}%
                      </span>
                    </div>
                  </td>

                  <td className="px-5 py-3 text-right">
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 font-extrabold text-emerald-700">
                      <Wallet className="h-3 w-3" />
                      {formatInr(plan.bill.budgetRemaining)} left
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Compact Comparison Cards */}
      <div className="divide-y divide-neutral-100 md:hidden">
        {plans.map((plan) => {
          const isCheapest = plan.tier === cheapestPlan.tier;
          const isFamiliar = plan.tier === mostFamiliarPlan.tier;
          const isAdventurous = plan.tier === mostAdventurousPlan.tier;
          const isDineout = plan.candidate.mode === 'dineout';

          return (
            <button
              key={plan.tier}
              type="button"
              onClick={() => onJumpToTier(plan.tier)}
              className="block w-full px-4 py-3.5 text-left transition hover:bg-[#FAF9F6]"
            >
              <div className="mb-1.5 flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`h-2 w-2 rounded-full ${TIER_SHORT[plan.tier].dot}`}
                    />
                    <span className="text-xs font-extrabold text-neutral-900">
                      {plan.candidate.name}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-neutral-500">
                    {TIER_SHORT[plan.tier].title} · {plan.candidate.cuisine}
                  </div>
                </div>
                <span
                  className={`inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold ${
                    isDineout
                      ? 'bg-violet-50 text-[#6C3BF5]'
                      : 'bg-orange-50 text-[#C85300]'
                  }`}
                >
                  {isDineout ? 'Dineout' : 'Delivery'}
                </span>
              </div>

              {(isCheapest || isFamiliar || isAdventurous) && (
                <div className="mb-2 flex flex-wrap gap-1">
                  {isCheapest && (
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800">
                      Cheapest
                    </span>
                  )}
                  {isFamiliar && (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-800">
                      Most Familiar
                    </span>
                  )}
                  {isAdventurous && (
                    <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-extrabold text-violet-800">
                      Most Adventurous
                    </span>
                  )}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 rounded-xl bg-neutral-50 p-2.5 text-[11px]">
                <div>
                  <div className="text-[10px] text-neutral-400">Total / Per Person</div>
                  <div className="font-extrabold text-neutral-900">
                    {isDineout ? '~' : ''}
                    {formatInr(plan.bill.finalPayable)}{' '}
                    <span className="font-semibold text-neutral-500">
                      ({formatInr(plan.bill.perPerson)}/p)
                    </span>
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-neutral-400">Budget Remaining</div>
                  <div className="font-extrabold text-emerald-700">
                    {formatInr(plan.bill.budgetRemaining)} left
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-neutral-400">Novelty Level</div>
                  <div className="font-bold text-neutral-800">
                    {plan.noveltyScore}/100 · {noveltyDescriptor(plan.noveltyScore)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-neutral-400">Taste Compatibility</div>
                  <div className="font-bold text-neutral-800">
                    {plan.tasteCompatibilityScore}% group match
                  </div>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
