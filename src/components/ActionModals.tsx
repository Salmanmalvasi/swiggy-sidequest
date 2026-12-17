import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Info,
  Share2,
  Sparkles,
  Store,
  Truck,
  X,
} from 'lucide-react';
import {
  FeedbackAnswer,
  MealPlan,
  PostOrderFeedbackAnswers,
  SimulatedOrderRecord,
  UserTasteProfile,
} from '../types';
import { computeSuccessfulDiscoveryRate } from '../engine/sidequestEngine';
import { formatInr } from '../utils/storage';

interface ConfirmModalProps {
  plan: MealPlan | null;
  groupSize: number;
  onClose: () => void;
  onConfirmOrder: (plan: MealPlan, slot?: string) => SimulatedOrderRecord;
  onTriggerFeedback: (order: SimulatedOrderRecord) => void;
}

export const ConfirmActionModal: React.FC<ConfirmModalProps> = ({
  plan,
  groupSize,
  onClose,
  onConfirmOrder,
  onTriggerFeedback,
}) => {
  const [selectedSlot, setSelectedSlot] = useState('8:45 PM');
  const [confirmedOrder, setConfirmedOrder] = useState<SimulatedOrderRecord | null>(null);

  useEffect(() => {
    if (plan) {
      setSelectedSlot(plan.candidate.dineoutSlots?.[1] || '8:45 PM');
      setConfirmedOrder(null);
    }
  }, [plan]);

  if (!plan) return null;
  const isDineout = plan.candidate.mode === 'dineout';

  function handleConfirm() {
    if (!plan) return;
    const record = onConfirmOrder(plan, isDineout ? selectedSlot : undefined);
    setConfirmedOrder(record);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Order or booking preview"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
    >
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <span
            className={`rounded-full px-2.5 py-1 text-xs font-bold ${
              isDineout
                ? 'bg-violet-100 text-violet-800'
                : 'bg-orange-100 text-[#C85300]'
            }`}
          >
            {isDineout ? 'Simulated Dineout Reservation' : 'Simulated Delivery Checkout'}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!confirmedOrder ? (
          <>
            <h3 className="text-xl font-extrabold text-neutral-900">
              {isDineout
                ? `Reserve ${plan.candidate.name}`
                : `Confirm ${plan.candidate.name}`}
            </h3>
            <p className="mt-1 text-sm text-neutral-600">
              {groupSize} {groupSize === 1 ? 'diner' : 'diners'} ·{' '}
              <strong>
                {isDineout ? 'Est. ' : 'All-in '}
                {formatInr(plan.bill.finalPayable)}
              </strong>{' '}
              ({isDineout ? '~' : ''}
              {formatInr(plan.bill.perPerson)}/person)
            </p>

            {/* Compact Order Recap */}
            <div className="mt-4 rounded-xl border border-neutral-200 bg-[#FAF9F6] p-3 text-xs">
              <div className="mb-1.5 font-extrabold uppercase tracking-wider text-neutral-400 text-[10px]">
                Included Items
              </div>
              <ul className="space-y-1 text-neutral-800">
                {plan.items.map((item) => (
                  <li key={`${item.dietTag}-${item.name}`} className="flex justify-between gap-2">
                    <span>
                      <strong>{item.qty}×</strong> {item.name}
                    </span>
                    <span className="font-semibold text-neutral-500">
                      {formatInr(item.qty * item.unitPrice)}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-2 flex justify-between border-t border-neutral-200 pt-2 font-bold text-neutral-900">
                <span>{isDineout ? 'Estimated Table Bill' : 'Final Payable'}</span>
                <span>
                  {isDineout ? '~' : ''}
                  {formatInr(plan.bill.finalPayable)}
                </span>
              </div>
            </div>

            {isDineout && plan.candidate.dineoutSlots && (
              <div className="mt-4">
                <label className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-neutral-500">
                  <CalendarClock className="h-3.5 w-3.5" /> Choose Table Slot (Simulated)
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {plan.candidate.dineoutSlots.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setSelectedSlot(slot)}
                      className={`rounded-xl border py-2 text-xs font-bold transition ${
                        selectedSlot === slot
                          ? 'border-[#6C3BF5] bg-[#6C3BF5] text-white'
                          : 'border-neutral-200 bg-neutral-50 text-neutral-700 hover:border-neutral-300'
                      }`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>

                <div className="mt-3 flex items-start gap-2 rounded-xl border border-violet-200 bg-violet-50/70 p-3 text-xs text-violet-950">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#6C3BF5]" />
                  <span>
                    Booking holds a table slot (simulated). No payment is charged now—your
                    actual payable depends on final dishes ordered and live offer terms at
                    the restaurant.
                  </span>
                </div>
              </div>
            )}

            {!isDineout && groupSize > 1 && (
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-orange-200 bg-orange-50/70 p-3 text-xs font-semibold text-orange-950">
                <Share2 className="h-4 w-4 shrink-0 text-[#FC8019]" />
                <span>
                  Simulates a shared group cart split cleanly at{' '}
                  {formatInr(plan.bill.perPerson)} per friend.
                </span>
              </div>
            )}

            <p className="mt-3 text-[11px] text-neutral-400">
              Prototype simulation only — no real order, payment, or Swiggy API call is
              triggered.
            </p>

            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-xl border border-neutral-200 py-2.5 text-sm font-bold text-neutral-700 hover:bg-neutral-50"
              >
                Back
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                className={`flex-1 rounded-xl py-2.5 text-sm font-extrabold text-white ${
                  isDineout
                    ? 'bg-[#6C3BF5] hover:bg-[#5A2BE0]'
                    : 'bg-[#FC8019] hover:bg-[#E56D0B]'
                }`}
              >
                {isDineout ? `Confirm ${selectedSlot}` : 'Complete Demo Order'}
              </button>
            </div>
          </>
        ) : (
          <div className="text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <h3 className="text-xl font-extrabold text-neutral-900">
              {isDineout ? 'Simulated Table Reserved' : 'Simulated Order Completed'}
            </h3>
            <p className="mt-1 text-sm text-neutral-600">
              {isDineout
                ? `${plan.candidate.name} · Table for ${groupSize} at ${selectedSlot} (Est. ${formatInr(plan.bill.finalPayable)}, settled at venue)`
                : `${plan.candidate.name} · ${formatInr(plan.bill.finalPayable)} all-in (${formatInr(plan.bill.perPerson)}/person)`}
            </p>

            <div className="mt-5 rounded-xl border border-violet-200 bg-violet-50 p-4 text-left">
              <p className="text-xs font-extrabold text-violet-950">
                Complete the Post-Order Discovery Feedback Loop
              </p>
              <p className="mt-1 text-xs leading-relaxed text-violet-800">
                SideQuest separates <strong>clicks</strong>, <strong>completed orders</strong>,
                and <strong>genuinely enjoyed discoveries</strong>. Answer 4 quick
                post-meal questions to update your persistent taste profile and Successful
                Discovery Rate.
              </p>
              <button
                type="button"
                onClick={() => onTriggerFeedback(confirmedOrder)}
                className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#6C3BF5] py-2.5 text-xs font-extrabold text-white hover:bg-[#5A2BE0]"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Rate This Meal (4 Quick Questions)
              </button>
              <button
                type="button"
                onClick={onClose}
                className="mt-2 w-full rounded-xl py-2 text-xs font-bold text-violet-700 hover:bg-violet-100/70"
              >
                I’ll rate later from Taste Loop
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

interface FeedbackModalProps {
  order: SimulatedOrderRecord | null;
  onClose: () => void;
  onSubmitFeedback: (
    order: SimulatedOrderRecord,
    answers: PostOrderFeedbackAnswers,
  ) => void;
}

const FEEDBACK_QUESTIONS: {
  key: keyof PostOrderFeedbackAnswers;
  question: string;
  options: { value: FeedbackAnswer; label: string }[];
}[] = [
  {
    key: 'orderAgain',
    question: 'Would you order this again?',
    options: [
      { value: 'yes', label: 'Yes, definitely' },
      { value: 'maybe', label: 'Maybe' },
      { value: 'no', label: 'No' },
    ],
  },
  {
    key: 'enjoyedCuisine',
    question: 'Did you enjoy discovering this cuisine?',
    options: [
      { value: 'yes', label: 'Yes, loved it' },
      { value: 'maybe', label: 'Somewhat' },
      { value: 'no', label: 'Not for me' },
    ],
  },
  {
    key: 'priceWorthIt',
    question: 'Was the price worth it?',
    options: [
      { value: 'yes', label: 'Yes, worth it' },
      { value: 'maybe', label: 'Fair' },
      { value: 'no', label: 'Overpriced' },
    ],
  },
  {
    key: 'recommendFriends',
    question: 'Would you recommend it to your friends?',
    options: [
      { value: 'yes', label: 'Yes' },
      { value: 'maybe', label: 'Depends' },
      { value: 'no', label: 'No' },
    ],
  },
];

export const FeedbackCheckInModal: React.FC<FeedbackModalProps> = ({
  order,
  onClose,
  onSubmitFeedback,
}) => {
  const [answers, setAnswers] = useState<Partial<PostOrderFeedbackAnswers>>({});

  useEffect(() => {
    setAnswers({});
  }, [order]);

  if (!order) return null;

  const isComplete =
    Boolean(answers.orderAgain) &&
    Boolean(answers.enjoyedCuisine) &&
    Boolean(answers.priceWorthIt) &&
    Boolean(answers.recommendFriends);

  const isDiscoveryTier = order.tier === 'adjacent' || order.tier === 'wildcard';
  const willCountAsSuccess =
    isDiscoveryTier &&
    answers.enjoyedCuisine === 'yes' &&
    answers.priceWorthIt === 'yes' &&
    (answers.orderAgain === 'yes' || answers.recommendFriends === 'yes');

  function handleSubmit() {
    if (!order || !isComplete) return;
    onSubmitFeedback(order, answers as PostOrderFeedbackAnswers);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Post-order discovery feedback"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-3 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800">
            <ClipboardCheck className="h-3.5 w-3.5" />
            Post-Order Discovery Check-In
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close feedback modal"
            className="rounded-lg p-1 text-neutral-400 hover:bg-neutral-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <h3 className="text-lg font-extrabold text-neutral-900">
          How was {order.restaurantName}?
        </h3>
        <p className="mt-0.5 text-xs text-neutral-500">
          {order.cuisine} · {formatInr(order.perPerson)}/person ·{' '}
          {order.tier === 'comfort'
            ? 'Comfort Zone'
            : order.tier === 'adjacent'
              ? 'Adjacent Discovery'
              : 'Wildcard Quest'}
        </p>

        <div className="mt-4 space-y-4">
          {FEEDBACK_QUESTIONS.map((q, index) => (
            <div
              key={q.key}
              className="rounded-xl border border-neutral-200/80 bg-[#FAF9F6] p-3.5"
            >
              <div className="mb-2 text-xs font-extrabold text-neutral-900">
                {index + 1}. {q.question}
              </div>
              <div className="grid grid-cols-3 gap-2">
                {q.options.map((opt) => {
                  const selected = answers[q.key] === opt.value;
                  const activeStyle =
                    opt.value === 'yes'
                      ? 'border-emerald-600 bg-emerald-600 text-white'
                      : opt.value === 'maybe'
                        ? 'border-amber-500 bg-amber-500 text-white'
                        : 'border-rose-600 bg-rose-600 text-white';
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() =>
                        setAnswers((prev) => ({ ...prev, [q.key]: opt.value }))
                      }
                      className={`rounded-lg border px-2 py-2 text-xs font-bold transition ${
                        selected
                          ? activeStyle
                          : 'border-neutral-200 bg-white text-neutral-700 hover:border-neutral-300 hover:bg-neutral-50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {isComplete && (
          <div
            className={`mt-4 rounded-xl border p-3 text-xs ${
              willCountAsSuccess
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-neutral-200 bg-neutral-50 text-neutral-700'
            }`}
          >
            {isDiscoveryTier ? (
              willCountAsSuccess ? (
                <span>
                  <strong>Counts as a Successful Discovery:</strong> You enjoyed the
                  cuisine, found the price worth it, and would repeat or recommend it.
                  Your Novelty Dial &amp; {order.cuisine} affinity will rise.
                </span>
              ) : (
                <span>
                  <strong>Recorded as a Rated Discovery (not a hit):</strong> Helps
                  recalibrate your Novelty Dial and avoid repeating poor-fit suggestions.
                </span>
              )
            ) : (
              <span>
                <strong>Comfort Zone Check-In:</strong> Updates your value &amp; repeat
                preferences (SDR only counts Adjacent &amp; Wildcard discoveries).
              </span>
            )}
          </div>
        )}

        <div className="mt-5 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border border-neutral-200 py-2.5 text-sm font-bold text-neutral-700 hover:bg-neutral-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!isComplete}
            onClick={handleSubmit}
            className="flex-1 rounded-xl bg-neutral-900 py-2.5 text-sm font-extrabold text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Save &amp; Update Taste Profile
          </button>
        </div>
      </div>
    </div>
  );
};

interface TasteLoopModalProps {
  open: boolean;
  onClose: () => void;
  profile: UserTasteProfile;
  noveltyDial: number;
  onOpenFeedbackForOrder: (order: SimulatedOrderRecord) => void;
  onResetAll: () => void;
}

export const TasteLoopModal: React.FC<TasteLoopModalProps> = ({
  open,
  onClose,
  profile,
  noveltyDial,
  onOpenFeedbackForOrder,
  onResetAll,
}) => {
  if (!open) return null;

  const sdr = computeSuccessfulDiscoveryRate(profile);
  const topAffinities = Object.entries(profile.cuisineAffinities)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 8);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Taste profile and discovery loop"
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-xs"
    >
      <div className="flex h-full w-full max-w-lg flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-[#FC8019]" />
            <div>
              <h3 className="text-sm font-extrabold text-neutral-900">
                Discovery Loop &amp; Persistent Taste Profile
              </h3>
              <p className="text-[11px] text-neutral-500">
                Saved locally in this browser · Novelty Dial {noveltyDial}/100
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close taste loop panel"
            className="rounded-lg p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {/* Funnel Separation Card */}
          <div className="rounded-2xl border border-neutral-200 bg-[#FAF9F6] p-4">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-neutral-700">
                Discovery Outcome Funnel
              </span>
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-extrabold text-emerald-800">
                SDR: {sdr !== null ? `${sdr}%` : 'No rated discoveries yet'}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl border border-neutral-200/80 bg-white p-2.5">
                <div className="text-lg font-extrabold text-neutral-900">
                  {profile.funnel.recommendationClicks}
                </div>
                <div className="text-[10px] font-bold uppercase tracking-wide text-neutral-500">
                  1. Clicked
                </div>
                <div className="mt-0.5 text-[10px] text-neutral-400">
                  Previewed only
                </div>
              </div>
              <div className="rounded-xl border border-neutral-200/80 bg-white p-2.5">
                <div className="text-lg font-extrabold text-neutral-900">
                  {profile.funnel.completedOrders}
                </div>
                <div className="text-[10px] font-bold uppercase tracking-wide text-neutral-500">
                  2. Ordered
                </div>
                <div className="mt-0.5 text-[10px] text-neutral-400">
                  {profile.funnel.completedDiscoveryOrders} discovery
                </div>
              </div>
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-2.5">
                <div className="text-lg font-extrabold text-emerald-800">
                  {profile.funnel.successfulDiscoveries}/
                  {profile.funnel.ratedDiscoveryOrders}
                </div>
                <div className="text-[10px] font-bold uppercase tracking-wide text-emerald-700">
                  3. Enjoyed
                </div>
                <div className="mt-0.5 text-[10px] text-emerald-700">
                  Verified hits
                </div>
              </div>
            </div>

            <p className="mt-2.5 text-[11px] leading-snug text-neutral-500">
              <strong>Successful Discovery Rate (SDR)</strong> = Enjoyed discoveries ÷
              Rated discovery orders (Adjacent &amp; Wildcard). Clicks and unrated orders
              never inflate SDR.
            </p>
          </div>

          {/* Recent Simulated Orders */}
          <div>
            <h4 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-neutral-500">
              Recent Simulated Orders ({profile.orderHistory.length})
            </h4>
            {profile.orderHistory.length === 0 ? (
              <div className="rounded-xl border border-dashed border-neutral-300 p-4 text-center text-xs text-neutral-500">
                No completed orders yet. Preview any recommendation and complete a demo
                order to test the post-order feedback loop.
              </div>
            ) : (
              <div className="space-y-2">
                {profile.orderHistory.map((ord) => (
                  <div
                    key={ord.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-neutral-200 bg-white p-3 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-1.5 font-extrabold text-neutral-900">
                        {ord.mode === 'dineout' ? (
                          <Store className="h-3.5 w-3.5 text-[#6C3BF5]" />
                        ) : (
                          <Truck className="h-3.5 w-3.5 text-[#FC8019]" />
                        )}
                        {ord.restaurantName}
                      </div>
                      <div className="mt-0.5 text-[11px] text-neutral-500">
                        {ord.cuisine} · {formatInr(ord.perPerson)}/person · {ord.tier}
                      </div>
                    </div>

                    {ord.feedbackSubmitted ? (
                      <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                        Rated ✓
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenFeedbackForOrder(ord);
                        }}
                        className="rounded-lg bg-[#6C3BF5] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#5A2BE0]"
                      >
                        Rate Meal
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Learned Cuisine Affinities */}
          <div>
            <h4 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-neutral-500">
              Live Cuisine Affinity Profile
            </h4>
            <div className="space-y-2 rounded-xl border border-neutral-200 bg-white p-3.5">
              {topAffinities.map(([cuisine, score]) => (
                <div key={cuisine} className="flex items-center gap-3 text-xs">
                  <span className="w-36 truncate font-semibold text-neutral-700">
                    {cuisine}
                  </span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-neutral-100">
                    <div
                      className="h-full rounded-full bg-[#FC8019] transition-all"
                      style={{ width: `${Math.round(score * 100)}%` }}
                    />
                  </div>
                  <span className="w-9 text-right font-bold text-neutral-800">
                    {Math.round(score * 100)}%
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Feedback Log */}
          {profile.feedbackHistory.length > 0 && (
            <div>
              <h4 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-neutral-500">
                Feedback Log ({profile.feedbackHistory.length})
              </h4>
              <div className="space-y-2">
                {profile.feedbackHistory.map((fb) => (
                  <div
                    key={fb.id}
                    className="rounded-xl border border-neutral-200 bg-[#FAF9F6] p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-neutral-900">
                        {fb.restaurantName}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          fb.isSuccessfulDiscovery
                            ? 'bg-emerald-100 text-emerald-800'
                            : fb.isDiscoveryTier
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-neutral-200 text-neutral-700'
                        }`}
                      >
                        {fb.isSuccessfulDiscovery
                          ? 'Successful Discovery'
                          : fb.isDiscoveryTier
                            ? 'Rated Discovery'
                            : 'Comfort Rating'}
                      </span>
                    </div>
                    <div className="mt-1.5 grid grid-cols-2 gap-1 text-[11px] text-neutral-600">
                      <span>Order again: <strong>{fb.orderAgain}</strong></span>
                      <span>Enjoyed cuisine: <strong>{fb.enjoyedCuisine}</strong></span>
                      <span>Worth price: <strong>{fb.priceWorthIt}</strong></span>
                      <span>Recommend: <strong>{fb.recommendFriends}</strong></span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-neutral-200 bg-[#FAF9F6] px-5 py-3">
          <button
            type="button"
            onClick={onResetAll}
            className="text-xs font-bold text-rose-700 hover:underline"
          >
            Reset Local Prototype Data
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-neutral-900 px-4 py-2 text-xs font-extrabold text-white hover:bg-neutral-800"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
