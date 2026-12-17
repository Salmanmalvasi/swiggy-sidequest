import { CUISINE_ADJACENCY, RESTAURANT_CATALOG } from '../data/catalog';
import {
  BillBreakdown,
  ComparisonBaseline,
  DietPreference,
  DishOption,
  EngineDiagnostics,
  GroupCompatibility,
  GroupMember,
  HardRestriction,
  MealPlan,
  MemberCompatibilityStatus,
  PlanItem,
  PostOrderFeedbackAnswers,
  PostOrderFeedbackEntry,
  PricingTier,
  RestaurantCandidate,
  SideQuestPlanResult,
  SideQuestRequest,
  SimulatedOrderRecord,
  TierEmptyReason,
  TierType,
  UserTasteProfile,
} from '../types';
import { formatInr } from '../utils/storage';

export const ILLUSTRATIVE_PLATFORM_FEE = 10;
export const EQUIV_DELIVERY_PACKAGING_PER_PERSON = 10;
export const EQUIV_DELIVERY_FEE = 35;

export function getActiveMembers(req: SideQuestRequest): GroupMember[] {
  return req.members.slice(0, req.groupSize);
}

export function getActiveHardRules(members: GroupMember[]): {
  needsPureVegKitchen: boolean;
  needsGlutenFree: boolean;
  needsNutFree: boolean;
  needsJain: boolean;
  needsVegan: boolean;
  needsVeg: boolean;
  allNonVeg: boolean;
  labels: string[];
} {
  const needsPureVegKitchen = members.some((m) =>
    m.hardRestrictions.includes('pure-veg-kitchen'),
  );
  const needsGlutenFree = members.some((m) => m.hardRestrictions.includes('gluten-free'));
  const needsNutFree = members.some((m) => m.hardRestrictions.includes('nut-free'));
  const needsJain = members.some((m) => m.diet === 'jain');
  const needsVegan = members.some((m) => m.diet === 'vegan');
  const needsVeg = members.some((m) => m.diet === 'veg');
  const allNonVeg =
    members.length > 0 &&
    members.every((m) => m.diet === 'nonveg') &&
    !needsPureVegKitchen;

  const labels: string[] = [];
  if (needsPureVegKitchen) labels.push('Pure-Veg Kitchen Only');
  if (needsJain) labels.push('Jain Options Required');
  if (needsVegan) labels.push('Vegan Options Required');
  if (needsVeg && !needsPureVegKitchen) labels.push('Veg Options Required');
  if (needsGlutenFree) labels.push('Gluten-Free Required');
  if (needsNutFree) labels.push('Nut-Free Required');
  if (allNonVeg) labels.push('Non-Veg Menu Required');

  return {
    needsPureVegKitchen,
    needsGlutenFree,
    needsNutFree,
    needsJain,
    needsVegan,
    needsVeg,
    allNonVeg,
    labels,
  };
}

/**
 * Ironclad hard dietary restriction check.
 * A restaurant failing any member's hard dietary rule is NEVER recommended.
 */
export function satisfiesHardRestrictions(
  candidate: RestaurantCandidate,
  members: GroupMember[],
): boolean {
  const rules = getActiveHardRules(members);

  if (rules.needsPureVegKitchen && !candidate.isPureVeg) return false;
  if (rules.needsJain && (!candidate.supportsJain || !candidate.dishes.jain)) return false;
  if (rules.needsVegan && (!candidate.supportsVegan || !candidate.dishes.vegan)) return false;
  if (rules.needsVeg && (!candidate.hasVeg || !candidate.dishes.veg)) return false;
  if (rules.needsGlutenFree && !candidate.glutenFree) return false;
  if (rules.needsNutFree && !candidate.nutFree) return false;
  if (rules.allNonVeg && (!candidate.hasNonVeg || !candidate.dishes.nonVeg)) return false;

  return true;
}

export function isSharedSideSafeForGroup(
  candidate: RestaurantCandidate,
  members: GroupMember[],
): boolean {
  const rules = getActiveHardRules(members);
  const side = candidate.sharedSide;

  if ((rules.needsVeg || rules.needsJain || rules.needsVegan || rules.needsPureVegKitchen) && !side.isVeg) {
    return false;
  }
  if (rules.needsJain && !side.isJainSafe) return false;
  if (rules.needsVegan && !side.isVeganSafe) return false;
  if (rules.needsGlutenFree && !side.isGlutenFree) return false;
  if (rules.needsNutFree && !side.isNutFree) return false;
  return true;
}

function selectDishForMember(
  candidate: RestaurantCandidate,
  member: GroupMember,
  needsPureVegKitchen: boolean,
): { dish: DishOption; dietTag: DietPreference } {
  if (member.diet === 'jain' && candidate.dishes.jain) {
    return { dish: candidate.dishes.jain, dietTag: 'jain' };
  }
  if (member.diet === 'vegan' && candidate.dishes.vegan) {
    return { dish: candidate.dishes.vegan, dietTag: 'vegan' };
  }
  if (member.diet === 'nonveg' && !needsPureVegKitchen && candidate.dishes.nonVeg) {
    return { dish: candidate.dishes.nonVeg, dietTag: 'nonveg' };
  }
  return { dish: candidate.dishes.veg, dietTag: 'veg' };
}

export function buildGroupItems(
  candidate: RestaurantCandidate,
  members: GroupMember[],
  pricingTier: PricingTier,
  includeSharedSide: boolean,
): PlanItem[] {
  const rules = getActiveHardRules(members);
  const grouped = new Map<string, PlanItem>();

  for (const member of members) {
    const { dish, dietTag } = selectDishForMember(
      candidate,
      member,
      rules.needsPureVegKitchen,
    );
    const unitPrice =
      pricingTier === 'standard' ? dish.standardPrice : dish.valueComboPrice;
    const itemName =
      pricingTier === 'combo' ? `${dish.name} (Value Portion)` : dish.name;
    const key = `${dietTag}::${itemName}`;
    const existing = grouped.get(key);
    if (existing) {
      existing.qty += 1;
    } else {
      grouped.set(key, {
        name: itemName,
        qty: 1,
        dietTag,
        unitPrice,
        unbundledUnitPrice: dish.unbundledPrice,
      });
    }
  }

  const items = Array.from(grouped.values());

  if (
    includeSharedSide &&
    members.length >= 2 &&
    isSharedSideSafeForGroup(candidate, members)
  ) {
    const sideDietTag: DietPreference = rules.needsJain
      ? 'jain'
      : rules.needsVegan
        ? 'vegan'
        : 'veg';
    items.push({
      name: candidate.sharedSide.name,
      qty: 1,
      dietTag: sideDietTag,
      unitPrice: candidate.sharedSide.price,
      unbundledUnitPrice: candidate.sharedSide.price,
    });
  }

  return items;
}

/**
 * Deterministic, internally consistent all-in financial engine.
 * Invariant guaranteed for every calculation:
 *   finalPayable === itemSubtotal - discountAmount + packagingCharges + deliveryCharges + platformFee + taxes
 * Every savings claim is strictly derived from an explicit, inspectable comparison baseline.
 */
export function calculateAllInBill(
  candidate: RestaurantCandidate,
  items: PlanItem[],
  req: SideQuestRequest,
): BillBreakdown {
  const itemSubtotal = items.reduce((sum, item) => sum + item.qty * item.unitPrice, 0);

  if (candidate.mode === 'dineout') {
    const discountAmount = req.simulateOffer
      ? Math.round((itemSubtotal * candidate.illustrativeDineoutOfferPct) / 100)
      : 0;
    const netFood = itemSubtotal - discountAmount;
    const packagingCharges = 0;
    const deliveryCharges = 0;
    const platformFee = 0;
    const taxes = Math.round(netFood * 0.05);
    const finalPayable =
      netFood + packagingCharges + deliveryCharges + platformFee + taxes;
    const perPerson = Number((finalPayable / req.groupSize).toFixed(2));
    const budgetRemaining = req.budget - finalPayable;

    // Explicit Comparison Baseline: Equivalent Delivery order for the exact same menu subtotal
    const equivPackaging = EQUIV_DELIVERY_PACKAGING_PER_PERSON * req.groupSize;
    const equivDelivery = EQUIV_DELIVERY_FEE;
    const equivPlatform = ILLUSTRATIVE_PLATFORM_FEE;
    const equivFoodAndPkgGst = Math.round((itemSubtotal + equivPackaging) * 0.05);
    const equivFeeGst = Math.round((equivPlatform + equivDelivery) * 0.18);
    const equivTaxes = equivFoodAndPkgGst + equivFeeGst;
    const equivTotal =
      itemSubtotal + equivPackaging + equivDelivery + equivPlatform + equivTaxes;

    const deliveryFeesAvoided =
      equivPackaging +
      equivDelivery +
      equivPlatform +
      equivFeeGst +
      Math.round(equivPackaging * 0.05);

    const baseline: ComparisonBaseline = {
      label: 'Equivalent Delivery Baseline',
      description: `Same ${formatInr(itemSubtotal)} food subtotal delivered (${formatInr(equivPackaging)} packaging + ${formatInr(equivDelivery)} delivery + ${formatInr(equivPlatform)} platform + ${formatInr(equivTaxes)} GST, no Dineout offer)`,
      itemSubtotal,
      packagingCharges: equivPackaging,
      deliveryCharges: equivDelivery,
      platformFee: equivPlatform,
      taxes: equivTaxes,
      totalPayable: equivTotal,
    };

    const savingsVsBaseline = Math.max(0, equivTotal - finalPayable);

    return {
      itemSubtotal,
      discountAmount,
      discountLabel: req.simulateOffer
        ? `Illustrative Dineout offer (${candidate.illustrativeDineoutOfferPct}% · unverified)`
        : 'Dineout offer simulation off',
      packagingCharges,
      platformFee,
      deliveryCharges,
      taxes,
      taxFormulaLabel: 'Est. 5% restaurant GST on discounted food subtotal',
      finalPayable,
      perPerson,
      budgetRemaining,
      isEstimated: true,
      offerVerified: false,
      baseline,
      savingsVsBaseline,
      deliveryFeesAvoided,
    };
  }

  // Delivery calculation
  const rawDiscount = req.simulateOffer
    ? Math.min(
        candidate.illustrativePromoCap,
        Math.round((itemSubtotal * candidate.illustrativePromoPct) / 100),
      )
    : 0;
  const discountAmount = Math.min(rawDiscount, itemSubtotal);
  const netFood = itemSubtotal - discountAmount;
  const packagingCharges = candidate.packagingPerPerson * req.groupSize;
  const deliveryCharges =
    req.simulateOffer && itemSubtotal >= 199 ? 0 : candidate.deliveryFee;
  const platformFee = ILLUSTRATIVE_PLATFORM_FEE;
  const foodAndPkgGst = Math.round((netFood + packagingCharges) * 0.05);
  const feeGst = Math.round((platformFee + deliveryCharges) * 0.18);
  const taxes = foodAndPkgGst + feeGst;
  const finalPayable =
    netFood + packagingCharges + deliveryCharges + platformFee + taxes;
  const perPerson = Number((finalPayable / req.groupSize).toFixed(2));
  const budgetRemaining = req.budget - finalPayable;

  // Explicit Comparison Baseline: Unbundled a-la-carte delivery without simulated offers
  const baselineSubtotal = items.reduce(
    (sum, item) => sum + item.qty * item.unbundledUnitPrice,
    0,
  );
  const baselinePackaging = candidate.packagingPerPerson * req.groupSize;
  const baselineDelivery = candidate.deliveryFee;
  const baselinePlatform = ILLUSTRATIVE_PLATFORM_FEE;
  const baselineTaxes =
    Math.round((baselineSubtotal + baselinePackaging) * 0.05) +
    Math.round((baselinePlatform + baselineDelivery) * 0.18);
  const baselineTotal =
    baselineSubtotal +
    baselinePackaging +
    baselineDelivery +
    baselinePlatform +
    baselineTaxes;

  const baseline: ComparisonBaseline = {
    label: 'Unbundled Delivery Baseline',
    description: `Same dishes ordered unbundled (${formatInr(baselineSubtotal)} menu + ${formatInr(baselinePackaging)} packaging + ${formatInr(baselineDelivery)} delivery + ${formatInr(baselinePlatform)} platform + ${formatInr(baselineTaxes)} GST, no promo)`,
    itemSubtotal: baselineSubtotal,
    packagingCharges: baselinePackaging,
    deliveryCharges: baselineDelivery,
    platformFee: baselinePlatform,
    taxes: baselineTaxes,
    totalPayable: baselineTotal,
  };

  const savingsVsBaseline = Math.max(0, baselineTotal - finalPayable);

  return {
    itemSubtotal,
    discountAmount,
    discountLabel: req.simulateOffer
      ? `Illustrative promo (${candidate.illustrativePromoPct}%, max ${formatInr(candidate.illustrativePromoCap)} · simulated)`
      : 'Promo simulation off',
    packagingCharges,
    platformFee,
    deliveryCharges,
    taxes,
    taxFormulaLabel: '5% GST on net food + packaging, 18% GST on platform + delivery',
    finalPayable,
    perPerson,
    budgetRemaining,
    isEstimated: false,
    offerVerified: false,
    baseline,
    savingsVsBaseline,
  };
}

/**
 * Strictly fits a candidate within req.budget using pre-defined real menu tiers.
 * Never exceeds req.budget and never synthesizes arbitrary dish discounts.
 */
export function fitCandidateToBudget(
  candidate: RestaurantCandidate,
  req: SideQuestRequest,
): {
  fit: {
    items: PlanItem[];
    bill: BillBreakdown;
    pricingTierUsed: PricingTier;
    includesSharedSide: boolean;
  } | null;
  minPossiblePayable: number;
} {
  const members = getActiveMembers(req);
  const canIncludeSide =
    members.length >= 2 && isSharedSideSafeForGroup(candidate, members);

  const attempts: { tier: PricingTier; side: boolean }[] = [];
  if (canIncludeSide) attempts.push({ tier: 'standard', side: true });
  attempts.push({ tier: 'standard', side: false });
  if (canIncludeSide) attempts.push({ tier: 'combo', side: true });
  attempts.push({ tier: 'combo', side: false });

  let minPossiblePayable = Infinity;

  for (const attempt of attempts) {
    const items = buildGroupItems(candidate, members, attempt.tier, attempt.side);
    const bill = calculateAllInBill(candidate, items, req);
    if (bill.finalPayable < minPossiblePayable) {
      minPossiblePayable = bill.finalPayable;
    }
    if (bill.finalPayable <= req.budget) {
      return {
        fit: {
          items,
          bill,
          pricingTierUsed: attempt.tier,
          includesSharedSide: attempt.side,
        },
        minPossiblePayable: Math.min(minPossiblePayable, bill.finalPayable),
      };
    }
  }

  return { fit: null, minPossiblePayable };
}

export function getCoreFamiliarCuisines(
  members: GroupMember[],
  profile: UserTasteProfile,
): Set<string> {
  const core = new Set<string>();

  for (const [cuisine, score] of Object.entries(profile.cuisineAffinities)) {
    if (score >= 0.6) core.add(cuisine);
  }

  // Cuisines favored by multiple group members (or the solo user) are core familiar cuisines
  const counts = new Map<string, number>();
  for (const member of members) {
    for (const c of member.favoriteCuisines) {
      counts.set(c, (counts.get(c) || 0) + 1);
    }
  }

  const threshold = members.length === 1 ? 1 : 2;
  for (const [cuisine, count] of counts.entries()) {
    if (count >= threshold) core.add(cuisine);
  }

  return core;
}

export function classifyTier(
  candidate: RestaurantCandidate,
  members: GroupMember[],
  profile: UserTasteProfile,
): TierType {
  if (profile.historicalRestaurantIds.includes(candidate.id)) {
    return 'comfort';
  }

  const coreCuisines = getCoreFamiliarCuisines(members, profile);
  if (coreCuisines.has(candidate.cuisineCluster)) {
    return 'adjacent';
  }

  for (const core of coreCuisines) {
    const neighbors = CUISINE_ADJACENCY[core] || [];
    if (neighbors.includes(candidate.cuisineCluster)) {
      return 'adjacent';
    }
  }

  return 'wildcard';
}

export function computeNoveltyScore(
  candidate: RestaurantCandidate,
  members: GroupMember[],
  profile: UserTasteProfile,
): number {
  let score = candidate.baseNovelty;

  if (profile.historicalRestaurantIds.includes(candidate.id)) {
    score -= 8;
  }

  const profileAffinity = profile.cuisineAffinities[candidate.cuisineCluster] ?? 0.15;
  score -= Math.round((profileAffinity - 0.35) * 14);

  const memberLikers = members.filter((m) =>
    m.favoriteCuisines.includes(candidate.cuisineCluster),
  ).length;
  if (members.length > 0) {
    const memberShare = memberLikers / members.length;
    score -= Math.round(memberShare * 10);
  }

  if (candidate.mode === 'dineout') {
    score += 3;
  }

  return Math.max(5, Math.min(98, Math.round(score)));
}

export function computeGroupCompatibility(
  candidate: RestaurantCandidate,
  members: GroupMember[],
  profile: UserTasteProfile,
  req: SideQuestRequest,
  noveltyScore: number,
  bill: BillBreakdown,
): GroupCompatibility {
  const rules = getActiveHardRules(members);
  const dietCounts: Record<DietPreference, number> = {
    veg: 0,
    nonveg: 0,
    jain: 0,
    vegan: 0,
  };
  for (const m of members) {
    dietCounts[m.diet] += 1;
  }

  const dietParts: string[] = [];
  if (dietCounts.jain > 0) dietParts.push(`${dietCounts.jain} Jain`);
  if (dietCounts.vegan > 0) dietParts.push(`${dietCounts.vegan} Vegan`);
  if (dietCounts.veg > 0) dietParts.push(`${dietCounts.veg} Veg`);
  if (dietCounts.nonveg > 0) dietParts.push(`${dietCounts.nonveg} Non-Veg`);

  const dietarySummary =
    members.length === 1
      ? `Dietary fit verified (${dietParts.join(', ')})`
      : `All ${members.length} dietary rules met (${dietParts.join(', ')})`;

  const memberStatuses: MemberCompatibilityStatus[] = [];
  let totalMemberScore = 0;

  for (const member of members) {
    let mScore = 62; // base after passing hard dietary rules
    const exactCuisineMatch = member.favoriteCuisines.includes(candidate.cuisineCluster);
    const adjacentCuisineMatch = member.favoriteCuisines.some((fav) =>
      (CUISINE_ADJACENCY[fav] || []).includes(candidate.cuisineCluster),
    );

    if (exactCuisineMatch) mScore += 24;
    else if (adjacentCuisineMatch) mScore += 14;
    else mScore += 4;

    // Novelty comfort alignment for this individual member
    const noveltyGap = Math.abs(noveltyScore - member.noveltyPreference);
    if (noveltyGap <= 18) mScore += 14;
    else if (noveltyGap <= 32) mScore += 7;
    else mScore -= Math.min(12, Math.round((noveltyGap - 32) * 0.25));

    // If member prefers non-veg but venue is pure-veg due to another member's rule or venue choice
    if (member.diet === 'nonveg' && candidate.isPureVeg) {
      mScore -= 8;
    }

    const clamped = Math.max(45, Math.min(99, mScore));
    totalMemberScore += clamped;

    const fit: MemberCompatibilityStatus['fit'] =
      clamped >= 84 ? 'great' : clamped >= 70 ? 'good' : 'balanced';

    let note = '';
    if (exactCuisineMatch) {
      note = `Matches ${candidate.cuisine} preference`;
    } else if (adjacentCuisineMatch) {
      note = `Close to ${member.favoriteCuisines[0]}`;
    } else if (member.diet === 'nonveg' && candidate.isPureVeg) {
      note = rules.needsPureVegKitchen
        ? 'Veg meal (honors group pure-veg rule)'
        : 'All-veg menu fit';
    } else if (noveltyScore > member.noveltyPreference + 25) {
      note = 'Stretches comfort zone';
    } else {
      note = 'Fits budget & diet';
    }

    memberStatuses.push({
      memberId: member.id,
      memberName: member.name.replace(' (You)', ''),
      diet: member.diet,
      fit,
      note,
    });
  }

  // Blend member average with profile affinity & budget comfort
  const avgMemberScore =
    members.length > 0 ? totalMemberScore / members.length : 80;
  const profileAff = profile.cuisineAffinities[candidate.cuisineCluster] ?? 0.2;
  const dialGap = Math.abs(noveltyScore - req.noveltyDial);
  const dialBonus = Math.max(-6, Math.round((30 - dialGap) * 0.15));
  const budgetComfort = bill.budgetRemaining >= 0 ? 3 : -15;
  const finalScore = Math.max(
    52,
    Math.min(99, Math.round(avgMemberScore + (profileAff - 0.35) * 6 + dialBonus + budgetComfort)),
  );

  // Build crisp, human-understandable group explanation
  const directFans = members
    .filter((m) => m.favoriteCuisines.includes(candidate.cuisineCluster))
    .map((m) => m.name.replace(' (You)', ''));
  const adjacentFans = members
    .filter(
      (m) =>
        !m.favoriteCuisines.includes(candidate.cuisineCluster) &&
        m.favoriteCuisines.some((fav) =>
          (CUISINE_ADJACENCY[fav] || []).includes(candidate.cuisineCluster),
        ),
    )
    .map((m) => m.name.replace(' (You)', ''));

  const avgGroupNovelty =
    members.length > 0
      ? Math.round(
          members.reduce((sum, m) => sum + m.noveltyPreference, 0) / members.length,
        )
      : req.noveltyDial;

  const explanationParts: string[] = [];

  if (members.length === 1) {
    const solo = members[0];
    if (directFans.length > 0) {
      explanationParts.push(`Matches your ${candidate.cuisine} preference`);
    } else if (adjacentFans.length > 0) {
      explanationParts.push(`Bridges naturally from your ${solo.favoriteCuisines[0] || 'familiar'} taste`);
    } else {
      explanationParts.push(`Introduces ${candidate.cuisine} aligned with your ${req.noveltyDial}/100 novelty dial`);
    }
    if (rules.labels.length > 0) {
      explanationParts.push(`honors ${rules.labels.join(' & ').toLowerCase()}`);
    }
  } else {
    if (directFans.length > 0) {
      explanationParts.push(
        `Hits ${directFans.join(' & ')}’s ${candidate.cuisine} preference`,
      );
    } else if (adjacentFans.length > 0) {
      explanationParts.push(
        `Flavor-bridges ${adjacentFans.slice(0, 2).join(' & ')}’s favorites into ${candidate.cuisine}`,
      );
    } else {
      explanationParts.push(
        `Fresh ${candidate.cuisine} option balanced against the group’s ${avgGroupNovelty}/100 avg novelty`,
      );
    }

    if (rules.needsPureVegKitchen) {
      const pureVegRequester = members.find((m) =>
        m.hardRestrictions.includes('pure-veg-kitchen'),
      );
      explanationParts.push(
        `strictly honors ${pureVegRequester?.name.replace(' (You)', '') || 'group'}’s Pure-Veg Kitchen rule`,
      );
    } else if (rules.needsJain || rules.needsVegan || rules.needsGlutenFree || rules.needsNutFree) {
      const hardList: string[] = [];
      if (rules.needsJain) hardList.push('Jain');
      if (rules.needsVegan) hardList.push('Vegan');
      if (rules.needsGlutenFree) hardList.push('Gluten-Free');
      if (rules.needsNutFree) hardList.push('Nut-Free');
      explanationParts.push(`safely covers ${hardList.join(' + ')} needs`);
    } else if (dietCounts.veg > 0 && dietCounts.nonveg > 0) {
      explanationParts.push(
        candidate.isPureVeg
          ? 'all-veg menu everyone can share'
          : `serves both Veg (${dietCounts.veg}) & Non-Veg (${dietCounts.nonveg})`,
      );
    }
  }

  return {
    score: finalScore,
    dietarySummary,
    honoredHardRules: rules.labels,
    explanation: `${explanationParts.join(', ')} while keeping each person at ${formatInr(bill.perPerson)}.`,
    memberStatuses,
  };
}

export function getNoveltyDialLabel(dial: number): {
  label: string;
  description: string;
  recommendedTier: TierType;
} {
  if (dial <= 30) {
    return {
      label: 'Play It Safe',
      description: 'Prioritizes familiar favorites and gentle flavor steps.',
      recommendedTier: 'comfort',
    };
  }
  if (dial <= 69) {
    return {
      label: 'Balanced Explorer',
      description: 'Balances familiar comfort with high-confidence adjacent upgrades.',
      recommendedTier: 'adjacent',
    };
  }
  if (dial <= 85) {
    return {
      label: 'Curious Foodie',
      description: 'Surfaces bolder regional & global dishes with strong value.',
      recommendedTier: 'wildcard',
    };
  }
  return {
    label: 'Full Adventure',
    description: 'Maximizes cuisine & dine-in novelty while respecting budget & diet.',
    recommendedTier: 'wildcard',
  };
}

export function getTargetNoveltyByTier(dial: number): Record<TierType, number> {
  const clamped = Math.max(0, Math.min(100, dial));
  return {
    comfort: Math.round(10 + clamped * 0.22),
    adjacent: Math.round(34 + clamped * 0.34),
    wildcard: Math.round(62 + clamped * 0.36),
  };
}

function buildWhyItFits(
  tier: TierType,
  candidate: RestaurantCandidate,
  noveltyScore: number,
  dial: number,
  groupComp: GroupCompatibility,
): string {
  const dialInfo = getNoveltyDialLabel(dial);
  if (tier === 'comfort') {
    return `${candidate.highlightNote} Ranked for Comfort Zone (${noveltyScore}/100 novelty) in ${dialInfo.label} mode — ${groupComp.dietarySummary.toLowerCase()}.`;
  }
  if (tier === 'adjacent') {
    return `${candidate.highlightNote} Targets ${noveltyScore}/100 novelty as a low-risk step up for your ${dial}/100 dial.`;
  }
  return `${candidate.highlightNote} Selected at ${noveltyScore}/100 novelty to match your ${dial}/100 adventure setting${candidate.mode === 'dineout' ? ' with dine-in savings' : ''}.`;
}

function buildValueHeadline(
  candidate: RestaurantCandidate,
  bill: BillBreakdown,
): string {
  if (candidate.mode === 'dineout') {
    if (bill.savingsVsBaseline > 0) {
      return `Est. ${formatInr(bill.savingsVsBaseline)} lower than ${formatInr(bill.baseline.totalPayable)} equivalent delivery`;
    }
    return `Estimated ${formatInr(bill.perPerson)}/person · ${formatInr(bill.budgetRemaining)} under cap`;
  }

  if (bill.savingsVsBaseline > 0) {
    return `${formatInr(bill.savingsVsBaseline)} less than ${formatInr(bill.baseline.totalPayable)} unbundled delivery baseline`;
  }
  return `All-in ${formatInr(bill.perPerson)}/person · ${formatInr(bill.budgetRemaining)} under budget cap`;
}

export function generateSideQuestPlans(
  req: SideQuestRequest,
  profile: UserTasteProfile,
  swapOffsets: Record<TierType, number>,
): SideQuestPlanResult {
  const members = getActiveMembers(req);
  const hardRules = getActiveHardRules(members);
  const dialMeta = getNoveltyDialLabel(req.noveltyDial);
  const targetNovelty = getTargetNoveltyByTier(req.noveltyDial);

  const afterMode = RESTAURANT_CATALOG.filter(
    (c) => req.openToDineout || c.mode !== 'dineout',
  );
  const afterDiet = afterMode.filter((c) => satisfiesHardRestrictions(c, members));

  const tiers: TierType[] = ['comfort', 'adjacent', 'wildcard'];
  const plans: MealPlan[] = [];
  const emptyReasons: TierEmptyReason[] = [];
  const tierPoolSizes: Record<TierType, number> = {
    comfort: 0,
    adjacent: 0,
    wildcard: 0,
  };

  let totalBudgetPassing = 0;

  for (const tier of tiers) {
    const tierEligible = afterDiet.filter((cand) => {
      // Discovery tiers enforce a >= 4.2 illustrative quality gate
      if (tier !== 'comfort' && cand.illustrativeRating < 4.2) return false;
      return classifyTier(cand, members, profile) === tier;
    });

    let lowestBudgetForTier = Infinity;
    const fittedEntries = tierEligible
      .map((cand) => {
        const { fit, minPossiblePayable } = fitCandidateToBudget(cand, req);
        if (minPossiblePayable < lowestBudgetForTier) {
          lowestBudgetForTier = minPossiblePayable;
        }
        if (!fit) return null;

        const noveltyScore = computeNoveltyScore(cand, members, profile);
        const groupCompatibility = computeGroupCompatibility(
          cand,
          members,
          profile,
          req,
          noveltyScore,
          fit.bill,
        );

        // Composite ranking score strongly responsive to Novelty Dial (0..100)
        const noveltyAlignment = Math.max(
          0,
          100 - Math.abs(noveltyScore - targetNovelty[tier]) * 2.2,
        );
        const valueEfficiency =
          fit.bill.savingsVsBaseline > 0
            ? Math.min(18, fit.bill.savingsVsBaseline / 20)
            : 0;
        const dineoutBoost =
          tier === 'wildcard' &&
          cand.mode === 'dineout' &&
          req.openToDineout &&
          req.groupSize >= 2 &&
          req.noveltyDial >= 45
            ? 14
            : tier === 'adjacent' &&
                cand.mode === 'dineout' &&
                req.openToDineout &&
                req.noveltyDial >= 72
              ? 10
              : 0;

        // Apply learned post-order feedback signals
        const deprioritizedPenalty = profile.deprioritizedRestaurantIds.includes(cand.id)
          ? -28
          : 0;
        const friendBoost =
          req.groupSize >= 2 && profile.friendRecommendedRestaurantIds.includes(cand.id)
            ? 8
            : 0;

        const rankScore =
          noveltyAlignment * 0.45 +
          groupCompatibility.score * 0.35 +
          cand.illustrativeRating * 4 +
          valueEfficiency +
          dineoutBoost +
          friendBoost +
          deprioritizedPenalty;

        return {
          cand,
          fit,
          noveltyScore,
          groupCompatibility,
          rankScore,
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));

    fittedEntries.sort((a, b) => b.rankScore - a.rankScore);
    tierPoolSizes[tier] = fittedEntries.length;
    totalBudgetPassing += fittedEntries.length;

    if (fittedEntries.length === 0) {
      if (tierEligible.length === 0) {
        emptyReasons.push({
          tier,
          reason:
            hardRules.labels.length > 0
              ? `No illustrative venue in this tier satisfies all hard dietary rules (${hardRules.labels.join(', ')})${!req.openToDineout ? ' with Dineout off' : ''}.`
              : `No illustrative venue available in this tier with current filters.`,
        });
      } else {
        emptyReasons.push({
          tier,
          reason: `All eligible venues in this tier exceed your ${formatInr(req.budget)} all-in cap.`,
          minBudgetHint:
            Number.isFinite(lowestBudgetForTier) ? lowestBudgetForTier : undefined,
        });
      }
      continue;
    }

    const activeIdx = (swapOffsets[tier] || 0) % fittedEntries.length;
    const chosen = fittedEntries[activeIdx];

    plans.push({
      tier,
      candidate: chosen.cand,
      items: chosen.fit.items,
      pricingTierUsed: chosen.fit.pricingTierUsed,
      includesSharedSide: chosen.fit.includesSharedSide,
      bill: chosen.fit.bill,
      noveltyScore: chosen.noveltyScore,
      tasteCompatibilityScore: chosen.groupCompatibility.score,
      groupCompatibility: chosen.groupCompatibility,
      whyItFits: buildWhyItFits(
        tier,
        chosen.cand,
        chosen.noveltyScore,
        req.noveltyDial,
        chosen.groupCompatibility,
      ),
      valueHeadline: buildValueHeadline(chosen.cand, chosen.fit.bill),
      alternativeCount: fittedEntries.length,
      currentAlternativeIndex: activeIdx,
      recommendedForDial: tier === dialMeta.recommendedTier,
    });
  }

  const diagnostics: EngineDiagnostics = {
    totalCatalogCount: RESTAURANT_CATALOG.length,
    afterModeFilterCount: afterMode.length,
    afterHardDietFilterCount: afterDiet.length,
    afterBudgetFilterCount: totalBudgetPassing,
    activeHardRules: hardRules.labels,
    targetNoveltyByTier: targetNovelty,
    recommendedTierForDial: dialMeta.recommendedTier,
    tierPoolSizes,
  };

  return { plans, emptyReasons, diagnostics };
}

/**
 * Computes Successful Discovery Rate (SDR) strictly from rated discovery orders
 * (Adjacent Discovery & Wildcard Quest), never from clicks or unrated orders.
 */
export function computeSuccessfulDiscoveryRate(profile: UserTasteProfile): number | null {
  const { ratedDiscoveryOrders, successfulDiscoveries } = profile.funnel;
  if (ratedDiscoveryOrders <= 0) return null;
  return Math.round((successfulDiscoveries / ratedDiscoveryOrders) * 100);
}

/**
 * Evaluates the 4-question post-order feedback and updates the persistent taste profile.
 * A discovery is counted as a "Successful Discovery" only when:
 *   - Order tier is Adjacent Discovery or Wildcard Quest
 *   - User enjoyed discovering the cuisine ("yes")
 *   - Price was worth it ("yes")
 *   - User would either order again ("yes") OR recommend to friends ("yes")
 */
export function evaluateFeedbackAndUpdateProfile(
  profile: UserTasteProfile,
  order: SimulatedOrderRecord,
  answers: PostOrderFeedbackAnswers,
  currentNoveltyDial: number,
): {
  nextProfile: UserTasteProfile;
  nextNoveltyDial: number;
  entry: PostOrderFeedbackEntry;
  summaryMessage: string;
} {
  const isDiscoveryTier = order.tier === 'adjacent' || order.tier === 'wildcard';
  const isSuccessfulDiscovery =
    isDiscoveryTier &&
    answers.enjoyedCuisine === 'yes' &&
    answers.priceWorthIt === 'yes' &&
    (answers.orderAgain === 'yes' || answers.recommendFriends === 'yes');

  const allFourYes =
    answers.orderAgain === 'yes' &&
    answers.enjoyedCuisine === 'yes' &&
    answers.priceWorthIt === 'yes' &&
    answers.recommendFriends === 'yes';

  let noveltyDelta = 0;
  if (isDiscoveryTier) {
    if (allFourYes) noveltyDelta = 10;
    else if (isSuccessfulDiscovery) noveltyDelta = 7;
    else if (answers.enjoyedCuisine === 'no' || answers.priceWorthIt === 'no') noveltyDelta = -10;
    else noveltyDelta = 0;
  } else {
    if (answers.orderAgain === 'yes' && answers.priceWorthIt === 'yes') noveltyDelta = 2;
    else if (answers.priceWorthIt === 'no') noveltyDelta = -4;
  }

  const nextNoveltyDial = Math.max(0, Math.min(100, currentNoveltyDial + noveltyDelta));

  // Update cuisine affinities
  const nextAffinities = { ...profile.cuisineAffinities };
  const prevAff = nextAffinities[order.cuisineCluster] ?? 0.2;
  const cuisineDelta =
    answers.enjoyedCuisine === 'yes'
      ? 0.25
      : answers.enjoyedCuisine === 'maybe'
        ? 0.05
        : -0.2;
  nextAffinities[order.cuisineCluster] = Number(
    Math.max(0.05, Math.min(0.98, prevAff + cuisineDelta)).toFixed(2),
  );

  // Gently boost adjacent cuisines when a discovery cuisine was genuinely enjoyed
  if (answers.enjoyedCuisine === 'yes') {
    const neighbors = CUISINE_ADJACENCY[order.cuisineCluster] || [];
    for (const neighbor of neighbors) {
      const prevN = nextAffinities[neighbor] ?? 0.2;
      nextAffinities[neighbor] = Number(Math.min(0.95, prevN + 0.08).toFixed(2));
    }
  }

  // Graduate loved restaurants into Comfort Zone history; flag poor-value ones
  let historicalRestaurantIds = [...profile.historicalRestaurantIds];
  let deprioritizedRestaurantIds = [...profile.deprioritizedRestaurantIds];
  let friendRecommendedRestaurantIds = [...profile.friendRecommendedRestaurantIds];

  if (answers.orderAgain === 'yes') {
    if (!historicalRestaurantIds.includes(order.restaurantId)) {
      historicalRestaurantIds.push(order.restaurantId);
    }
    deprioritizedRestaurantIds = deprioritizedRestaurantIds.filter(
      (id) => id !== order.restaurantId,
    );
  } else if (answers.priceWorthIt === 'no' || answers.orderAgain === 'no') {
    if (!deprioritizedRestaurantIds.includes(order.restaurantId)) {
      deprioritizedRestaurantIds.push(order.restaurantId);
    }
  }

  if (answers.recommendFriends === 'yes') {
    if (!friendRecommendedRestaurantIds.includes(order.restaurantId)) {
      friendRecommendedRestaurantIds.push(order.restaurantId);
    }
  }

  const entry: PostOrderFeedbackEntry = {
    id: `fb-${Date.now()}`,
    orderId: order.id,
    restaurantId: order.restaurantId,
    restaurantName: order.restaurantName,
    cuisine: order.cuisine,
    tier: order.tier,
    mode: order.mode,
    perPerson: order.perPerson,
    ...answers,
    isDiscoveryTier,
    isSuccessfulDiscovery,
    noveltyDelta,
    createdAt: new Date().toISOString(),
  };

  const nextProfile: UserTasteProfile = {
    ...profile,
    cuisineAffinities: nextAffinities,
    historicalRestaurantIds,
    deprioritizedRestaurantIds,
    friendRecommendedRestaurantIds,
    funnel: {
      ...profile.funnel,
      ratedOrders: profile.funnel.ratedOrders + 1,
      ratedDiscoveryOrders:
        profile.funnel.ratedDiscoveryOrders + (isDiscoveryTier ? 1 : 0),
      successfulDiscoveries:
        profile.funnel.successfulDiscoveries + (isSuccessfulDiscovery ? 1 : 0),
    },
    orderHistory: profile.orderHistory.map((o) =>
      o.id === order.id ? { ...o, feedbackSubmitted: true } : o,
    ),
    feedbackHistory: [entry, ...profile.feedbackHistory],
  };

  const sdr = computeSuccessfulDiscoveryRate(nextProfile);
  const summaryMessage = isSuccessfulDiscovery
    ? `Successful discovery recorded! ${order.cuisine} affinity boosted, Novelty Dial adjusted to ${nextNoveltyDial}/100${sdr !== null ? `, SDR now ${sdr}%` : ''}.`
    : isDiscoveryTier
      ? `Feedback saved. Novelty Dial calibrated to ${nextNoveltyDial}/100 and ${order.restaurantName} ranking adjusted${sdr !== null ? ` (SDR: ${sdr}%)` : ''}.`
      : `Comfort Zone feedback saved. Profile preferences & Novelty Dial (${nextNoveltyDial}/100) updated.`;

  return {
    nextProfile,
    nextNoveltyDial,
    entry,
    summaryMessage,
  };
}
