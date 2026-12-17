import React, { useMemo, useState } from 'react';
import {
  Compass,
  GraduationCap,
  SlidersHorizontal,
  Sparkles,
  Store,
  Terminal,
  Users,
} from 'lucide-react';
import { ConfirmActionModal, FeedbackCheckInModal } from './components/ActionModals';
import { McpDrawer } from './components/McpDrawer';
import { PlanCard } from './components/PlanCard';
import { INITIAL_USER_PROFILE } from './data/catalog';
import { generateSideQuestPlans } from './engine/sidequestEngine';
import { DietMode, McpTraceEntry, MealPlan, SideQuestRequest, TierType, UserTasteProfile } from './types';

const PRESETS: { label: string; req: SideQuestRequest }[] = [
  {
    label: '4 Friends · ₹1,000 (Hostel Dinner)',
    req: { groupSize: 4, budget: 1000, diet: 'mixed', openToDineout: true, studentRewards: true },
  },
  {
    label: 'Solo Late-Night · ₹250',
    req: { groupSize: 1, budget: 250, diet: 'nonveg', openToDineout: false, studentRewards: true },
  },
  {
    label: '2 Friends · ₹600 (Weekend Treat)',
    req: { groupSize: 2, budget: 600, diet: 'veg', openToDineout: true, studentRewards: true },
  },
];

export default function App() {
  const [req, setReq] = useState<SideQuestRequest>(PRESETS[0].req);
  const [profile, setProfile] = useState<UserTasteProfile>(INITIAL_USER_PROFILE);
  const [swapOffsets, setSwapOffsets] = useState<Record<TierType, number>>({
    comfort: 0,
    adjacent: 0,
    wildcard: 0,
  });

  const [selectedPlan, setSelectedPlan] = useState<MealPlan | null>(null);
  const [feedbackPlan, setFeedbackPlan] = useState<MealPlan | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [mcpDrawerOpen, setMcpDrawerOpen] = useState(false);
  const [mcpToken, setMcpToken] = useState('');

  const plans = useMemo(
    () => generateSideQuestPlans(req, profile, swapOffsets),
    [req, profile, swapOffsets],
  );

  const traces: McpTraceEntry[] = useMemo(() => {
    const modeStatus = mcpToken ? 'live' : 'simulated';
    const base: McpTraceEntry[] = [
      {
        id: 't1',
        server: 'mcp.swiggy.com/food',
        tool: 'get_food_orders',
        args: `{"limit": 20, "user": "${profile.name}"}`,
        latencyMs: 112,
        status: modeStatus,
      },
      {
        id: 't2',
        server: 'mcp.swiggy.com/food',
        tool: 'search_restaurants',
        args: `{"diet": "${req.diet}", "maxPerPerson": ${Math.round(req.budget / req.groupSize)}}`,
        latencyMs: 148,
        status: modeStatus,
      },
      {
        id: 't3',
        server: 'mcp.swiggy.com/food',
        tool: 'fetch_food_coupons + get_food_cart',
        args: `{"studentRewards": ${req.studentRewards}, "groupSize": ${req.groupSize}, "budgetCap": ${req.budget}}`,
        latencyMs: 96,
        status: modeStatus,
      },
    ];
    if (req.openToDineout) {
      base.push({
        id: 't4',
        server: 'mcp.swiggy.com/dineout',
        tool: 'search_restaurants_dineout + get_available_slots',
        args: `{"guests": ${req.groupSize}, "radiusKm": 2.0, "studentDiscountPct": 20}`,
        latencyMs: 134,
        status: modeStatus,
      });
    }
    return base;
  }, [req, profile.name, mcpToken]);

  function handleSwap(tier: TierType) {
    setSwapOffsets((prev) => ({ ...prev, [tier]: prev[tier] + 1 }));
  }

  function handleFeedbackSubmit(plan: MealPlan, verdict: 'loved' | 'okay' | 'regret') {
    setProfile((prev) => {
      const delta = verdict === 'loved' ? 0.12 : verdict === 'okay' ? 0.0 : -0.14;
      const nextNovelty = Math.max(0.15, Math.min(0.95, Number((prev.noveltyAppetite + delta).toFixed(2))));
      const prevAffinity = prev.topCuisines[plan.candidate.cuisineCluster] ?? 0.2;
      const nextAffinity =
        verdict === 'loved'
          ? Math.min(0.98, prevAffinity + 0.35)
          : verdict === 'regret'
            ? Math.max(0.05, prevAffinity - 0.15)
            : prevAffinity;

      const updatedOrdered =
        verdict === 'loved' && !prev.orderedRestaurantIds.includes(plan.candidate.id)
          ? [...prev.orderedRestaurantIds, plan.candidate.id]
          : prev.orderedRestaurantIds;

      return {
        ...prev,
        noveltyAppetite: nextNovelty,
        topCuisines: {
          ...prev.topCuisines,
          [plan.candidate.cuisineCluster]: Number(nextAffinity.toFixed(2)),
        },
        orderedRestaurantIds: updatedOrdered,
        completedSideQuests: prev.completedSideQuests + 1,
        successfulDiscoveries:
          verdict === 'loved' ? prev.successfulDiscoveries + 1 : prev.successfulDiscoveries,
      };
    });

    setFeedbackPlan(null);
    setToast(
      verdict === 'loved'
        ? `Profile updated! ${plan.candidate.cuisine} boosted & Novelty Appetite increased.`
        : verdict === 'okay'
          ? `Got it — we’ll keep your Novelty steady and explore a different flavor next time.`
          : `Noted — tightened your Novelty dial & flagged value feedback for ${plan.candidate.name}.`,
    );
    setTimeout(() => setToast(null), 5000);
  }

  const perPersonBudget = Math.round(req.budget / req.groupSize);

  return (
    <div className="min-h-screen pb-16">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-neutral-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FC8019] text-white shadow-sm">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-extrabold tracking-tight text-neutral-900">
                  Swiggy SideQuest
                </span>
                <span className="hidden rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-[#D45B00] sm:inline-block">
                  Food for Thought 2.0
                </span>
              </div>
              <p className="text-[11px] font-medium text-neutral-500">
                Budget-locked discovery · Delivery + Combos + Dineout
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Live Novelty Profile Pill */}
            <div className="hidden items-center gap-2 rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1.5 text-xs sm:flex">
              <Sparkles className="h-3.5 w-3.5 text-[#FC8019]" />
              <span className="font-semibold text-neutral-600">Novelty Dial:</span>
              <span className="font-extrabold text-neutral-900">
                {Math.round(profile.noveltyAppetite * 100)}%
              </span>
              <span className="text-neutral-300">|</span>
              <span className="font-semibold text-emerald-700">
                {profile.successfulDiscoveries}/{profile.completedSideQuests} hits
              </span>
            </div>

            <button
              type="button"
              onClick={() => setMcpDrawerOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-neutral-800 bg-neutral-900 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-neutral-800"
            >
              <Terminal className="h-3.5 w-3.5 text-[#FC8019]" />
              <span>Swiggy MCP</span>
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
            </button>
          </div>
        </div>
      </header>

      {/* Toast Notification */}
      {toast && (
        <div className="mx-auto mt-4 max-w-6xl px-4 sm:px-6">
          <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-900 shadow-xs">
            <span>{toast}</span>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
        {/* Hero + 5-Second Brief Control Panel */}
        <section className="mb-7 rounded-3xl border border-neutral-200/90 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-neutral-900 sm:text-3xl">
                New food. Zero checkout shock.
              </h1>
              <p className="mt-1 text-sm text-neutral-600">
                Tell us your exact all-in budget. We’ll return <strong>3 complete plans</strong>—taxes, packaging, platform fee &amp; Student Rewards already baked in.
              </p>
            </div>

            {/* Quick Scenario Presets */}
            <div className="flex flex-wrap gap-1.5">
              {PRESETS.map((p) => {
                const active =
                  req.groupSize === p.req.groupSize && req.budget === p.req.budget;
                return (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      setReq(p.req);
                      setSwapOffsets({ comfort: 0, adjacent: 0, wildcard: 0 });
                    }}
                    className={`rounded-full border px-3 py-1 text-xs font-bold transition ${
                      active
                        ? 'border-[#FC8019] bg-[#FC8019] text-white'
                        : 'border-neutral-200 bg-neutral-50 text-neutral-700 hover:border-neutral-300'
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4-Column Control Grid */}
          <div className="grid gap-4 rounded-2xl bg-[#F8F7F4] p-4 sm:grid-cols-2 lg:grid-cols-4">
            {/* Group Size */}
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-neutral-500">
                <Users className="h-3.5 w-3.5" /> Group Size
              </label>
              <div className="grid grid-cols-6 gap-1">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() =>
                      setReq((r) => ({
                        ...r,
                        groupSize: n,
                        budget: Math.max(n * 180, Math.round((r.budget / r.groupSize) * n / 50) * 50),
                      }))
                    }
                    className={`rounded-lg py-2 text-xs font-extrabold transition ${
                      req.groupSize === n
                        ? 'bg-neutral-900 text-white shadow-xs'
                        : 'bg-white text-neutral-700 hover:bg-neutral-100'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>

            {/* All-In Budget */}
            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-neutral-500">
                <span className="flex items-center gap-1">
                  <SlidersHorizontal className="h-3.5 w-3.5" /> All-In Budget
                </span>
                <span className="font-extrabold text-[#FC8019]">
                  ₹{req.budget} (₹{perPersonBudget}/head)
                </span>
              </div>
              <input
                type="range"
                min={req.groupSize * 180}
                max={req.groupSize * 450}
                step={50}
                value={req.budget}
                onChange={(e) => setReq((r) => ({ ...r, budget: Number(e.target.value) }))}
                className="mt-1.5 w-full accent-[#FC8019]"
              />
              <div className="flex justify-between text-[10px] font-semibold text-neutral-400">
                <span>₹{req.groupSize * 180}</span>
                <span>Taxes &amp; fees included</span>
                <span>₹{req.groupSize * 450}</span>
              </div>
            </div>

            {/* Dietary Preference */}
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-neutral-500">
                Dietary Split
              </label>
              <div className="grid grid-cols-3 gap-1">
                {(['veg', 'mixed', 'nonveg'] as DietMode[]).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setReq((r) => ({ ...r, diet: d }))}
                    className={`rounded-lg py-2 text-xs font-bold capitalize transition ${
                      req.diet === d
                        ? 'bg-neutral-900 text-white'
                        : 'bg-white text-neutral-700 hover:bg-neutral-100'
                    }`}
                  >
                    {d === 'nonveg' ? 'Non-Veg' : d}
                  </button>
                ))}
              </div>
            </div>

            {/* Ecosystem Toggles */}
            <div className="flex flex-col justify-center gap-2">
              <label className="flex cursor-pointer items-center justify-between rounded-xl bg-white px-3 py-2 text-xs font-bold text-neutral-800 shadow-2xs">
                <span className="flex items-center gap-1.5">
                  <Store className="h-3.5 w-3.5 text-[#6C3BF5]" />
                  Open to Dineout (≤2 km)
                </span>
                <input
                  type="checkbox"
                  checked={req.openToDineout}
                  onChange={(e) =>
                    setReq((r) => ({ ...r, openToDineout: e.target.checked }))
                  }
                  className="h-4 w-4 accent-[#6C3BF5]"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between rounded-xl bg-white px-3 py-2 text-xs font-bold text-neutral-800 shadow-2xs">
                <span className="flex items-center gap-1.5">
                  <GraduationCap className="h-3.5 w-3.5 text-[#FC8019]" />
                  Swiggy Student Rewards
                </span>
                <input
                  type="checkbox"
                  checked={req.studentRewards}
                  onChange={(e) =>
                    setReq((r) => ({ ...r, studentRewards: e.target.checked }))
                  }
                  className="h-4 w-4 accent-[#FC8019]"
                />
              </label>
            </div>
          </div>
        </section>

        {/* The 3 Pre-Priced Meal Plans */}
        <section>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-neutral-500">
              Your 3 Budget-Locked Plans for {req.groupSize}{' '}
              {req.groupSize === 1 ? 'Person' : 'Friends'} · Cap ₹{req.budget}
            </h2>
            <span className="text-xs font-semibold text-neutral-500">
              No cart-clearing popups · Compare Delivery &amp; Dineout side by side
            </span>
          </div>

          <div className="grid gap-5 lg:grid-cols-3">
            {plans.map((plan) => (
              <PlanCard
                key={`${plan.tier}-${plan.candidate.id}`}
                plan={plan}
                groupSize={req.groupSize}
                budget={req.budget}
                onSwap={handleSwap}
                onSelect={(p) => setSelectedPlan(p)}
              />
            ))}
          </div>
        </section>
      </main>

      {/* Modals & Drawers */}
      <ConfirmActionModal
        plan={selectedPlan}
        groupSize={req.groupSize}
        onClose={() => setSelectedPlan(null)}
        onTriggerFeedback={(p) => {
          setSelectedPlan(null);
          setFeedbackPlan(p);
        }}
      />

      <FeedbackCheckInModal
        plan={feedbackPlan}
        onClose={() => setFeedbackPlan(null)}
        onSubmitFeedback={handleFeedbackSubmit}
      />

      <McpDrawer
        open={mcpDrawerOpen}
        onClose={() => setMcpDrawerOpen(false)}
        traces={traces}
        mcpToken={mcpToken}
        onSaveToken={(tok) => {
          setMcpToken(tok);
          setMcpDrawerOpen(false);
          setToast(
            tok
              ? 'Swiggy MCP Bearer token saved — bridge calls enabled.'
              : 'Cleared token — running in instant Demo Campus Mode.',
          );
          setTimeout(() => setToast(null), 4000);
        }}
      />
    </div>
  );
}
