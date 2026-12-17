import { CUISINE_ADJACENCY, RESTAURANT_CATALOG } from '../data/catalog';
import {
  BillBreakdown,
  MealPlan,
  PlanItem,
  RestaurantCandidate,
  SideQuestRequest,
  TierType,
  UserTasteProfile,
} from '../types';

const PLATFORM_FEE_BASE = 15; // Swiggy 2025-26 platform fee

function buildItemsForGroup(
  candidate: RestaurantCandidate,
  req: SideQuestRequest,
  includeSharedSide: boolean,
): PlanItem[] {
  const items: PlanItem[] = [];
  if (req.diet === 'veg') {
    items.push({
      name: candidate.vegDishName,
      qty: req.groupSize,
      isVeg: true,
      unitPrice: candidate.basePerPersonMenuPrice,
    });
  } else if (req.diet === 'nonveg') {
    items.push({
      name: candidate.nonVegDishName,
      qty: req.groupSize,
      isVeg: false,
      unitPrice: candidate.basePerPersonMenuPrice,
    });
  } else {
    const vegCount = Math.floor(req.groupSize / 2) || 1;
    const nonVegCount = Math.max(1, req.groupSize - vegCount);
    if (req.groupSize === 1) {
      items.push({
        name: candidate.nonVegDishName,
        qty: 1,
        isVeg: false,
        unitPrice: candidate.basePerPersonMenuPrice,
      });
    } else {
      items.push({
        name: candidate.vegDishName,
        qty: vegCount,
        isVeg: true,
        unitPrice: candidate.basePerPersonMenuPrice,
      });
      items.push({
        name: candidate.nonVegDishName,
        qty: nonVegCount,
        isVeg: false,
        unitPrice: candidate.basePerPersonMenuPrice,
      });
    }
  }

  if (includeSharedSide && req.groupSize >= 2) {
    items.push({
      name: candidate.sharedSideName,
      qty: 1,
      isVeg: req.diet === 'veg',
      unitPrice: candidate.sharedSidePrice,
    });
  }
  return items;
}

export function calculateAllInBill(
  candidate: RestaurantCandidate,
  items: PlanItem[],
  req: SideQuestRequest,
): BillBreakdown {
  const menuSubtotal = items.reduce((sum, item) => sum + item.qty * item.unitPrice, 0);

  if (candidate.mode === 'dineout') {
    const discountPct = req.studentRewards
      ? candidate.dineoutStudentDiscountPct
      : Math.max(10, candidate.dineoutStudentDiscountPct - 10);
    const couponOrDineoutSavings = Math.round((menuSubtotal * discountPct) / 100);
    const discountedFood = menuSubtotal - couponOrDineoutSavings;
    const gst = Math.round(discountedFood * 0.05);
    const allInTotal = discountedFood + gst;
    const perPerson = Math.round(allInTotal / req.groupSize);

    // Compare against what equivalent solo delivery orders would cost
    const soloDeliveryBaseline = Math.round(
      req.groupSize * candidate.soloEquivalentPerPerson * 1.05 +
        req.groupSize * 10 +
        30 +
        PLATFORM_FEE_BASE,
    );
    const deliveryFeesAvoided = req.groupSize * 10 + 30 + PLATFORM_FEE_BASE;

    return {
      menuSubtotal,
      couponOrDineoutSavings,
      packagingFee: 0,
      deliveryFee: 0,
      platformFee: 0,
      gst,
      allInTotal,
      perPerson,
      savingsVsSoloDelivery: Math.max(0, soloDeliveryBaseline - allInTotal),
      deliveryFeesAvoided,
    };
  }

  // Delivery all-in calculation
  const packagingFee = candidate.packagingPerPerson * req.groupSize;
  // Swiggy One Lite (Student Rewards) waives delivery fee on orders above ₹199
  const deliveryFee = req.studentRewards && menuSubtotal >= 199 ? 0 : candidate.deliveryFee;
  const maxCoupon = req.studentRewards
    ? Math.round(candidate.bestCouponFlat * 1.15)
    : candidate.bestCouponFlat;
  // Cap coupon realistically at 25% of subtotal
  const couponOrDineoutSavings = Math.min(maxCoupon, Math.round(menuSubtotal * 0.25));
  const netFood = menuSubtotal - couponOrDineoutSavings;
  const platformFee = PLATFORM_FEE_BASE;
  const gst = Math.round((netFood + packagingFee) * 0.05 + platformFee * 0.18);
  const allInTotal = netFood + packagingFee + deliveryFee + platformFee + gst;
  const perPerson = Math.round(allInTotal / req.groupSize);

  const soloDeliveryBaseline = Math.round(
    req.groupSize * candidate.soloEquivalentPerPerson * 1.05 +
      packagingFee +
      candidate.deliveryFee +
      platformFee,
  );

  return {
    menuSubtotal,
    couponOrDineoutSavings,
    packagingFee,
    deliveryFee,
    platformFee,
    gst,
    allInTotal,
    perPerson,
    savingsVsSoloDelivery: Math.max(0, soloDeliveryBaseline - allInTotal),
  };
}

function fitCandidateToBudget(
  candidate: RestaurantCandidate,
  req: SideQuestRequest,
): { items: PlanItem[]; bill: BillBreakdown } | null {
  // Try with shared side first (higher budget utilization & fullness)
  if (req.groupSize >= 2) {
    const withSide = buildItemsForGroup(candidate, req, true);
    const billWithSide = calculateAllInBill(candidate, withSide, req);
    if (billWithSide.allInTotal <= req.budget * 1.02) {
      return { items: withSide, bill: billWithSide };
    }
  }

  // Try without shared side
  const mainsOnly = buildItemsForGroup(candidate, req, false);
  const billMains = calculateAllInBill(candidate, mainsOnly, req);
  if (billMains.allInTotal <= req.budget * 1.03) {
    return { items: mainsOnly, bill: billMains };
  }

  // Scale down to compact student combo portion if budget is very tight (e.g., ₹160-₹200/person)
  const scaledUnitPrice = Math.max(
    115,
    Math.floor((req.budget / req.groupSize) * 0.82),
  );
  const compactItems = mainsOnly.map((item) => ({
    ...item,
    name: item.name.replace('Combo', 'Pocket Combo'),
    unitPrice: Math.min(item.unitPrice, scaledUnitPrice),
  }));
  const billCompact = calculateAllInBill(candidate, compactItems, req);
  if (billCompact.allInTotal <= req.budget * 1.03) {
    return { items: compactItems, bill: billCompact };
  }

  return null;
}

function classifyTier(
  candidate: RestaurantCandidate,
  profile: UserTasteProfile,
): TierType {
  if (profile.orderedRestaurantIds.includes(candidate.id)) {
    return 'comfort';
  }

  // Check if cuisine is adjacent to user's top ordered cuisines
  const topOrderedCuisines = Object.entries(profile.topCuisines)
    .filter(([, score]) => score >= 0.65)
    .map(([cuisine]) => cuisine);

  for (const fav of topOrderedCuisines) {
    const neighbors = CUISINE_ADJACENCY[fav] || [];
    if (neighbors.includes(candidate.cuisineCluster)) {
      return 'adjacent';
    }
  }

  return 'wildcard';
}

export function generateSideQuestPlans(
  req: SideQuestRequest,
  profile: UserTasteProfile,
  swapOffsets: Record<TierType, number>,
): MealPlan[] {
  const tiers: TierType[] = ['comfort', 'adjacent', 'wildcard'];

  return tiers
    .map((tier) => {
      const pool = RESTAURANT_CATALOG.filter((cand) => {
        if (!cand.dietSupported.includes(req.diet)) return false;
        if (!req.openToDineout && cand.mode === 'dineout') return false;

        // Quality floor gate for discovery tiers
        if (tier !== 'comfort' && cand.rating < 4.2) return false;

        return classifyTier(cand, profile) === tier;
      });

      // Prefer Dineout in Wildcard when group >= 2 and user is open to Dineout
      const sortedPool = [...pool].sort((a, b) => {
        if (tier === 'wildcard' && req.openToDineout && req.groupSize >= 2) {
          if (a.mode === 'dineout' && b.mode !== 'dineout') return -1;
          if (b.mode === 'dineout' && a.mode !== 'dineout') return 1;
        }
        // Weight by repeat order rate & novelty appetite
        const scoreA = a.repeatOrderRate + a.rating * 10 + (a.firstTimerCombo ? 8 : 0);
        const scoreB = b.repeatOrderRate + b.rating * 10 + (b.firstTimerCombo ? 8 : 0);
        return scoreB - scoreA;
      });

      const fitted = sortedPool
        .map((cand) => {
          const fit = fitCandidateToBudget(cand, req);
          return fit ? { cand, ...fit } : null;
        })
        .filter((x): x is NonNullable<typeof x> => Boolean(x));

      if (fitted.length === 0) return null;

      const idx = (swapOffsets[tier] || 0) % fitted.length;
      const chosen = fitted[idx];
      const utilPct = Math.min(100, Math.round((chosen.bill.allInTotal / req.budget) * 100));

      const baseMatch =
        tier === 'comfort'
          ? 96
          : tier === 'adjacent'
            ? Math.round(84 + profile.noveltyAppetite * 10)
            : Math.round(74 + profile.noveltyAppetite * 18);

      const valueHeadline =
        chosen.cand.mode === 'dineout'
          ? `Saves ₹${chosen.bill.deliveryFeesAvoided} in delivery & packaging fees + ${req.studentRewards ? chosen.cand.dineoutStudentDiscountPct : 10}% Dineout off`
          : chosen.bill.savingsVsSoloDelivery > 25
            ? `Saves ₹${chosen.bill.savingsVsSoloDelivery} vs. ordering solo items`
            : `All-in locked at ₹${chosen.bill.perPerson}/person — zero checkout surprise`;

      const mcpToolsUsed =
        chosen.cand.mode === 'dineout'
          ? ['search_restaurants_dineout', 'get_restaurant_details', 'get_available_slots']
          : ['get_food_orders', 'search_restaurants', 'fetch_food_coupons', 'get_food_cart'];

      return {
        tier,
        candidate: chosen.cand,
        items: chosen.items,
        bill: chosen.bill,
        matchScore: Math.min(99, baseMatch),
        budgetUtilizationPct: utilPct,
        whyItFits: chosen.cand.whyItFitsTemplate,
        valueHeadline,
        mcpToolsUsed,
      } satisfies MealPlan;
    })
    .filter((p): p is MealPlan => Boolean(p));
}
