// Shared deterministic calculations for PantaPariksha AI
// All financial metrics across all pages must use these functions exclusively.

/**
 * Format number to Indian Currency string
 * e.g. 150000 -> ₹1,50,000
 */
export function formatCurrency(amount) {
  if (amount === undefined || amount === null || isNaN(amount)) return "₹0";
  const num = Math.round(amount);
  const isNegative = num < 0;
  const absNum = Math.abs(num);
  const formatted = absNum.toLocaleString("en-IN");
  return `${isNegative ? "-₹" : "₹"}${formatted}`;
}

/**
 * Deterministic calculation of crop investment, production, revenue, balance, break-even
 */
export function calculateCropMetrics({
  acres = 1,
  seed = 0,
  fertilizer = 0,
  labour = 0,
  pesticides = 0,
  machinery = 0,
  irrigation = 0,
  other = 0,
  expectedYield = 0, // Quintals / acre
  expectedPrice = 0, // ₹ / Quintal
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
    safeSeed +
    safeFertilizer +
    safeLabour +
    safePesticides +
    safeMachinery +
    safeIrrigation +
    safeOther;

  const totalInvestment = costPerAcre * safeAcres;
  const expectedProduction = safeYield * safeAcres; // total quintals
  const estimatedRevenue = expectedProduction * safePrice;
  const netBalance = estimatedRevenue - totalInvestment;

  // Break-even selling price per quintal = Total Investment / Total Production
  const breakEvenPrice =
    expectedProduction > 0 ? totalInvestment / expectedProduction : 0;

  // Break-even yield in quintals per acre = Cost per acre / expected price
  const breakEvenYield =
    safePrice > 0 ? costPerAcre / safePrice : 0;

  const roiPercent =
    totalInvestment > 0 ? (netBalance / totalInvestment) * 100 : 0;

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
 * Calculate stress-test adverse scenario based on live Crop Plan
 */
export function calculateStressScenario(originalPlan, options = {}) {
  const {
    priceDropPct = 0,
    yieldDropPct = 0,
    costIncreasePct = 0,
    waterRisk = "Low", // 'Low', 'Medium', 'High'
  } = options;

  // Additional penalty on yield based on water shortage risk
  const waterYieldPenalty =
    waterRisk === "High" ? 18 : waterRisk === "Medium" ? 8 : 0;

  const cleanYieldDrop = Math.min(85, Math.max(0, Number(yieldDropPct) || 0));
  const cleanPriceDrop = Math.min(80, Math.max(0, Number(priceDropPct) || 0));
  const cleanCostHike = Math.min(100, Math.max(0, Number(costIncreasePct) || 0));

  const totalYieldDropPct = Math.min(95, cleanYieldDrop + waterYieldPenalty);
  const scenarioYieldPerAcre = Math.max(
    0,
    (originalPlan?.expectedYield || 0) * (1 - totalYieldDropPct / 100)
  );

  const scenarioPrice = Math.max(
    0,
    (originalPlan?.expectedPrice || 0) * (1 - cleanPriceDrop / 100)
  );

  const scenarioAcres = Math.max(0.01, Number(originalPlan?.acres) || 1);
  const scenarioProduction = scenarioYieldPerAcre * scenarioAcres;
  const scenarioRevenue = scenarioProduction * scenarioPrice;

  // Increased expenses
  const originalInvestment = Math.max(0, Number(originalPlan?.totalInvestment) || 0);
  const scenarioExpenses =
    originalInvestment * (1 + cleanCostHike / 100);

  const scenarioBalance = scenarioRevenue - scenarioExpenses;
  const scenarioBreakEven =
    scenarioProduction > 0 ? scenarioExpenses / scenarioProduction : 0;

  const originalNetBalance =
    originalPlan?.netBalance !== undefined
      ? originalPlan.netBalance
      : ((originalPlan?.estimatedRevenue || 0) - originalInvestment);
  const financialImpact = scenarioBalance - originalNetBalance;

  return {
    scenarioYieldPerAcre: Number(scenarioYieldPerAcre.toFixed(1)),
    scenarioPrice: Math.round(scenarioPrice),
    scenarioProduction: Number(scenarioProduction.toFixed(1)),
    scenarioRevenue: Math.round(scenarioRevenue),
    scenarioExpenses: Math.round(scenarioExpenses),
    scenarioBalance: Math.round(scenarioBalance),
    scenarioBreakEven: Math.round(scenarioBreakEven),
    financialImpact: Math.round(financialImpact),
    isScenarioProfitable: scenarioBalance >= 0,
    totalYieldDropPct: Number(totalYieldDropPct.toFixed(0)),
  };
}

/**
 * Check comprehensive water, soil, and land suitability between a crop and the farmer's registered profile
 */
export function checkCropSuitability(crop, farmProfile) {
  if (!crop || !farmProfile) {
    return {
      waterCompatible: true,
      soilCompatible: true,
      isRecommended: true,
      recommendationLevel: "good",
      score: 85,
      statusEn: "Standard regional suitability.",
      statusTe: "ప్రాంతీయ సగటుల ఆధారంగా సాధారణ అనుకూలత.",
      soilStatusEn: "Standard soil compatibility.",
      soilStatusTe: "సాధారణ నేల అనుకూలత.",
    };
  }

  const waterAvail = farmProfile.waterAvailability || "Medium";
  const cropWater = crop.waterReq || "Medium";
  const soilType = (farmProfile.soilType || "").toLowerCase();
  const cropSoilPref = (crop.soilPref || "").toLowerCase();

  // 1. Water compatibility check
  let waterCompatible = true;
  let statusEn = "Good alignment with your water availability.";
  let statusTe = "మీ పొలంలోని నీటి వసతికి ఈ పంట సరిపోతుంది.";

  if (cropWater === "High" && waterAvail.includes("Scarce")) {
    waterCompatible = false;
    statusEn = "High risk: Crop demands high water, but your farm profile indicates scarce water.";
    statusTe = "అధిక రిస్క్: ఈ పంటకు ఎక్కువ నీరు అవసరం, కానీ మీ పొలంలో నీటి లభ్యత తక్కువగా ఉంది.";
  } else if (cropWater === "High" && waterAvail.includes("Medium")) {
    statusEn = "Moderate caution: High water requirement; monitor groundwater and canal turns.";
    statusTe = "మధ్యస్థం: ఎక్కువ నీరు అవసరం; బోర్ బావి లేదా కాలువ నీటిని జాగ్రత్తగా నిర్వహించండి.";
  } else if (cropWater.toLowerCase().includes("low") && waterAvail.includes("Scarce")) {
    statusEn = "Drought-resilient: Ideal crop choice for scarce or limited water conditions.";
    statusTe = "అనువైన ఎంపిక: తక్కువ నీటి వసతి ఉన్న పరిస్థితుల్లో ఈ పంట బాగా తట్టుకుంటుంది.";
  }

  // 2. Soil compatibility check
  let soilCompatible = true;
  let soilStatusEn = "Matches recommended soil conditions.";
  let soilStatusTe = "ఈ పంటకు సరిపడే నేల రకం.";

  if (cropSoilPref.includes("black") && !soilType.includes("black") && !soilType.includes("నల్ల")) {
    soilCompatible = false;
    soilStatusEn = `Crop performs best in ${crop.soilPref}. Your farm has ${farmProfile.soilType}.`;
    soilStatusTe = `ఈ పంట ${crop.soilPrefTe || crop.soilPref}లో మంచి దిగుబడి ఇస్తుంది. మీ పొలం ${farmProfile.soilType}.`;
  } else if (cropSoilPref.includes("clay") && soilType.includes("sandy")) {
    soilCompatible = false;
    soilStatusEn = "Clay loam is preferred for moisture retention; sandy soil requires frequent irrigation.";
    soilStatusTe = "ఒండ్రు నేలల్లో తేమ బాగా నిలుస్తుంది; ఇసుక నేలలో తరచుగా నీరు పెట్టాల్సి ఉంటుంది.";
  }

  // Recommendation Level
  let recommendationLevel = "good";
  let score = 90;
  if (!waterCompatible && !soilCompatible) {
    recommendationLevel = "high-risk";
    score = 45;
  } else if (!waterCompatible || !soilCompatible) {
    recommendationLevel = "moderate";
    score = 65;
  }

  return {
    waterCompatible,
    soilCompatible,
    isRecommended: waterCompatible && soilCompatible,
    recommendationLevel,
    score,
    statusEn,
    statusTe,
    soilStatusEn,
    soilStatusTe,
  };
}
