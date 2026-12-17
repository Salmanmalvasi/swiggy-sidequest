import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  ShieldAlert,
  Sliders,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';
import { AVAILABLE_CUISINES } from '../data/catalog';
import { DietPreference, GroupMember, HardRestriction } from '../types';

interface GroupTastePanelProps {
  members: GroupMember[];
  groupSize: number;
  noveltyDial: number;
  activeHardRules: string[];
  onUpdateMember: (memberId: string, updater: (m: GroupMember) => GroupMember) => void;
  onApplyQuickDiet: (mode: 'all-veg' | 'mixed' | 'all-nonveg') => void;
  onSyncDialToGroupAvg: () => void;
}

const DIET_OPTIONS: { value: DietPreference; label: string; dotClass: string }[] = [
  { value: 'veg', label: 'Veg', dotClass: 'bg-emerald-600' },
  { value: 'nonveg', label: 'Non-Veg', dotClass: 'bg-rose-600' },
  { value: 'jain', label: 'Jain', dotClass: 'bg-amber-600' },
  { value: 'vegan', label: 'Vegan', dotClass: 'bg-teal-600' },
];

const HARD_RESTRICTION_OPTIONS: { value: HardRestriction; label: string }[] = [
  { value: 'pure-veg-kitchen', label: 'Pure-Veg Kitchen' },
  { value: 'gluten-free', label: 'Gluten-Free' },
  { value: 'nut-free', label: 'Nut-Free' },
];

function dietBadgeClasses(diet: DietPreference): string {
  switch (diet) {
    case 'veg':
      return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    case 'nonveg':
      return 'bg-rose-50 text-rose-800 border-rose-200';
    case 'jain':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case 'vegan':
      return 'bg-teal-50 text-teal-800 border-teal-200';
  }
}

function dietShortLabel(diet: DietPreference): string {
  switch (diet) {
    case 'veg':
      return 'Veg';
    case 'nonveg':
      return 'Non-Veg';
    case 'jain':
      return 'Jain';
    case 'vegan':
      return 'Vegan';
  }
}

export const GroupTastePanel: React.FC<GroupTastePanelProps> = ({
  members,
  groupSize,
  noveltyDial,
  activeHardRules,
  onUpdateMember,
  onApplyQuickDiet,
  onSyncDialToGroupAvg,
}) => {
  const [expanded, setExpanded] = useState(false);

  const activeMembers = members.slice(0, groupSize);
  const avgGroupNovelty =
    activeMembers.length > 0
      ? Math.round(
          activeMembers.reduce((sum, m) => sum + m.noveltyPreference, 0) /
            activeMembers.length,
        )
      : noveltyDial;

  const allVeg =
    activeMembers.length > 0 &&
    activeMembers.every((m) => m.diet === 'veg' && m.hardRestrictions.length === 0);
  const allNonVeg =
    activeMembers.length > 0 &&
    activeMembers.every((m) => m.diet === 'nonveg' && m.hardRestrictions.length === 0);
  const hasMixedDiet =
    activeMembers.some((m) => m.diet === 'veg') &&
    activeMembers.some((m) => m.diet === 'nonveg') &&
    activeMembers.every((m) => m.diet === 'veg' || m.diet === 'nonveg') &&
    activeMembers.every((m) => m.hardRestrictions.length === 0);

  return (
    <div className="mt-4 rounded-2xl border border-neutral-200/80 bg-[#FAF9F6] p-3.5 sm:p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-neutral-600">
            <Users className="h-3.5 w-3.5 text-[#FC8019]" />
            {groupSize === 1 ? 'Your Taste & Diet' : `Group Taste Profile (${groupSize})`}
          </span>

          {activeHardRules.length > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
              <ShieldAlert className="h-3 w-3" />
              Hard rules strictly enforced
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Quick Diet Presets */}
          <div className="inline-flex rounded-lg border border-neutral-200 bg-white p-0.5 text-[11px] font-bold">
            <button
              type="button"
              onClick={() => onApplyQuickDiet('all-veg')}
              className={`rounded-md px-2 py-1 transition ${
                allVeg ? 'bg-neutral-900 text-white' : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              All Veg
            </button>
            {groupSize > 1 && (
              <button
                type="button"
                onClick={() => onApplyQuickDiet('mixed')}
                className={`rounded-md px-2 py-1 transition ${
                  hasMixedDiet
                    ? 'bg-neutral-900 text-white'
                    : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                Mixed
              </button>
            )}
            <button
              type="button"
              onClick={() => onApplyQuickDiet('all-nonveg')}
              className={`rounded-md px-2 py-1 transition ${
                allNonVeg
                  ? 'bg-neutral-900 text-white'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              Non-Veg
            </button>
          </div>

          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-2.5 py-1.5 text-xs font-bold text-neutral-800 shadow-2xs transition hover:border-neutral-400 hover:bg-neutral-50"
          >
            <Sliders className="h-3.5 w-3.5 text-[#FC8019]" />
            <span>{expanded ? 'Done Editing' : 'Customize Members'}</span>
            {expanded ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Compact Member Chips Overview (Always visible) */}
      <div className="mt-3 flex flex-wrap gap-2">
        {activeMembers.map((member) => (
          <button
            key={member.id}
            type="button"
            onClick={() => setExpanded(true)}
            className="group flex items-center gap-2 rounded-xl border border-neutral-200/90 bg-white px-2.5 py-1.5 text-left text-xs shadow-2xs transition hover:border-[#FC8019]/50"
          >
            <span className="font-bold text-neutral-900">
              {member.name.replace(' (You)', '')}
            </span>
            <span
              className={`rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${dietBadgeClasses(
                member.diet,
              )}`}
            >
              {dietShortLabel(member.diet)}
            </span>
            {member.hardRestrictions.map((hr) => (
              <span
                key={hr}
                className="rounded-md bg-neutral-900 px-1.5 py-0.5 text-[10px] font-bold text-white"
              >
                {hr === 'pure-veg-kitchen'
                  ? 'Pure-Veg'
                  : hr === 'gluten-free'
                    ? 'GF'
                    : 'Nut-Free'}
              </span>
            ))}
            <span className="hidden text-[11px] text-neutral-500 sm:inline">
              · {member.favoriteCuisines[0] || 'Open'}
            </span>
            <span className="text-[10px] font-semibold text-neutral-400">
              Nov {member.noveltyPreference}
            </span>
          </button>
        ))}
      </div>

      {/* Expandable Per-Member Editor */}
      {expanded && (
        <div className="mt-4 space-y-3 border-t border-neutral-200 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-neutral-600">
              Set individual dietary restrictions, favorite cuisines, and novelty comfort.
              Hard restrictions (Jain, Vegan, Pure-Veg Kitchen, Gluten-Free, Nut-Free) are{' '}
              <strong className="text-neutral-900">never violated</strong>.
            </p>
            {groupSize > 1 && Math.abs(avgGroupNovelty - noveltyDial) >= 3 && (
              <button
                type="button"
                onClick={onSyncDialToGroupAvg}
                className="inline-flex items-center gap-1 rounded-lg border border-orange-200 bg-orange-50 px-2.5 py-1 text-[11px] font-bold text-[#C85300] transition hover:bg-orange-100"
              >
                <Sparkles className="h-3 w-3" />
                Sync Novelty Dial to Group Avg ({avgGroupNovelty})
              </button>
            )}
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {activeMembers.map((member) => (
              <div
                key={member.id}
                className="rounded-xl border border-neutral-200 bg-white p-3.5 shadow-2xs"
              >
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <UserCheck className="h-4 w-4 text-[#FC8019]" />
                    <span className="text-sm font-extrabold text-neutral-900">
                      {member.name}
                    </span>
                  </div>
                  <span className="text-[11px] font-bold text-neutral-500">
                    Novelty: <span className="text-neutral-900">{member.noveltyPreference}/100</span>
                  </span>
                </div>

                {/* Diet Selection */}
                <div className="mb-2.5">
                  <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                    Diet Preference
                  </label>
                  <div className="grid grid-cols-4 gap-1">
                    {DIET_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() =>
                          onUpdateMember(member.id, (m) => ({
                            ...m,
                            diet: opt.value,
                            // Clear pure-veg-kitchen if switching member themselves to nonveg
                            hardRestrictions:
                              opt.value === 'nonveg'
                                ? m.hardRestrictions.filter((r) => r !== 'pure-veg-kitchen')
                                : m.hardRestrictions,
                          }))
                        }
                        className={`flex items-center justify-center gap-1 rounded-lg border py-1.5 text-[11px] font-bold transition ${
                          member.diet === opt.value
                            ? 'border-neutral-900 bg-neutral-900 text-white'
                            : 'border-neutral-200 bg-neutral-50 text-neutral-700 hover:bg-neutral-100'
                        }`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${opt.dotClass}`} />
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Hard Restrictions */}
                <div className="mb-2.5">
                  <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                    Hard Restrictions (Strict)
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {HARD_RESTRICTION_OPTIONS.map((hr) => {
                      const active = member.hardRestrictions.includes(hr.value);
                      return (
                        <button
                          key={hr.value}
                          type="button"
                          onClick={() =>
                            onUpdateMember(member.id, (m) => {
                              const next = active
                                ? m.hardRestrictions.filter((r) => r !== hr.value)
                                : [...m.hardRestrictions, hr.value];
                              return {
                                ...m,
                                diet:
                                  hr.value === 'pure-veg-kitchen' &&
                                  !active &&
                                  m.diet === 'nonveg'
                                    ? 'veg'
                                    : m.diet,
                                hardRestrictions: next,
                              };
                            })
                          }
                          className={`rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
                            active
                              ? 'border-neutral-900 bg-neutral-900 text-white'
                              : 'border-neutral-200 bg-white text-neutral-600 hover:border-neutral-300'
                          }`}
                        >
                          {active ? '✓ ' : '+ '}
                          {hr.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Primary Cuisine & Individual Novelty */}
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor={`cuisine-${member.id}`}
                      className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-neutral-400"
                    >
                      Top Craving
                    </label>
                    <select
                      id={`cuisine-${member.id}`}
                      value={member.favoriteCuisines[0] || AVAILABLE_CUISINES[0]}
                      onChange={(e) => {
                        const val = e.target.value;
                        onUpdateMember(member.id, (m) => ({
                          ...m,
                          favoriteCuisines: [val, ...m.favoriteCuisines.slice(1).filter((c) => c !== val)],
                        }));
                      }}
                      className="w-full rounded-lg border border-neutral-200 bg-neutral-50 px-2.5 py-1.5 text-xs font-semibold text-neutral-800 focus:border-[#FC8019] focus:outline-none"
                    >
                      {AVAILABLE_CUISINES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor={`novelty-${member.id}`}
                      className="mb-1 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-neutral-400"
                    >
                      <span>Personal Novelty</span>
                      <span className="text-neutral-700">{member.noveltyPreference}</span>
                    </label>
                    <input
                      id={`novelty-${member.id}`}
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={member.noveltyPreference}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        onUpdateMember(member.id, (m) => ({
                          ...m,
                          noveltyPreference: val,
                        }));
                      }}
                      className="mt-1 w-full accent-[#FC8019]"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
