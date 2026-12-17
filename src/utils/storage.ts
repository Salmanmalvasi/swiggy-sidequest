import { SideQuestRequest, UserTasteProfile } from '../types';

const STORAGE_KEY_PROFILE = 'sidequest_prototype_profile_v2';
const STORAGE_KEY_PREFS = 'sidequest_prototype_prefs_v2';

export function formatInr(amount: number): string {
  const rounded = Math.round(amount * 100) / 100;
  const isWhole = Math.abs(rounded - Math.round(rounded)) < 0.005;
  if (isWhole) {
    return `₹${Math.round(rounded).toLocaleString('en-IN')}`;
  }
  return `₹${rounded.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function loadPersistedProfile(fallback: UserTasteProfile): UserTasteProfile {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_PROFILE);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<UserTasteProfile>;
    if (!parsed || typeof parsed !== 'object' || !parsed.funnel || !parsed.cuisineAffinities) {
      return fallback;
    }
    return {
      ...fallback,
      ...parsed,
      funnel: {
        ...fallback.funnel,
        ...parsed.funnel,
      },
      orderHistory: Array.isArray(parsed.orderHistory) ? parsed.orderHistory : [],
      feedbackHistory: Array.isArray(parsed.feedbackHistory) ? parsed.feedbackHistory : [],
      historicalRestaurantIds: Array.isArray(parsed.historicalRestaurantIds)
        ? parsed.historicalRestaurantIds
        : fallback.historicalRestaurantIds,
      deprioritizedRestaurantIds: Array.isArray(parsed.deprioritizedRestaurantIds)
        ? parsed.deprioritizedRestaurantIds
        : [],
      friendRecommendedRestaurantIds: Array.isArray(parsed.friendRecommendedRestaurantIds)
        ? parsed.friendRecommendedRestaurantIds
        : [],
    };
  } catch {
    return fallback;
  }
}

export function savePersistedProfile(profile: UserTasteProfile): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY_PROFILE, JSON.stringify(profile));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function loadPersistedRequest(fallback: SideQuestRequest): SideQuestRequest {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_PREFS);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<SideQuestRequest>;
    if (
      !parsed ||
      typeof parsed.groupSize !== 'number' ||
      typeof parsed.budget !== 'number' ||
      !Array.isArray(parsed.members) ||
      parsed.members.length !== parsed.groupSize
    ) {
      return fallback;
    }
    const clampedSize = Math.max(1, Math.min(6, Math.round(parsed.groupSize)));
    const clampedBudget = Math.max(
      clampedSize * 150,
      Math.min(clampedSize * 500, Math.round(parsed.budget)),
    );
    return {
      ...fallback,
      ...parsed,
      groupSize: clampedSize,
      budget: clampedBudget,
      noveltyDial:
        typeof parsed.noveltyDial === 'number'
          ? Math.max(0, Math.min(100, Math.round(parsed.noveltyDial)))
          : fallback.noveltyDial,
    };
  } catch {
    return fallback;
  }
}

export function savePersistedRequest(req: SideQuestRequest): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY_PREFS, JSON.stringify(req));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function clearPersistedPrototypeState(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_KEY_PROFILE);
    window.localStorage.removeItem(STORAGE_KEY_PREFS);
  } catch {
    // Ignore errors
  }
}
