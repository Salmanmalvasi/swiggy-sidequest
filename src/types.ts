export type TierType = 'comfort' | 'adjacent' | 'wildcard';
export type DietPreference = 'veg' | 'nonveg' | 'jain' | 'vegan';
export type HardRestriction = 'pure-veg-kitchen' | 'gluten-free' | 'nut-free';
export type FulfillmentMode = 'delivery' | 'dineout';
export type PricingTier = 'standard' | 'combo';
export type FeedbackAnswer = 'yes' | 'maybe' | 'no';

export interface GroupMember {
  id: string;
  name: string;
  diet: DietPreference;
  hardRestrictions: HardRestriction[];
  favoriteCuisines: string[];
  noveltyPreference: number; // 0 (strictly familiar) to 100 (adventurous)
}

export interface DishOption {
  name: string;
  standardPrice: number;
  valueComboPrice: number;
  unbundledPrice: number;
}

export interface SharedSideOption {
  name: string;
  price: number;
  isVeg: boolean;
  isJainSafe: boolean;
  isVeganSafe: boolean;
  isGlutenFree: boolean;
  isNutFree: boolean;
}

export interface RestaurantCandidate {
  id: string;
  name: string;
  cuisine: string;
  cuisineCluster: string;
  mode: FulfillmentMode;
  illustrativeRating: number;
  isLocalDiscovery: boolean;
  distanceKm: number;
  etaOrWalkMins: number;
  baseNovelty: number; // 0..100 intrinsic culinary adventure baseline
  flavorTags: string[];

  // Dietary capability flags (used for strict hard-restriction enforcement)
  isPureVeg: boolean;
  hasVeg: boolean;
  hasNonVeg: boolean;
  supportsJain: boolean;
  supportsVegan: boolean;
  glutenFree: boolean;
  nutFree: boolean;

  // Illustrative pricing parameters (all prototype-simulated)
  packagingPerPerson: number; // 0 for dineout
  deliveryFee: number; // 0 for dineout
  illustrativePromoPct: number; // delivery simulated promo %
  illustrativePromoCap: number; // delivery simulated promo max ₹
  illustrativeDineoutOfferPct: number; // dineout simulated offer %

  // Explicit menu options (no synthetic price scaling)
  dishes: {
    veg: DishOption;
    nonVeg?: DishOption;
    jain?: DishOption;
    vegan?: DishOption;
  };
  sharedSide: SharedSideOption;
  dineoutSlots?: string[];
  highlightNote: string;
}

export interface PlanItem {
  name: string;
  qty: number;
  dietTag: 'veg' | 'nonveg' | 'jain' | 'vegan';
  unitPrice: number;
  unbundledUnitPrice: number;
}

export interface ComparisonBaseline {
  label: string;
  description: string;
  itemSubtotal: number;
  packagingCharges: number;
  deliveryCharges: number;
  platformFee: number;
  taxes: number;
  totalPayable: number;
}

export interface BillBreakdown {
  itemSubtotal: number;
  discountAmount: number;
  discountLabel: string;
  packagingCharges: number;
  platformFee: number;
  deliveryCharges: number;
  taxes: number;
  taxFormulaLabel: string;
  finalPayable: number;
  perPerson: number;
  budgetRemaining: number;
  isEstimated: boolean;
  offerVerified: false;
  baseline: ComparisonBaseline;
  savingsVsBaseline: number;
  deliveryFeesAvoided?: number;
}

export interface MemberCompatibilityStatus {
  memberId: string;
  memberName: string;
  diet: DietPreference;
  fit: 'great' | 'good' | 'balanced';
  note: string;
}

export interface GroupCompatibility {
  score: number; // 0..100
  dietarySummary: string;
  honoredHardRules: string[];
  explanation: string;
  memberStatuses: MemberCompatibilityStatus[];
}

export interface MealPlan {
  tier: TierType;
  candidate: RestaurantCandidate;
  items: PlanItem[];
  pricingTierUsed: PricingTier;
  includesSharedSide: boolean;
  bill: BillBreakdown;
  noveltyScore: number; // 0..100 contextual novelty for this group
  tasteCompatibilityScore: number; // 0..100
  groupCompatibility: GroupCompatibility;
  whyItFits: string;
  valueHeadline: string;
  alternativeCount: number;
  currentAlternativeIndex: number;
  recommendedForDial: boolean;
}

export interface TierEmptyReason {
  tier: TierType;
  reason: string;
  minBudgetHint?: number;
}

export interface EngineDiagnostics {
  totalCatalogCount: number;
  afterModeFilterCount: number;
  afterHardDietFilterCount: number;
  afterBudgetFilterCount: number;
  activeHardRules: string[];
  targetNoveltyByTier: Record<TierType, number>;
  recommendedTierForDial: TierType;
  tierPoolSizes: Record<TierType, number>;
}

export interface SideQuestPlanResult {
  plans: MealPlan[];
  emptyReasons: TierEmptyReason[];
  diagnostics: EngineDiagnostics;
}

export interface SideQuestRequest {
  groupSize: number;
  budget: number;
  openToDineout: boolean;
  simulateOffer: boolean;
  noveltyDial: number; // 0..100
  members: GroupMember[];
}

export interface SimulatedOrderRecord {
  id: string;
  restaurantId: string;
  restaurantName: string;
  cuisine: string;
  cuisineCluster: string;
  tier: TierType;
  mode: FulfillmentMode;
  groupSize: number;
  finalPayable: number;
  perPerson: number;
  slot?: string;
  createdAt: string;
  feedbackSubmitted: boolean;
}

export interface PostOrderFeedbackAnswers {
  orderAgain: FeedbackAnswer;
  enjoyedCuisine: FeedbackAnswer;
  priceWorthIt: FeedbackAnswer;
  recommendFriends: FeedbackAnswer;
}

export interface PostOrderFeedbackEntry extends PostOrderFeedbackAnswers {
  id: string;
  orderId: string;
  restaurantId: string;
  restaurantName: string;
  cuisine: string;
  tier: TierType;
  mode: FulfillmentMode;
  perPerson: number;
  isDiscoveryTier: boolean;
  isSuccessfulDiscovery: boolean;
  noveltyDelta: number;
  createdAt: string;
}

export interface DiscoveryFunnelStats {
  recommendationClicks: number;
  completedOrders: number;
  completedDiscoveryOrders: number;
  ratedOrders: number;
  ratedDiscoveryOrders: number;
  successfulDiscoveries: number;
}

export interface UserTasteProfile {
  name: string;
  cuisineAffinities: Record<string, number>; // 0..1 illustrative + updated by feedback
  historicalRestaurantIds: string[]; // simulated order history + loved discoveries
  deprioritizedRestaurantIds: string[]; // flagged as poor value
  friendRecommendedRestaurantIds: string[];
  funnel: DiscoveryFunnelStats;
  orderHistory: SimulatedOrderRecord[];
  feedbackHistory: PostOrderFeedbackEntry[];
}

export interface ConceptualPayloadPreview {
  id: string;
  domain: 'food-discovery' | 'dineout-availability' | 'pricing-engine';
  operation: string;
  requestSummary: string;
  status: 'simulated-local';
  note: string;
}
