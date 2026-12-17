import React, { useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  Share2,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  X,
} from 'lucide-react';
import { MealPlan } from '../types';

interface ConfirmModalProps {
  plan: MealPlan | null;
  groupSize: number;
  onClose: () => void;
  onTriggerFeedback: (plan: MealPlan) => void;
}

export const ConfirmActionModal: React.FC<ConfirmModalProps> = ({
  plan,
  groupSize,
  onClose,
  onTriggerFeedback,
}) => {
  const [selectedSlot, setSelectedSlot] = useState(
    plan?.candidate.dineoutSlots?.[1] || '9:00 PM',
  );
  const [confirmed, setConfirmed] = useState(false);

  if (!plan) return null;
  const isDineout = plan.candidate.mode === 'dineout';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <span
            className={`rounded-full px-2.5 py-1 text-xs font-bold ${
              isDineout
                ? 'bg-violet-100 text-violet-800'
                : 'bg-orange-100 text-[#D45B00]'
            }`}
          >
            {isDineout ? 'Swiggy Dineout MCP · book_table' : 'Swiggy Food MCP · update_food_cart'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!confirmed ? (
          <>
            <h3 className="text-xl font-extrabold text-neutral-900">
              {isDineout ? `Reserve ${plan.candidate.name}` : `Ready to Load ${plan.candidate.name}`}
            </h3>
            <p className="mt-1 text-sm text-neutral-600">
              {groupSize} {groupSize === 1 ? 'diner' : 'diners'} · All-in{' '}
              <strong>
                {isDineout ? '~' : ''}₹{plan.bill.allInTotal}
              </strong>{' '}
              (₹{plan.bill.perPerson}/person)
            </p>

            {isDineout && plan.candidate.dineoutSlots && (
              <div className="mt-4">
                <label className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-neutral-500">
                  <CalendarClock className="h-3.5 w-3.5" /> Pick Tonight’s Table Slot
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
              </div>
            )}

            {!isDineout && groupSize > 1 && (
              <div className="mt-4 flex items-center justify-between rounded-xl border border-orange-200 bg-orange-50/70 p-3 text-xs text-orange-900">
                <span className="flex items-center gap-2 font-semibold">
                  <Share2 className="h-4 w-4 text-[#FC8019]" />
                  Creates a Swiggy Group Order link so friends can split ₹{plan.bill.perPerson} each
                </span>
              </div>
            )}

            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-xl border border-neutral-200 py-2.5 text-sm font-bold text-neutral-700 hover:bg-neutral-50"
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => setConfirmed(true)}
                className={`flex-1 rounded-xl py-2.5 text-sm font-extrabold text-white ${
                  isDineout ? 'bg-[#6C3BF5] hover:bg-[#5B2DE0]' : 'bg-[#FC8019] hover:bg-[#E8700E]'
                }`}
              >
                {isDineout ? `Confirm ${selectedSlot}` : 'Place Demo Order'}
              </button>
            </div>
          </>
        ) : (
          <div className="text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <h3 className="text-xl font-extrabold text-neutral-900">
              {isDineout ? 'Table Booked via Dineout!' : 'Cart Loaded & Order Placed!'}
            </h3>
            <p className="mt-1 text-sm text-neutral-600">
              {isDineout
                ? `${plan.candidate.name} · Table for ${groupSize} at ${selectedSlot} (20% Student Rewards active)`
                : `${plan.candidate.name} · ₹${plan.bill.allInTotal} paid all-in (zero checkout surprise)`}
            </p>

            <div className="mt-5 rounded-xl border border-violet-200 bg-violet-50 p-3.5 text-left">
              <p className="text-xs font-bold text-violet-900">
                Judge Demo Shortcut — Test the Learning Loop
              </p>
              <p className="mt-0.5 text-xs text-violet-700">
                SideQuest measures <em>actual satisfaction</em>, not clicks. Simulate tomorrow’s 2-tap check-in to watch your Taste & Novelty Profile adapt live.
              </p>
              <button
                type="button"
                onClick={() => onTriggerFeedback(plan)}
                className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-violet-700 py-2.5 text-xs font-extrabold text-white hover:bg-violet-800"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Simulate Next-Day “Worth It?” Check-In
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

interface FeedbackModalProps {
  plan: MealPlan | null;
  onClose: () => void;
  onSubmitFeedback: (plan: MealPlan, verdict: 'loved' | 'okay' | 'regret') => void;
}

export const FeedbackCheckInModal: React.FC<FeedbackModalProps> = ({
  plan,
  onClose,
  onSubmitFeedback,
}) => {
  if (!plan) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-3 flex items-center justify-between">
          <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
            Next-Day SideQuest Check-In (2 Taps)
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-neutral-400 hover:bg-neutral-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <h3 className="text-lg font-extrabold text-neutral-900">
          Was {plan.candidate.name} worth ₹{plan.bill.perPerson}/person?
        </h3>
        <p className="mt-1 text-xs text-neutral-500">
          Your answer calibrates your Novelty Appetite & helps surface better local gems for your campus.
        </p>

        <div className="mt-4 space-y-2.5">
          <button
            type="button"
            onClick={() => onSubmitFeedback(plan, 'loved')}
            className="flex w-full items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-left transition hover:bg-emerald-100"
          >
            <div>
              <div className="text-sm font-extrabold text-emerald-900">
                Loved it — Would repeat!
              </div>
              <div className="text-xs text-emerald-700">
                Increases {plan.candidate.cuisine} affinity & widens Novelty dial
              </div>
            </div>
            <ThumbsUp className="h-5 w-5 text-emerald-700" />
          </button>

          <button
            type="button"
            onClick={() => onSubmitFeedback(plan, 'okay')}
            className="flex w-full items-center justify-between rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-left transition hover:bg-amber-100"
          >
            <div>
              <div className="text-sm font-extrabold text-amber-900">
                Good value, not my personal vibe
              </div>
              <div className="text-xs text-amber-700">
                Keeps Novelty steady, shifts to different flavor cluster next time
              </div>
            </div>
            <Sparkles className="h-5 w-5 text-amber-700" />
          </button>

          <button
            type="button"
            onClick={() => onSubmitFeedback(plan, 'regret')}
            className="flex w-full items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-left transition hover:bg-rose-100"
          >
            <div>
              <div className="text-sm font-extrabold text-rose-900">
                Not worth ₹{plan.bill.perPerson}/person
              </div>
              <div className="text-xs text-rose-700">
                Tightens your Novelty dial & lowers restaurant’s Discovery Quality score
              </div>
            </div>
            <ThumbsDown className="h-5 w-5 text-rose-700" />
          </button>
        </div>
      </div>
    </div>
  );
};
