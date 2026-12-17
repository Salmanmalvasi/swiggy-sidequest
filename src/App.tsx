import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  Compass,
  Info,
  SlidersHorizontal,
  Sparkles,
  Store,
  Tag,
  Terminal,
  Users,
} from 'lucide-react';
import {
  ConfirmActionModal,
  FeedbackCheckInModal,
  TasteLoopModal,
} from './components/ActionModals';
import { ComparisonSummary } from './components/ComparisonSummary';
import { GroupTastePanel } from './components/GroupTastePanel';
import { InspectorDrawer } from './components/InspectorDrawer';
import { PlanCard } from './components/PlanCard';
import {
  DEFAULT_MEMBERS_POOL,
  DEFAULT_REQUEST,
  INITIAL_USER_PROFILE,
  SCENARIO_PRESETS,
} from './data/catalog';
import {
  computeSuccessfulDiscoveryRate,
  evaluateFeedbackAndUpdateProfile,
  generateSideQuestPlans,
  getNoveltyDialLabel,
} from './engine/sidequestEngine';
import {
  ConceptualPayloadPreview,
  GroupMember,
  MealPlan,
  PostOrderFeedbackAnswers,
  SideQuestRequest,
  SimulatedOrderRecord,
  TierType,
  UserTasteProfile,
} from './types';
import {
  clearPersistedPrototypeState,
  formatInr,
  loadPersistedProfile,
  loadPersistedRequest,
  savePersistedProfile,
  savePersistedRequest,
} from './utils/storage';

const MIN_PER_PERSON = 150;
const MAX_PER_PERSON = 500;
const QUICK_PER_PERSON_OPTIONS = [200, 250, 300, 400];

const TIER_LABELS: Record<TierType, string> = {
  comfort: '1. Comfort Zone',
  adjacent: '2. Adjacent Discovery',
  wildcard: '3. Wildcard Quest',
};

function resizeMembers(existing: GroupMember[], nextSize: number): GroupMember[] {
  if (nextSize <= existing.length) {
    return existing.slice(0, nextSize);
  }
  const result = [...existing];
  for (let i = existing.length; i < nextSize; i += 1) {
    const template = DEFAULT_MEMBERS_POOL[i] || {
      id: `m-${i + 1}`,
      name: `Friend ${i + 1}`,
      diet: i % 2 === 0 ? 'nonveg' : 'veg',
      hardRestrictions: [],
      favoriteCuisines: ['North Indian'],
      noveltyPreference: 50,
    };
    result.push({
      ...template,
      hardRestrictions: [...template.hardRestrictions],
      favoriteCuisines: [...template.favoriteCuisines],
    });
  }
  return result;
}

export default function App() {
  const [req, setReq] = useState<SideQuestRequest>(() =>
    loadPersistedRequest(DEFAULT_REQUEST),
  );
  const [profile, setProfile] = useState<UserTasteProfile>(() =>
    loadPersistedProfile(INITIAL_USER_PROFILE),
  );
  const [swapOffsets, setSwapOffsets] = useState<Record<TierType, number>>({
    comfort: 0,
    adjacent: 0,
    wildcard: 0,
  });

  const [selectedPlan, setSelectedPlan] = useState<MealPlan | null>(null);
  const [feedbackOrder, setFeedbackOrder] = useState<SimulatedOrderRecord | null>(null);
  const [tasteLoopOpen, setTasteLoopOpen] = useState(false);
  const [inspectorOpen, setInspectorOpen] = useState(false); // Collapsed by default
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    savePersistedProfile(profile);
  }, [profile]);

  useEffect(() => {
    savePersistedRequest(req);
  }, [req]);

  const result = useMemo(
    () => generateSideQuestPlans(req, profile, swapOffsets),
    [req, profile, swapOffsets],
  );

  const dialInfo = useMemo(
    () => getNoveltyDialLabel(req.noveltyDial),
    [req.noveltyDial],
  );

  const perPersonBudget = Number((req.budget / req.groupSize).toFixed(2));
  const minTotalBudget = req.groupSize * MIN_PER_PERSON;
  const maxTotalBudget = req.groupSize * MAX_PER_PERSON;
  const sdr = computeSuccessfulDiscoveryRate(profile);
  const unratedOrderCount = profile.orderHistory.filter((o) => !o.feedbackSubmitted).length;

  const conceptualPayloads: ConceptualPayloadPreview[] = useMemo(() => {
    const activeMembers = req.members.slice(0, req.groupSize);
    const items: ConceptualPayloadPreview[] = [
      {
        id: 'p-1',
        domain: 'food-discovery',
        operation: 'local_catalog_filter_and_rank',
        requestSummary: JSON.stringify({
          groupSize: req.groupSize,
          budgetCapInr: req.budget,
          perPersonCapInr: perPersonBudget,
          noveltyDial: req.noveltyDial,
          hardDietaryRules: result.diagnostics.activeHardRules,
          memberCount: activeMembers.length,
        }),
        status: 'simulated-local',
        note: 'Computed deterministically in-browser over 17 illustrative venues.',
      },
      {
        id: 'p-2',
        domain: 'pricing-engine',
        operation: 'calculate_all_in_bill_with_baselines',
        requestSummary: JSON.stringify({
          simulateOffer: req.simulateOffer,
          platformFeeInr: 10,
          gstRules: '5% food+packaging, 18% platform+delivery',
          strictCapEnforced: true,
        }),
        status: 'simulated-local',
        note: 'All delivery and Dineout bills reconcile line-by-line against comparison baselines.',
      },
    ];

    if (req.openToDineout) {
      items.push({
        id: 'p-3',
        domain: 'dineout-availability',
        operation: 'simulated_dineout_slot_and_estimate',
        requestSummary: JSON.stringify({
          partySize: req.groupSize,
          maxWalkKm: 2.0,
          offerVerificationStatus: 'unverified-illustrative',
        }),
        status: 'simulated-local',
        note: 'Dineout totals are estimates; production integration would verify live partner offers.',
      });
    }
    return items;
  }, [req, perPersonBudget, result.diagnostics.activeHardRules]);

  function showToastMessage(msg: string) {
    setToast(msg);
  }

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 5500);
    return () => window.clearTimeout(id);
  }, [toast]);

  function resetSwaps() {
    setSwapOffsets({ comfort: 0, adjacent: 0, wildcard: 0 });
  }

  function handleGroupSizeChange(nextSize: number) {
    setReq((prev) => {
      const currentPerPerson = Math.round(prev.budget / prev.groupSize);
      const clampedPerPerson = Math.max(
        MIN_PER_PERSON,
        Math.min(MAX_PER_PERSON, currentPerPerson),
      );
      const syncedBudget = Math.max(
        nextSize * MIN_PER_PERSON,
        Math.min(
          nextSize * MAX_PER_PERSON,
          Math.round((clampedPerPerson * nextSize) / 10) * 10,
        ),
      );
      return {
        ...prev,
        groupSize: nextSize,
        budget: syncedBudget,
        members: resizeMembers(prev.members, nextSize),
      };
    });
    resetSwaps();
  }

  function handleTotalBudgetChange(nextBudget: number) {
    const clamped = Math.max(minTotalBudget, Math.min(maxTotalBudget, nextBudget));
    setReq((prev) => ({ ...prev, budget: clamped }));
    resetSwaps();
  }

  function handlePerPersonQuickSet(perHead: number) {
    const nextBudget = Math.max(
      minTotalBudget,
      Math.min(maxTotalBudget, perHead * req.groupSize),
    );
    setReq((prev) => ({ ...prev, budget: nextBudget }));
    resetSwaps();
  }

  function handleNoveltyDialChange(nextDial: number) {
    const clamped = Math.max(0, Math.min(100, Math.round(nextDial)));
    setReq((prev) => ({ ...prev, noveltyDial: clamped }));
    resetSwaps();
  }

  function handleUpdateMember(
    memberId: string,
    updater: (m: GroupMember) => GroupMember,
  ) {
    setReq((prev) => ({
      ...prev,
      members: prev.members.map((m) => (m.id === memberId ? updater(m) : m)),
    }));
    resetSwaps();
  }

  function handleApplyQuickDiet(mode: 'all-veg' | 'mixed' | 'all-nonveg') {
    setReq((prev) => ({
      ...prev,
      members: prev.members.map((m, idx) => {
        if (mode === 'all-veg') {
          return { ...m, diet: 'veg', hardRestrictions: [] };
        }
        if (mode === 'all-nonveg') {
          return { ...m, diet: 'nonveg', hardRestrictions: [] };
        }
        return {
          ...m,
          diet: idx % 2 === 0 ? 'nonveg' : 'veg',
          hardRestrictions: [],
        };
      }),
    }));
    resetSwaps();
  }

  function handleSyncDialToGroupAvg() {
    const active = req.members.slice(0, req.groupSize);
    if (active.length === 0) return;
    const avg = Math.round(
      active.reduce((sum, m) => sum + m.noveltyPreference, 0) / active.length,
    );
    handleNoveltyDialChange(avg);
  }

  function handleApplyPreset(presetReq: SideQuestRequest) {
    setReq({
      ...presetReq,
      members: presetReq.members.map((m) => ({
        ...m,
        hardRestrictions: [...m.hardRestrictions],
        favoriteCuisines: [...m.favoriteCuisines],
      })),
    });
    resetSwaps();
  }

  function handleSwap(tier: TierType) {
    setSwapOffsets((prev) => ({ ...prev, [tier]: prev[tier] + 1 }));
  }

  function handleSelectPlan(plan: MealPlan) {
    // Stage 1 of Discovery Funnel: Clicking / previewing a recommendation
    setProfile((prev) => ({
      ...prev,
      funnel: {
        ...prev.funnel,
        recommendationClicks: prev.funnel.recommendationClicks + 1,
      },
    }));
    setSelectedPlan(plan);
  }

  function handleConfirmOrder(
    plan: MealPlan,
    slot?: string,
  ): SimulatedOrderRecord {
    // Stage 2 of Discovery Funnel: Completing a simulated order / reservation
    const isDiscoveryTier = plan.tier === 'adjacent' || plan.tier === 'wildcard';
    const record: SimulatedOrderRecord = {
      id: `ord-${Date.now()}`,
      restaurantId: plan.candidate.id,
      restaurantName: plan.candidate.name,
      cuisine: plan.candidate.cuisine,
      cuisineCluster: plan.candidate.cuisineCluster,
      tier: plan.tier,
      mode: plan.candidate.mode,
      groupSize: req.groupSize,
      finalPayable: plan.bill.finalPayable,
      perPerson: plan.bill.perPerson,
      slot,
      createdAt: new Date().toISOString(),
      feedbackSubmitted: false,
    };

    setProfile((prev) => ({
      ...prev,
      funnel: {
        ...prev.funnel,
        completedOrders: prev.funnel.completedOrders + 1,
        completedDiscoveryOrders:
          prev.funnel.completedDiscoveryOrders + (isDiscoveryTier ? 1 : 0),
      },
      orderHistory: [record, ...prev.orderHistory],
    }));

    return record;
  }

  function handleFeedbackSubmit(
    order: SimulatedOrderRecord,
    answers: PostOrderFeedbackAnswers,
  ) {
    // Stage 3 of Discovery Funnel: Verified post-order feedback -> updates persistent profile & SDR
    const { nextProfile, nextNoveltyDial, summaryMessage } =
      evaluateFeedbackAndUpdateProfile(profile, order, answers, req.noveltyDial);

    setProfile(nextProfile);
    setReq((prev) => ({ ...prev, noveltyDial: nextNoveltyDial }));
    resetSwaps();
    setFeedbackOrder(null);
    showToastMessage(summaryMessage);
  }

  function handleResetPrototype() {
    clearPersistedPrototypeState();
    setProfile(INITIAL_USER_PROFILE);
    setReq({
      ...DEFAULT_REQUEST,
      members: DEFAULT_REQUEST.members.map((m) => ({
        ...m,
        hardRestrictions: [...m.hardRestrictions],
        favoriteCuisines: [...m.favoriteCuisines],
      })),
    });
    resetSwaps();
    setTasteLoopOpen(false);
    setInspectorOpen(false);
    showToastMessage(
      'Prototype reset to default scenario (4 friends · ₹250/person · ₹1,000 total).',
    );
  }

  function handleJumpToTier(tier: TierType) {
    const el = document.getElementById(`plan-card-${tier}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  const orderedTiers: TierType[] = ['comfort', 'adjacent', 'wildcard'];

  return (
    <div className="min-h-screen bg-[#F6F5F2] pb-16 text-[#1C1C1E]">
      {/* Sticky Consumer Header */}
      <header className="sticky top-0 z-30 border-b border-neutral-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3 sm:gap-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FC8019] text-white shadow-xs">
              <Compass className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="truncate text-base font-extrabold tracking-tight text-neutral-900">
                  Swiggy SideQuest
                </span>
                <span className="hidden rounded-full bg-orange-50 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-[#C85300] sm:inline-block">
                  Prototype
                </span>
              </div>
              <p className="truncate text-[11px] font-medium text-neutral-500">
                Discover something new. Know what it’s worth.
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* Persistent Taste Loop & SDR Pill */}
            <button
              type="button"
              onClick={() => setTasteLoopOpen(true)}
              className="relative inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-[#FAF9F6] px-3 py-1.5 text-xs font-bold text-neutral-800 transition hover:border-neutral-300 hover:bg-neutral-100"
            >
              <BarChart3 className="h-3.5 w-3.5 text-[#FC8019]" />
              <span className="hidden sm:inline">Taste Loop</span>
              <span className="text-neutral-300 hidden sm:inline">|</span>
              <span className="font-extrabold text-emerald-700">
                {sdr !== null ? `${sdr}% SDR` : `Dial ${req.noveltyDial}`}
              </span>
              {unratedOrderCount > 0 && (
                <span
                  className="ml-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#6C3BF5] px-1 text-[10px] font-extrabold text-white"
                  title={`${unratedOrderCount} completed order awaiting feedback`}
                >
                  {unratedOrderCount}
                </span>
              )}
            </button>

            {/* Collapsed-by-default Technical Inspector Trigger */}
            <button
              type="button"
              onClick={() => setInspectorOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-2.5 py-1.5 text-xs font-bold text-neutral-600 transition hover:border-neutral-300 hover:bg-neutral-50 hover:text-neutral-900"
              title="Open Prototype Data & Integration Inspector"
            >
              <Terminal className="h-3.5 w-3.5 text-neutral-500" />
              <span className="hidden md:inline">Prototype Inspector</span>
            </button>
          </div>
        </div>
      </header>

      {/* Toast Notification */}
      {toast && (
        <div className="mx-auto mt-4 max-w-6xl px-4 sm:px-6">
          <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-900 shadow-2xs">
            <span>{toast}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="shrink-0 text-emerald-700 hover:underline"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
        {/* Hero + Synchronized Preference & Budget Panel */}
        <section className="mb-6 rounded-3xl border border-neutral-200/90 bg-white p-5 shadow-xs sm:p-6">
          <div className="mb-5 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-[#FAF9F6] px-2.5 py-0.5 text-[11px] font-bold text-neutral-600">
                <Info className="h-3 w-3 text-[#FC8019]" />
                Interactive Prototype · Illustrative simulated catalog &amp; pricing
              </div>
              <h1 className="text-2xl font-extrabold tracking-tight text-neutral-900 sm:text-3xl">
                Discover something new. Know what it’s worth.
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-neutral-600">
                Set your group, all-in budget cap, and willingness to explore. SideQuest
                builds <strong>3 budget-locked plans</strong>—Comfort Zone, Adjacent
                Discovery, and Wildcard Quest—with transparent WorthIt pricing across
                Delivery and Dineout.
              </p>
            </div>

            {/* Scenario Presets */}
            <div className="flex flex-wrap gap-1.5">
              {SCENARIO_PRESETS.map((preset) => {
                const isDefaultMatch =
                  req.groupSize === preset.request.groupSize &&
                  req.budget === preset.request.budget &&
                  req.openToDineout === preset.request.openToDineout &&
                  req.members
                    .slice(0, req.groupSize)
                    .map((m) => `${m.diet}:${m.hardRestrictions.join(',')}`)
                    .join('|') ===
                    preset.request.members
                      .map((m) => `${m.diet}:${m.hardRestrictions.join(',')}`)
                      .join('|');
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleApplyPreset(preset.request)}
                    className={`rounded-xl border px-3 py-1.5 text-left transition ${
                      isDefaultMatch
                        ? 'border-[#FC8019] bg-[#FC8019] text-white shadow-2xs'
                        : 'border-neutral-200 bg-[#FAF9F6] text-neutral-700 hover:border-neutral-300 hover:bg-neutral-100'
                    }`}
                  >
                    <div className="text-xs font-extrabold leading-tight">
                      {preset.label}
                    </div>
                    <div
                      className={`text-[10px] font-medium ${
                        isDefaultMatch ? 'text-orange-100' : 'text-neutral-500'
                      }`}
                    >
                      {preset.sublabel}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Primary Controls Grid: Group Size · Budget Sync · Functional Novelty Dial · Modes */}
          <div className="grid gap-4 rounded-2xl bg-[#F6F5F2] p-4 md:grid-cols-2 xl:grid-cols-12">
            {/* 1. Group Size */}
            <div className="xl:col-span-3">
              <label className="mb-2 flex items-center justify-between text-[11px] font-extrabold uppercase tracking-wider text-neutral-500">
                <span className="flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5 text-neutral-700" /> Group Size
                </span>
                <span className="font-extrabold text-neutral-900">
                  {req.groupSize} {req.groupSize === 1 ? 'person' : 'friends'}
                </span>
              </label>
              <div className="grid grid-cols-6 gap-1.5">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => handleGroupSizeChange(n)}
                    aria-pressed={req.groupSize === n}
                    className={`rounded-xl py-2.5 text-xs font-extrabold transition ${
                      req.groupSize === n
                        ? 'bg-neutral-900 text-white shadow-xs'
                        : 'bg-white text-neutral-700 hover:bg-neutral-100'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-[11px] text-neutral-500">
                Preserves {formatInr(perPersonBudget)}/person when resizing group.
              </p>
            </div>

            {/* 2. Synchronized All-In Budget & Per-Person Control */}
            <div className="xl:col-span-4">
              <div className="mb-1.5 flex items-baseline justify-between gap-2">
                <label
                  htmlFor="budget-slider"
                  className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-neutral-500"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5 text-neutral-700" /> All-In
                  Budget Cap
                </label>
                <div className="text-right">
                  <span className="text-sm font-extrabold text-[#D45B00]">
                    {formatInr(req.budget)}
                  </span>{' '}
                  <span className="text-xs font-bold text-neutral-600">
                    ({formatInr(perPersonBudget)}/person)
                  </span>
                </div>
              </div>

              <input
                id="budget-slider"
                type="range"
                min={minTotalBudget}
                max={maxTotalBudget}
                step={10}
                value={req.budget}
                onChange={(e) => handleTotalBudgetChange(Number(e.target.value))}
                className="mt-1 w-full accent-[#FC8019]"
              />

              <div className="mt-1 flex items-center justify-between text-[10px] font-semibold text-neutral-400">
                <span>{formatInr(minTotalBudget)}</span>
                <span>Strict cap · taxes &amp; fees included</span>
                <span>{formatInr(maxTotalBudget)}</span>
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-1">
                <span className="mr-1 text-[10px] font-bold uppercase tracking-wide text-neutral-400">
                  Per head:
                </span>
                {QUICK_PER_PERSON_OPTIONS.map((perHead) => {
                  const active = Math.abs(perPersonBudget - perHead) < 0.01;
                  return (
                    <button
                      key={perHead}
                      type="button"
                      onClick={() => handlePerPersonQuickSet(perHead)}
                      className={`rounded-md px-2 py-0.5 text-[11px] font-bold transition ${
                        active
                          ? 'bg-neutral-900 text-white'
                          : 'bg-white text-neutral-600 hover:bg-neutral-100'
                      }`}
                    >
                      ₹{perHead}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Functional Interactive Novelty Dial (0..100) */}
            <div className="xl:col-span-3">
              <div className="mb-1.5 flex items-baseline justify-between gap-2">
                <label
                  htmlFor="novelty-dial-slider"
                  className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-neutral-500"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#6C3BF5]" /> Novelty Dial
                </label>
                <span className="text-xs font-extrabold text-[#6C3BF5]">
                  {req.noveltyDial}/100 · {dialInfo.label}
                </span>
              </div>

              <input
                id="novelty-dial-slider"
                type="range"
                min={0}
                max={100}
                step={1}
                value={req.noveltyDial}
                onChange={(e) => handleNoveltyDialChange(Number(e.target.value))}
                className="mt-1 w-full accent-[#6C3BF5]"
              />

              <div className="mt-1 flex justify-between text-[10px] font-semibold text-neutral-400">
                <span>0 · Safe</span>
                <span>50 · Balanced</span>
                <span>100 · Bold</span>
              </div>

              <div className="mt-2 flex items-center gap-1">
                {[
                  { val: 15, label: 'Safe (15)' },
                  { val: 55, label: 'Balanced (55)' },
                  { val: 90, label: 'Bold (90)' },
                ].map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => handleNoveltyDialChange(opt.val)}
                    className={`rounded-md px-2 py-0.5 text-[10px] font-bold transition ${
                      Math.abs(req.noveltyDial - opt.val) <= 5
                        ? 'bg-[#6C3BF5] text-white'
                        : 'bg-white text-neutral-600 hover:bg-neutral-100'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 4. Format & Offer Simulation Toggles */}
            <div className="flex flex-col justify-center gap-2 xl:col-span-2">
              <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl bg-white px-3 py-2.5 text-xs font-bold text-neutral-800 shadow-2xs">
                <span className="flex items-center gap-1.5 leading-tight">
                  <Store className="h-3.5 w-3.5 shrink-0 text-[#6C3BF5]" />
                  <span>Include Dineout</span>
                </span>
                <input
                  type="checkbox"
                  checked={req.openToDineout}
                  onChange={(e) => {
                    setReq((r) => ({ ...r, openToDineout: e.target.checked }));
                    resetSwaps();
                  }}
                  className="h-4 w-4 accent-[#6C3BF5]"
                />
              </label>

              <label
                className="flex cursor-pointer items-center justify-between gap-2 rounded-xl bg-white px-3 py-2.5 text-xs font-bold text-neutral-800 shadow-2xs"
                title="Applies simulated promo / Dineout offer assumptions (illustrative, not live-verified)"
              >
                <span className="flex items-start gap-1.5 leading-tight">
                  <Tag className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#FC8019]" />
                  <span>
                    Simulate Offer
                    <span className="block text-[10px] font-medium text-neutral-400">
                      Illustrative only
                    </span>
                  </span>
                </span>
                <input
                  type="checkbox"
                  checked={req.simulateOffer}
                  onChange={(e) => {
                    setReq((r) => ({ ...r, simulateOffer: e.target.checked }));
                    resetSwaps();
                  }}
                  className="h-4 w-4 accent-[#FC8019]"
                />
              </label>
            </div>
          </div>

          {/* Group Taste Compatibility Strip + Expandable Member Editor */}
          <GroupTastePanel
            members={req.members}
            groupSize={req.groupSize}
            noveltyDial={req.noveltyDial}
            activeHardRules={result.diagnostics.activeHardRules}
            onUpdateMember={handleUpdateMember}
            onApplyQuickDiet={handleApplyQuickDiet}
            onSyncDialToGroupAvg={handleSyncDialToGroupAvg}
          />
        </section>

        {/* Compact Side-by-Side Comparison Summary */}
        <ComparisonSummary
          plans={result.plans}
          groupSize={req.groupSize}
          budget={req.budget}
          onJumpToTier={handleJumpToTier}
        />

        {/* Detailed 3-Tier Recommendation Cards */}
        <section aria-label="Detailed meal recommendations">
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-neutral-700">
                Detailed Plans for {req.groupSize}{' '}
                {req.groupSize === 1 ? 'Person' : 'Friends'} · Cap {formatInr(req.budget)}
              </h2>
              <p className="text-xs text-neutral-500">
                {dialInfo.description} Every swap stays strictly within your budget and
                hard dietary rules.
              </p>
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-3">
            {orderedTiers.map((tier) => {
              const plan = result.plans.find((p) => p.tier === tier);
              if (plan) {
                return (
                  <PlanCard
                    key={`${plan.tier}-${plan.candidate.id}`}
                    plan={plan}
                    groupSize={req.groupSize}
                    budget={req.budget}
                    onSwap={handleSwap}
                    onSelect={handleSelectPlan}
                  />
                );
              }

              const empty = result.emptyReasons.find((r) => r.tier === tier);
              return (
                <div
                  key={`empty-${tier}`}
                  className="flex flex-col justify-between rounded-2xl border border-dashed border-neutral-300 bg-white/80 p-5 text-sm"
                >
                  <div>
                    <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-neutral-100 px-3 py-1 text-xs font-extrabold text-neutral-700">
                      <AlertCircle className="h-3.5 w-3.5 text-amber-600" />
                      {TIER_LABELS[tier]}
                    </div>
                    <h3 className="text-base font-extrabold text-neutral-900">
                      No strict match under current filters
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-neutral-600">
                      {empty?.reason ||
                        'No illustrative venue fits both your budget cap and hard dietary rules.'}
                    </p>
                  </div>

                  {empty?.minBudgetHint && empty.minBudgetHint <= maxTotalBudget && (
                    <button
                      type="button"
                      onClick={() =>
                        handleTotalBudgetChange(
                          Math.ceil(empty.minBudgetHint! / 10) * 10,
                        )
                      }
                      className="mt-4 w-full rounded-xl bg-neutral-900 py-2.5 text-xs font-extrabold text-white hover:bg-neutral-800"
                    >
                      Adjust Budget Cap to{' '}
                      {formatInr(Math.ceil(empty.minBudgetHint / 10) * 10)}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Subtle Consumer Credibility Footer */}
        <footer className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-neutral-200/80 pt-5 text-xs text-neutral-500 sm:flex-row sm:items-center">
          <p>
            <strong>Swiggy SideQuest Prototype</strong> (Food for Thought 2.0) —
            All venues, ratings, menus, and promo discounts are{' '}
            <strong>simulated illustrative data</strong>. No live Swiggy APIs or user
            records are accessed.
          </p>
          <button
            type="button"
            onClick={() => setInspectorOpen(true)}
            className="shrink-0 font-bold text-neutral-700 underline decoration-neutral-300 underline-offset-4 hover:text-neutral-900"
          >
            Open Prototype Data &amp; Integration Inspector
          </button>
        </footer>
      </main>

      {/* Modals & Drawers */}
      <ConfirmActionModal
        plan={selectedPlan}
        groupSize={req.groupSize}
        onClose={() => setSelectedPlan(null)}
        onConfirmOrder={handleConfirmOrder}
        onTriggerFeedback={(ord) => {
          setSelectedPlan(null);
          setFeedbackOrder(ord);
        }}
      />

      <FeedbackCheckInModal
        order={feedbackOrder}
        onClose={() => setFeedbackOrder(null)}
        onSubmitFeedback={handleFeedbackSubmit}
      />

      <TasteLoopModal
        open={tasteLoopOpen}
        onClose={() => setTasteLoopOpen(false)}
        profile={profile}
        noveltyDial={req.noveltyDial}
        onOpenFeedbackForOrder={(ord) => setFeedbackOrder(ord)}
        onResetAll={handleResetPrototype}
      />

      <InspectorDrawer
        open={inspectorOpen}
        onClose={() => setInspectorOpen(false)}
        diagnostics={result.diagnostics}
        payloads={conceptualPayloads}
        profile={profile}
        onResetPrototype={handleResetPrototype}
      />
    </div>
  );
}
