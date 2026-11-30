/**
 * PantaPariksha AI - Shared Deterministic Calculations (Backend Mirror)
 * Keep in sync with frontend/src/utils/calculations.js
 */

/**
 * Format number to Indian Currency string
 */
function formatCurrency(amount) {
  if (amount === undefined || amount === null || isNaN(amount)) return '₹0';
  const num = Math.round(amount);
  const isNegative = num < 0;
  const absNum = Math.abs(num);
  const formatted = absNum.toLocaleString('en-IN');
  return `${isNegative ? '-₹' : '₹'}${formatted}`;
}

/**
 * Deterministic crop financial metrics
 */
function calculateCropMetrics({
  acres = 1,
  seed = 0,
  fertilizer = 0,
  labour = 0,
  pesticides = 0,
  machinery = 0,
  irrigation = 0,
  other = 0,
  expectedYield = 0,
  expectedPrice = 0,
}) {
  const safeAcres = Math.max(0.01, isNaN(Number(acres)) ? 1 : Number(acres));
  const safeSeed = Math.max(0, isNaN(Number(seed)) ? 0 : Number(seed));
  const safeFertilizer = Math.max(0, isNaN(Number(fertilizer)) ? 0 : Number(fertilizer));
  const safeLabour = Math.max(0, isNaN(Number(labour)) ? 0 : Number(labour));
  const safePesticides = Math.max(0, isNaN(Number(pesticides)) ? 0 : Number(pesticides));
  const safeMachinery = Math.max(0, isNaN(Number(machinery)) ? 0 : Number(machinery));
  const safeIrrigation = Math.max(0, isNaN(Number(irrigation)) ? 0 : Number(irrigation));
  const safeOther = Math.max(0, isNaN(Number(other)) ? 0 : Number(other));
  const safeYield = Math.max(0, isNaN(Number(expectedYield)) ? 0 : Number(expectedYield));
  const safePrice = Math.max(0, isNaN(Number(expectedPrice)) ? 0 : Number(expectedPrice));

  const costPerAcre =
    safeSeed + safeFertilizer + safeLabour + safePesticides +
    safeMachinery + safeIrrigation + safeOther;

  const totalInvestment = costPerAcre * safeAcres;
  const expectedProduction = safeYield * safeAcres;
  const estimatedRevenue = expectedProduction * safePrice;
  const netBalance = estimatedRevenue - totalInvestment;
  const breakEvenPrice = expectedProduction > 0 ? totalInvestment / expectedProduction : 0;
  const breakEvenYield = safePrice > 0 ? costPerAcre / safePrice : 0;
  const roiPercent = totalInvestment > 0 ? (netBalance / totalInvestment) * 100 : 0;

  return {
    costPerAcre: Math.round(costPerAcre),
    totalInvestment: Math.round(totalInvestment),
    expectedProduction: Number(expectedProduction.toFixed(1)),
    estimatedRevenue: Math.round(estimatedRevenue),
    netBalance: Math.round(netBalance),
    breakEvenPrice: Math.round(breakEvenPrice),
    breakEvenYield: Number(breakEvenYield.toFixed(1)),
    roiPercent: Number(roiPercent.toFixed(1)),
    isProfitable: netBalance >= 0,
  };
}

/**
 * Stress-test adverse scenario
 */
function calculateStressScenario(originalPlan = {}, options = {}) {
  const {
    priceDropPct = 0,
    yieldDropPct = 0,
    costIncreasePct = 0,
    waterRisk = 'Low',
  } = options;

  const waterYieldPenalty = waterRisk === 'High' ? 18 : waterRisk === 'Medium' ? 8 : 0;
  const cleanYieldDrop = Math.min(85, Math.max(0, Number(yieldDropPct) || 0));
  const cleanPriceDrop = Math.min(80, Math.max(0, Number(priceDropPct) || 0));
  const cleanCostHike = Math.min(100, Math.max(0, Number(costIncreasePct) || 0));

  const totalYieldDropPct = Math.min(95, cleanYieldDrop + waterYieldPenalty);
  const scenarioYieldPerAcre = Math.max(
    0,
    (originalPlan.expectedYield || 0) * (1 - totalYieldDropPct / 100)
  );
  const scenarioPrice = Math.max(
    0,
    (originalPlan.expectedPrice || 0) * (1 - cleanPriceDrop / 100)
  );
  const scenarioAcres = Math.max(0.01, Number(originalPlan.acres) || 1);
  const scenarioProduction = scenarioYieldPerAcre * scenarioAcres;
  const scenarioRevenue = scenarioProduction * scenarioPrice;
  const originalInvestment = Math.max(0, Number(originalPlan.totalInvestment) || 0);
  const scenarioExpenses = originalInvestment * (1 + cleanCostHike / 100);
  const scenarioBalance = scenarioRevenue - scenarioExpenses;
  const scenarioBreakEven = scenarioProduction > 0 ? scenarioExpenses / scenarioProduction : 0;

  const originalNetBalance =
    originalPlan.netBalance !== undefined
      ? originalPlan.netBalance
      : originalPlan.estimatedRevenue - originalInvestment;

  const profitImpact = scenarioBalance - originalNetBalance;
  const impactPct =
    originalInvestment > 0 ? (Math.abs(profitImpact) / originalInvestment) * 100 : 0;

  return {
    scenarioYieldPerAcre: Number(scenarioYieldPerAcre.toFixed(1)),
    scenarioPrice: Math.round(scenarioPrice),
    scenarioProduction: Number(scenarioProduction.toFixed(1)),
    scenarioRevenue: Math.round(scenarioRevenue),
    scenarioExpenses: Math.round(scenarioExpenses),
    scenarioBalance: Math.round(scenarioBalance),
    scenarioBreakEven: Math.round(scenarioBreakEven),
    profitImpact: Math.round(profitImpact),
    impactPct: Number(impactPct.toFixed(1)),
    isScenarioProfitable: scenarioBalance >= 0,
    effectiveYieldDrop: totalYieldDropPct,
  };
}

/**
 * Land plan allocation validation
 */
function validateLandAllocation(totalAcres, plans) {
  const totalAllocated = plans.reduce((sum, p) => sum + Number(p.acres || 0), 0);
  const remaining = totalAcres - totalAllocated;
  return {
    totalAllocated: Number(totalAllocated.toFixed(2)),
    remaining: Number(remaining.toFixed(2)),
    isValid: remaining >= -0.01,
    isOverAllocated: remaining < -0.01,
  };
}

module.exports = {
  formatCurrency,
  calculateCropMetrics,
  calculateStressScenario,
  validateLandAllocation,
};
