import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_MEMBERS_POOL,
  DEFAULT_REQUEST,
  INITIAL_USER_PROFILE,
  RESTAURANT_CATALOG,
  SCENARIO_PRESETS,
} from '../src/data/catalog.ts';
import {
  computeSuccessfulDiscoveryRate,
  evaluateFeedbackAndUpdateProfile,
  generateSideQuestPlans,
  satisfiesHardRestrictions,
} from '../src/engine/sidequestEngine.ts';
import type {
  GroupMember,
  SideQuestRequest,
  SimulatedOrderRecord,
  TierType,
} from '../src/types.ts';

function assertBillInvariants(req: SideQuestRequest, plan: ReturnType<typeof generateSideQuestPlans>['plans'][number]) {
  const { bill, items, candidate } = plan;

  // 1. Item subtotal matches exact sum of line items
  const computedSubtotal = items.reduce((s, item) => s + item.qty * item.unitPrice, 0);
  assert.equal(bill.itemSubtotal, computedSubtotal, `Subtotal mismatch for ${candidate.name}`);

  // 2. Final payable reconciles exact 7 financial components
  const recomputedPayable =
    bill.itemSubtotal -
    bill.discountAmount +
    bill.packagingCharges +
    bill.deliveryCharges +
    bill.platformFee +
    bill.taxes;
  assert.equal(
    bill.finalPayable,
    recomputedPayable,
    `Final payable arithmetic mismatch for ${candidate.name}`,
  );

  // 3. Strict budget lock (zero overflow!)
  assert.ok(
    bill.finalPayable <= req.budget,
    `${candidate.name} (${bill.finalPayable}) exceeded budget cap (${req.budget})`,
  );
  assert.equal(
    bill.budgetRemaining,
    req.budget - bill.finalPayable,
    `Budget remaining mismatch for ${candidate.name}`,
  );
  assert.ok(bill.budgetRemaining >= 0);

  // 4. Per-person consistency
  assert.equal(
    bill.perPerson,
    Number((bill.finalPayable / req.groupSize).toFixed(2)),
    `Per-person mismatch for ${candidate.name}`,
  );

  // 5. Savings strictly derived from explicit comparison baseline
  const expectedSavings = Math.max(0, bill.baseline.totalPayable - bill.finalPayable);
  assert.equal(bill.savingsVsBaseline, expectedSavings);
  const recomputedBaselineTotal =
    bill.baseline.itemSubtotal +
    bill.baseline.packagingCharges +
    bill.baseline.deliveryCharges +
    bill.baseline.platformFee +
    bill.baseline.taxes;
  assert.equal(bill.baseline.totalPayable, recomputedBaselineTotal);

  // 6. Dineout vs Delivery integrity flags
  assert.equal(bill.offerVerified, false);
  if (candidate.mode === 'dineout') {
    assert.equal(bill.isEstimated, true);
    assert.equal(bill.packagingCharges, 0);
    assert.equal(bill.deliveryCharges, 0);
    assert.equal(bill.platformFee, 0);
  } else {
    assert.equal(bill.isEstimated, false);
    assert.equal(bill.platformFee, 10);
  }

  // 7. Total main dish quantities equal groupSize
  const mainDishCount = items
    .filter((i) => i.name !== candidate.sharedSide.name)
    .reduce((sum, i) => sum + i.qty, 0);
  assert.equal(
    mainDishCount,
    req.groupSize,
    `Main dish count (${mainDishCount}) must match groupSize (${req.groupSize})`,
  );
}

test('Default scenario is 4 friends, ₹250/person, ₹1,000 total with all 3 tiers valid', () => {
  assert.equal(DEFAULT_REQUEST.groupSize, 4);
  assert.equal(DEFAULT_REQUEST.budget, 1000);
  assert.equal(DEFAULT_REQUEST.budget / DEFAULT_REQUEST.groupSize, 250);

  const res = generateSideQuestPlans(DEFAULT_REQUEST, INITIAL_USER_PROFILE, {
    comfort: 0,
    adjacent: 0,
    wildcard: 0,
  });

  assert.equal(res.plans.length, 3, 'All 3 tiers must be generated for default scenario');
  assert.deepEqual(
    res.plans.map((p) => p.tier),
    ['comfort', 'adjacent', 'wildcard'],
  );
  for (const plan of res.plans) {
    assertBillInvariants(DEFAULT_REQUEST, plan);
  }

  // Also works with offer simulation OFF
  const noOfferReq = { ...DEFAULT_REQUEST, simulateOffer: false };
  const resNoOffer = generateSideQuestPlans(noOfferReq, INITIAL_USER_PROFILE, {
    comfort: 0,
    adjacent: 0,
    wildcard: 0,
  });
  assert.equal(resNoOffer.plans.length, 3, 'All 3 tiers should still fit ₹1,000 without simulated offers');
  for (const plan of resNoOffer.plans) {
    assert.equal(plan.bill.discountAmount, 0);
    assertBillInvariants(noOfferReq, plan);
  }
});

test('All scenario presets and swaps strictly preserve budget cap and arithmetic invariants', () => {
  for (const preset of SCENARIO_PRESETS) {
    for (let offset = 0; offset < 6; offset += 1) {
      const res = generateSideQuestPlans(preset.request, INITIAL_USER_PROFILE, {
        comfort: offset,
        adjacent: offset,
        wildcard: offset,
      });
      assert.equal(
        res.plans.length,
        3,
        `Preset ${preset.id} at swap offset ${offset} should return 3 tiers`,
      );
      for (const plan of res.plans) {
        assertBillInvariants(preset.request, plan);
        assert.ok(
          satisfiesHardRestrictions(
            plan.candidate,
            preset.request.members.slice(0, preset.request.groupSize),
          ),
        );
      }
    }
  }

  // Verify swapping actually changes venue when alternatives > 1
  const res0 = generateSideQuestPlans(DEFAULT_REQUEST, INITIAL_USER_PROFILE, {
    comfort: 0,
    adjacent: 0,
    wildcard: 0,
  });
  const res1 = generateSideQuestPlans(DEFAULT_REQUEST, INITIAL_USER_PROFILE, {
    comfort: 1,
    adjacent: 1,
    wildcard: 1,
  });
  for (const tier of ['comfort', 'adjacent', 'wildcard'] as TierType[]) {
    const p0 = res0.plans.find((p) => p.tier === tier)!;
    const p1 = res1.plans.find((p) => p.tier === tier)!;
    if (p0.alternativeCount > 1) {
      assert.notEqual(
        p0.candidate.id,
        p1.candidate.id,
        `Swap on tier ${tier} must rotate to a different budget-valid restaurant`,
      );
    }
  }
});

test('Novelty Dial (0..100) actively adapts recommendations, novelty levels, and dial sweet spot', () => {
  const safeRes = generateSideQuestPlans(
    { ...DEFAULT_REQUEST, noveltyDial: 10 },
    INITIAL_USER_PROFILE,
    { comfort: 0, adjacent: 0, wildcard: 0 },
  );
  const balancedRes = generateSideQuestPlans(
    { ...DEFAULT_REQUEST, noveltyDial: 55 },
    INITIAL_USER_PROFILE,
    { comfort: 0, adjacent: 0, wildcard: 0 },
  );
  const boldRes = generateSideQuestPlans(
    { ...DEFAULT_REQUEST, noveltyDial: 95 },
    INITIAL_USER_PROFILE,
    { comfort: 0, adjacent: 0, wildcard: 0 },
  );

  // Recommended focus shifts with the dial
  assert.equal(safeRes.diagnostics.recommendedTierForDial, 'comfort');
  assert.equal(balancedRes.diagnostics.recommendedTierForDial, 'adjacent');
  assert.equal(boldRes.diagnostics.recommendedTierForDial, 'wildcard');

  // Average novelty across the 3 tiers strictly increases from Safe (10) to Bold (95)
  const avgNov = (plans: typeof safeRes.plans) =>
    plans.reduce((s, p) => s + p.noveltyScore, 0) / plans.length;
  assert.ok(
    avgNov(boldRes.plans) > avgNov(safeRes.plans),
    `Expected bold avg novelty (${avgNov(boldRes.plans)}) > safe avg novelty (${avgNov(safeRes.plans)})`,
  );

  // At least 2 of 3 recommended restaurants change between dial 10 and dial 95
  const changedCount = safeRes.plans.filter((sp) => {
    const bp = boldRes.plans.find((p) => p.tier === sp.tier);
    return bp && bp.candidate.id !== sp.candidate.id;
  }).length;
  assert.ok(
    changedCount >= 2,
    `Expected Novelty Dial 10 -> 95 to re-rank at least 2 tiers, changed ${changedCount}`,
  );
});

test('Hard dietary restrictions are NEVER violated across mixed groups and swaps', () => {
  const strictGroup: GroupMember[] = [
    {
      id: 'g1',
      name: 'Aarav',
      diet: 'nonveg',
      hardRestrictions: [],
      favoriteCuisines: ['Hyderabadi Biryani'],
      noveltyPreference: 60,
    },
    {
      id: 'g2',
      name: 'Diya',
      diet: 'jain',
      hardRestrictions: ['pure-veg-kitchen'],
      favoriteCuisines: ['Rajasthani Thali'],
      noveltyPreference: 40,
    },
    {
      id: 'g3',
      name: 'Meera',
      diet: 'vegan',
      hardRestrictions: ['gluten-free', 'nut-free'],
      favoriteCuisines: ['South Indian'],
      noveltyPreference: 70,
    },
  ];

  const req: SideQuestRequest = {
    groupSize: 3,
    budget: 750,
    openToDineout: true,
    simulateOffer: true,
    noveltyDial: 55,
    members: strictGroup,
  };

  for (let offset = 0; offset < 5; offset += 1) {
    const res = generateSideQuestPlans(req, INITIAL_USER_PROFILE, {
      comfort: offset,
      adjacent: offset,
      wildcard: offset,
    });
    assert.ok(res.plans.length === 3, 'Catalog should support all 3 tiers for strict group');
    for (const plan of res.plans) {
      assert.equal(plan.candidate.isPureVeg, true, 'Must honor Pure-Veg Kitchen rule');
      assert.equal(plan.candidate.supportsJain, true, 'Must support Jain');
      assert.equal(plan.candidate.supportsVegan, true, 'Must support Vegan');
      assert.equal(plan.candidate.glutenFree, true, 'Must be Gluten-Free');
      assert.equal(plan.candidate.nutFree, true, 'Must be Nut-Free');
      assert.ok(
        plan.items.every((i) => i.dietTag !== 'nonveg'),
        'No non-veg item allowed when Pure-Veg Kitchen is active',
      );
      assert.ok(
        plan.items.some((i) => i.dietTag === 'jain'),
        'Jain member must receive a Jain dish',
      );
      assert.ok(
        plan.items.some((i) => i.dietTag === 'vegan'),
        'Vegan member must receive a Vegan dish',
      );
      assertBillInvariants(req, plan);
    }
  }
});

test('Group sizes 1 through 6 stay synchronized and strictly under budget', () => {
  for (let size = 1; size <= 6; size += 1) {
    const req: SideQuestRequest = {
      groupSize: size,
      budget: size * 250,
      openToDineout: size >= 2,
      simulateOffer: true,
      noveltyDial: 55,
      members: DEFAULT_MEMBERS_POOL.slice(0, size),
    };
    const res = generateSideQuestPlans(req, INITIAL_USER_PROFILE, {
      comfort: 0,
      adjacent: 0,
      wildcard: 0,
    });
    assert.ok(res.plans.length >= 2, `Group size ${size} should yield valid plans`);
    for (const plan of res.plans) {
      assertBillInvariants(req, plan);
    }
  }
});

test('Post-order feedback loop separates clicks, orders, and SDR and updates persistent profile', () => {
  // Initial profile has zero fabricated funnel counts
  assert.equal(INITIAL_USER_PROFILE.funnel.recommendationClicks, 0);
  assert.equal(INITIAL_USER_PROFILE.funnel.completedOrders, 0);
  assert.equal(computeSuccessfulDiscoveryRate(INITIAL_USER_PROFILE), null);

  // Simulate 1 click + 1 completed wildcard order (Seoul Street Café)
  const wildcardOrder: SimulatedOrderRecord = {
    id: 'ord-1',
    restaurantId: 'rest-seoul-street',
    restaurantName: 'Seoul Street Café',
    cuisine: 'Korean',
    cuisineCluster: 'Korean',
    tier: 'wildcard',
    mode: 'dineout',
    groupSize: 4,
    finalPayable: 857,
    perPerson: 214.25,
    slot: '8:45 PM',
    createdAt: new Date().toISOString(),
    feedbackSubmitted: false,
  };

  const afterOrder = {
    ...INITIAL_USER_PROFILE,
    funnel: {
      ...INITIAL_USER_PROFILE.funnel,
      recommendationClicks: 2,
      completedOrders: 1,
      completedDiscoveryOrders: 1,
    },
    orderHistory: [wildcardOrder],
  };

  // Before feedback, SDR is still null (clicks & unrated orders do not count as hits!)
  assert.equal(computeSuccessfulDiscoveryRate(afterOrder), null);

  // Positive 4-question feedback -> Successful Discovery!
  const step1 = evaluateFeedbackAndUpdateProfile(
    afterOrder,
    wildcardOrder,
    {
      orderAgain: 'yes',
      enjoyedCuisine: 'yes',
      priceWorthIt: 'yes',
      recommendFriends: 'yes',
    },
    55,
  );

  assert.equal(step1.entry.isSuccessfulDiscovery, true);
  assert.equal(step1.nextProfile.funnel.ratedDiscoveryOrders, 1);
  assert.equal(step1.nextProfile.funnel.successfulDiscoveries, 1);
  assert.equal(computeSuccessfulDiscoveryRate(step1.nextProfile), 100);
  assert.ok(step1.nextNoveltyDial > 55, 'Novelty dial should increase on hit');
  assert.ok(
    step1.nextProfile.cuisineAffinities['Korean'] >
      INITIAL_USER_PROFILE.cuisineAffinities['Korean'],
  );
  assert.ok(
    step1.nextProfile.historicalRestaurantIds.includes('rest-seoul-street'),
    'Loved discovery should graduate to Comfort Zone history',
  );

  // Second discovery order with negative price/taste feedback -> NOT a hit -> SDR becomes 50%
  const adjOrder: SimulatedOrderRecord = {
    id: 'ord-2',
    restaurantId: 'rest-namma-donne',
    restaurantName: 'Namma Donne House',
    cuisine: 'Donne Biryani',
    cuisineCluster: 'Donne Biryani',
    tier: 'adjacent',
    mode: 'delivery',
    groupSize: 4,
    finalPayable: 880,
    perPerson: 220,
    createdAt: new Date().toISOString(),
    feedbackSubmitted: false,
  };

  const withSecondOrder = {
    ...step1.nextProfile,
    funnel: {
      ...step1.nextProfile.funnel,
      completedOrders: 2,
      completedDiscoveryOrders: 2,
    },
    orderHistory: [adjOrder, ...step1.nextProfile.orderHistory],
  };

  const step2 = evaluateFeedbackAndUpdateProfile(
    withSecondOrder,
    adjOrder,
    {
      orderAgain: 'no',
      enjoyedCuisine: 'no',
      priceWorthIt: 'no',
      recommendFriends: 'no',
    },
    step1.nextNoveltyDial,
  );

  assert.equal(step2.entry.isSuccessfulDiscovery, false);
  assert.equal(step2.nextProfile.funnel.ratedDiscoveryOrders, 2);
  assert.equal(step2.nextProfile.funnel.successfulDiscoveries, 1);
  assert.equal(computeSuccessfulDiscoveryRate(step2.nextProfile), 50);
  assert.ok(step2.nextNoveltyDial < step1.nextNoveltyDial);
  assert.ok(
    step2.nextProfile.deprioritizedRestaurantIds.includes('rest-namma-donne'),
  );

  // Comfort Zone feedback must NOT affect discovery SDR denominator
  const comfortOrder: SimulatedOrderRecord = {
    id: 'ord-3',
    restaurantId: 'rest-deccan-handi',
    restaurantName: 'Deccan Handi Biryani',
    cuisine: 'Hyderabadi Biryani',
    cuisineCluster: 'Hyderabadi Biryani',
    tier: 'comfort',
    mode: 'delivery',
    groupSize: 4,
    finalPayable: 850,
    perPerson: 212.5,
    createdAt: new Date().toISOString(),
    feedbackSubmitted: false,
  };

  const step3 = evaluateFeedbackAndUpdateProfile(
    step2.nextProfile,
    comfortOrder,
    {
      orderAgain: 'yes',
      enjoyedCuisine: 'yes',
      priceWorthIt: 'yes',
      recommendFriends: 'yes',
    },
    step2.nextNoveltyDial,
  );

  assert.equal(step3.nextProfile.funnel.ratedOrders, 3);
  assert.equal(step3.nextProfile.funnel.ratedDiscoveryOrders, 2);
  assert.equal(computeSuccessfulDiscoveryRate(step3.nextProfile), 50);
});

test('Catalog internal sanity: every restaurant dish pricing & dietary capability is consistent', () => {
  assert.ok(RESTAURANT_CATALOG.length >= 15);
  for (const r of RESTAURANT_CATALOG) {
    if (r.isPureVeg) {
      assert.equal(r.hasNonVeg, false, `${r.name} isPureVeg cannot have hasNonVeg=true`);
      assert.equal(r.dishes.nonVeg, undefined, `${r.name} isPureVeg cannot define nonVeg dish`);
    }
    if (r.supportsJain) {
      assert.ok(r.dishes.jain, `${r.name} supportsJain must define dishes.jain`);
    }
    if (r.supportsVegan) {
      assert.ok(r.dishes.vegan, `${r.name} supportsVegan must define dishes.vegan`);
    }
    for (const [k, dish] of Object.entries(r.dishes)) {
      if (!dish) continue;
      assert.ok(
        dish.valueComboPrice <= dish.standardPrice &&
          dish.standardPrice <= dish.unbundledPrice,
        `${r.name} (${k}) dish price order invalid`,
      );
    }
  }
});

test('Exhaustive matrix: budget caps, toggles, and arithmetic hold across group sizes 1..6 and budgets ₹150..₹500/head', () => {
  let checkedPlans = 0;
  for (let groupSize = 1; groupSize <= 6; groupSize += 1) {
    for (const perHead of [150, 200, 250, 300, 400, 500]) {
      for (const openToDineout of [true, false]) {
        for (const simulateOffer of [true, false]) {
          for (const noveltyDial of [10, 55, 90]) {
            const req: SideQuestRequest = {
              groupSize,
              budget: groupSize * perHead,
              openToDineout,
              simulateOffer,
              noveltyDial,
              members: DEFAULT_MEMBERS_POOL.slice(0, groupSize),
            };
            const res = generateSideQuestPlans(req, INITIAL_USER_PROFILE, {
              comfort: 0,
              adjacent: 0,
              wildcard: 0,
            });
            for (const plan of res.plans) {
              assertBillInvariants(req, plan);
              if (!openToDineout) {
                assert.equal(plan.candidate.mode, 'delivery');
              }
              if (!simulateOffer) {
                assert.equal(plan.bill.discountAmount, 0);
              }
              if (plan.bill.savingsVsBaseline === 0) {
                assert.ok(
                  !plan.valueHeadline.toLowerCase().includes('save') &&
                    !plan.valueHeadline.toLowerCase().includes('less than') &&
                    !plan.valueHeadline.toLowerCase().includes('lower than'),
                  `Should not claim savings when savingsVsBaseline === 0: ${plan.valueHeadline}`,
                );
              }
              checkedPlans += 1;
            }
          }
        }
      }
    }
  }
  assert.ok(checkedPlans > 500, `Expected >500 plans validated, got ${checkedPlans}`);
});
