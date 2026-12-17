import React, { useState } from 'react';
import {
  AlertTriangle,
  Database,
  Layers,
  RotateCcw,
  ShieldCheck,
  Terminal,
  X,
} from 'lucide-react';
import {
  ConceptualPayloadPreview,
  EngineDiagnostics,
  UserTasteProfile,
} from '../types';
import { computeSuccessfulDiscoveryRate } from '../engine/sidequestEngine';

interface InspectorDrawerProps {
  open: boolean;
  onClose: () => void;
  diagnostics: EngineDiagnostics;
  payloads: ConceptualPayloadPreview[];
  profile: UserTasteProfile;
  onResetPrototype: () => void;
}

export const InspectorDrawer: React.FC<InspectorDrawerProps> = ({
  open,
  onClose,
  diagnostics,
  payloads,
  profile,
  onResetPrototype,
}) => {
  const [tab, setTab] = useState<'integrity' | 'diagnostics' | 'architecture'>('integrity');

  if (!open) return null;

  const sdr = computeSuccessfulDiscoveryRate(profile);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Prototype Data and Integration Inspector"
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-xs"
    >
      <div className="flex h-full w-full max-w-lg flex-col bg-[#141519] text-neutral-100 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-neutral-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Terminal className="h-5 w-5 text-[#FC8019]" />
            <div>
              <h3 className="text-sm font-extrabold text-white">
                Prototype Data &amp; Integration Inspector
              </h3>
              <p className="text-[11px] text-neutral-400">
                Simulated local engine · Collapsed by default
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close inspector"
            className="rounded-lg p-1 text-neutral-400 hover:bg-neutral-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Honesty / Credibility Banner */}
        <div className="border-b border-neutral-800 bg-amber-950/40 px-5 py-3 text-xs text-amber-200">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <div>
              <strong className="text-amber-100">
                Simulated Prototype Environment:
              </strong>{' '}
              This app uses illustrative local catalog &amp; pricing data. It does{' '}
              <strong>not</strong> connect to Swiggy’s private APIs, live production
              menus, verified offers, or real customer records, and never collects OAuth
              credentials.
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-3 gap-1 border-b border-neutral-800 bg-neutral-900/70 p-2 text-xs font-bold">
          <button
            type="button"
            onClick={() => setTab('integrity')}
            className={`rounded-lg py-1.5 transition ${
              tab === 'integrity'
                ? 'bg-[#FC8019] text-white'
                : 'text-neutral-400 hover:bg-neutral-800 hover:text-neutral-200'
            }`}
          >
            Data Integrity
          </button>
          <button
            type="button"
            onClick={() => setTab('diagnostics')}
            className={`rounded-lg py-1.5 transition ${
              tab === 'diagnostics'
                ? 'bg-[#FC8019] text-white'
                : 'text-neutral-400 hover:bg-neutral-800 hover:text-neutral-200'
            }`}
          >
            Engine Trace
          </button>
          <button
            type="button"
            onClick={() => setTab('architecture')}
            className={`rounded-lg py-1.5 transition ${
              tab === 'architecture'
                ? 'bg-[#FC8019] text-white'
                : 'text-neutral-400 hover:bg-neutral-800 hover:text-neutral-200'
            }`}
          >
            Planned APIs
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
          {tab === 'integrity' && (
            <>
              <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-4">
                <div className="mb-2 flex items-center gap-1.5 font-extrabold text-emerald-400">
                  <ShieldCheck className="h-4 w-4" />
                  What Is Real &amp; Deterministic in This Prototype
                </div>
                <ul className="list-disc space-y-1.5 pl-4 text-neutral-300">
                  <li>
                    <strong>All-in financial arithmetic:</strong> Item subtotal, discounts,
                    packaging, platform fee, delivery fee, and GST always reconcile to the
                    exact final payable.
                  </li>
                  <li>
                    <strong>Comparison baselines:</strong> Every delivery and Dineout
                    savings claim is dynamically calculated against an inspectable baseline.
                  </li>
                  <li>
                    <strong>Strict constraints:</strong> Budget caps (0% overflow) and hard
                    dietary restrictions (Jain, Vegan, Pure-Veg Kitchen, Gluten-Free,
                    Nut-Free) are strictly enforced before ranking and swaps.
                  </li>
                  <li>
                    <strong>Interactive Novelty Dial &amp; feedback persistence:</strong>{' '}
                    Dial changes re-rank venues live; post-order feedback updates taste
                    affinities and SDR in browser <code>localStorage</code>.
                  </li>
                </ul>
              </div>

              <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-4">
                <div className="mb-2 flex items-center gap-1.5 font-extrabold text-amber-300">
                  <Database className="h-4 w-4" />
                  What Is Illustrative / Simulated
                </div>
                <ul className="list-disc space-y-1.5 pl-4 text-neutral-300">
                  <li>17 illustrative restaurant profiles, menus, and ratings.</li>
                  <li>
                    Simulated promo discounts and Dineout offers (explicitly marked
                    unverified; Dineout totals marked as estimates).
                  </li>
                  <li>
                    Simulated initial order history used solely to populate the starting
                    Comfort Zone tier.
                  </li>
                  <li>
                    No live Swiggy backend, OAuth flow, or real payment/reservation
                    execution.
                  </li>
                </ul>
              </div>
            </>
          )}

          {tab === 'diagnostics' && (
            <>
              <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-4">
                <div className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                  Live Filtering Pipeline
                </div>
                <div className="grid grid-cols-2 gap-2 font-mono">
                  <div className="rounded-lg bg-neutral-950 p-2.5">
                    <div className="text-[10px] text-neutral-500">Catalog venues</div>
                    <div className="text-base font-extrabold text-white">
                      {diagnostics.totalCatalogCount}
                    </div>
                  </div>
                  <div className="rounded-lg bg-neutral-950 p-2.5">
                    <div className="text-[10px] text-neutral-500">After mode filter</div>
                    <div className="text-base font-extrabold text-white">
                      {diagnostics.afterModeFilterCount}
                    </div>
                  </div>
                  <div className="rounded-lg bg-neutral-950 p-2.5">
                    <div className="text-[10px] text-neutral-500">
                      After hard diet rules
                    </div>
                    <div className="text-base font-extrabold text-emerald-400">
                      {diagnostics.afterHardDietFilterCount}
                    </div>
                  </div>
                  <div className="rounded-lg bg-neutral-950 p-2.5">
                    <div className="text-[10px] text-neutral-500">
                      Within budget cap
                    </div>
                    <div className="text-base font-extrabold text-[#FC8019]">
                      {diagnostics.afterBudgetFilterCount}
                    </div>
                  </div>
                </div>

                <div className="mt-3 space-y-1.5 font-mono text-[11px] text-neutral-300">
                  <div>
                    Active hard rules:{' '}
                    <span className="text-amber-300">
                      {diagnostics.activeHardRules.length > 0
                        ? diagnostics.activeHardRules.join(', ')
                        : 'None'}
                    </span>
                  </div>
                  <div>
                    Target novelty (C/A/W):{' '}
                    <span className="text-violet-300">
                      {diagnostics.targetNoveltyByTier.comfort} /{' '}
                      {diagnostics.targetNoveltyByTier.adjacent} /{' '}
                      {diagnostics.targetNoveltyByTier.wildcard}
                    </span>
                  </div>
                  <div>
                    Tier pools (C/A/W):{' '}
                    <span className="text-emerald-300">
                      {diagnostics.tierPoolSizes.comfort} /{' '}
                      {diagnostics.tierPoolSizes.adjacent} /{' '}
                      {diagnostics.tierPoolSizes.wildcard}
                    </span>
                  </div>
                  <div>
                    Session funnel:{' '}
                    <span className="text-sky-300">
                      {profile.funnel.recommendationClicks} clicks →{' '}
                      {profile.funnel.completedOrders} orders →{' '}
                      {profile.funnel.successfulDiscoveries}/
                      {profile.funnel.ratedDiscoveryOrders} SDR (
                      {sdr !== null ? `${sdr}%` : 'N/A'})
                    </span>
                  </div>
                </div>
              </div>
            </>
          )}

          {tab === 'architecture' && (
            <div className="space-y-3">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                <Layers className="h-3.5 w-3.5 text-[#FC8019]" />
                Conceptual Production Integration Queries (Simulated Locally)
              </div>
              <p className="text-[11px] text-neutral-400">
                In a production Swiggy deployment with proper server-side OAuth and
                backend authorization, SideQuest would hydrate live menus, coupons, and
                Dineout slots using queries shaped like these:
              </p>
              {payloads.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-neutral-800 bg-neutral-900 p-3 font-mono"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#FC8019]">{item.operation}</span>
                    <span className="rounded bg-neutral-800 px-1.5 py-0.5 text-[10px] text-amber-300">
                      SIMULATED LOCAL
                    </span>
                  </div>
                  <div className="mt-0.5 text-[10px] text-neutral-400">{item.domain}</div>
                  <div className="mt-2 break-all rounded bg-neutral-950 p-2 text-[11px] text-neutral-300">
                    {item.requestSummary}
                  </div>
                  <div className="mt-1.5 font-sans text-[10px] text-neutral-500">
                    {item.note}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-neutral-800 px-5 py-3.5">
          <button
            type="button"
            onClick={onResetPrototype}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-700 px-3 py-1.5 text-xs font-bold text-neutral-300 transition hover:bg-neutral-800 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Prototype State
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-white px-4 py-1.5 text-xs font-extrabold text-neutral-900 hover:bg-neutral-200"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
