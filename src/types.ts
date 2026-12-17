export type TierType = 'comfort' | 'adjacent' | 'wildcard';
export type DietMode = 'veg' | 'nonveg' | 'mixed';
export type FulfillmentMode = 'delivery' | 'dineout';

export interface UserTasteProfile {
  name: string;
  campus: string;
  studentRewardsActive: boolean;
  noveltyAppetite: number; // 0.0 (strictly comfort) to 1.0 (adventurous)
  topCuisines: Record<string, number>; // 0..1 affinity
  orderedRestaurantIds: string[];
  completedSideQuests: number;
  successfulDiscoveries: number;
}

export interface PlanItem {
  name: string;
  qty: number;
  isVeg: boolean;
  unitPrice: number;
}

export interface RestaurantCandidate {
  id: string;
  name: string;
  cuisine: string;
  cuisineCluster: string;
  mode: FulfillmentMode;
  rating: number;
  repeatOrderRate: number; // % of first-timers who reorder
  swiggySeal: boolean;
  isLongTail: boolean;
  firstTimerCombo: boolean;
  distanceKm: number;
  etaOrWalkMins: number;
  dietSupported: DietMode[];
  // Pricing metadata
  basePerPersonMenuPrice: number;
  soloEquivalentPerPerson: number; // what ordering individual items would cost
  packagingPerPerson: number; // 0 for dineout
  deliveryFee: number; // 0 for dineout or Swiggy One Lite
  bestCouponFlat: number; // delivery coupon
  dineoutStudentDiscountPct: number; // e.g. 20% Student Rewards
  // Sample items builder
  vegDishName: string;
  nonVegDishName: string;
  sharedSideName: string;
  sharedSidePrice: number;
  dineoutSlots?: string[];
  whyItFitsTemplate: string;
}

export interface BillBreakdown {
  menuSubtotal: number;
  couponOrDineoutSavings: number;
  packagingFee: number;
  deliveryFee: number;
  platformFee: number;
  gst: number;
  allInTotal: number;
  perPerson: number;
  savingsVsSoloDelivery: number;
  deliveryFeesAvoided?: number;
}

export interface MealPlan {
  tier: TierType;
  candidate: RestaurantCandidate;
  items: PlanItem[];
  bill: BillBreakdown;
  matchScore: number;
  budgetUtilizationPct: number;
  whyItFits: string;
  valueHeadline: string;
  mcpToolsUsed: string[];
}

export interface SideQuestRequest {
  groupSize: number;
  budget: number;
  diet: DietMode;
  openToDineout: boolean;
  studentRewards: boolean;
}

export interface McpTraceEntry {
  id: string;
  server: 'mcp.swiggy.com/food' | 'mcp.swiggy.com/dineout';
  tool: string;
  args: string;
  latencyMs: number;
  status: 'simulated' | 'live';
}
