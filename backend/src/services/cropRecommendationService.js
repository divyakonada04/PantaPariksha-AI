/**
 * Rule-based crop recommendation service for Telangana / AP farming conditions.
 * Returns suitable crops and advice based on soil type, water availability, and land area.
 * No external API required.
 */

const CROP_RULES = [
  {
    id: 'rice',
    name: 'Rice (Paddy)',
    nameTe: 'వరి (Paddy)',
    suitableSoils: ['Clay Loam', 'Alluvial', 'Black Cotton'],
    suitableWater: ['Abundant', 'Moderate'],
    minAcres: 0.5,
    riskLevel: 'Medium',
    season: 'Kharif & Rabi',
    defaultYield: 26,
    defaultPrice: 2320,
    defaultCosts: { seed: 1800, fertilizer: 6000, labour: 11000, pesticides: 2500, machinery: 4500, irrigation: 3500, other: 2200 },
    tips: {
      en: 'Requires consistent irrigation. MSP procurement provides stable income.',
      te: 'స్థిరమైన నీటి సరఫరా అవసరం. MSP ద్వారా నిలకడైన ఆదాయం.',
    },
  },
  {
    id: 'maize',
    name: 'Maize (Corn)',
    nameTe: 'మొక్కజొన్న',
    suitableSoils: ['Red Loamy', 'Sandy Loam', 'Black Cotton', 'Alluvial'],
    suitableWater: ['Moderate', 'Abundant', 'Scarce'],
    minAcres: 0.5,
    riskLevel: 'Low',
    season: 'Kharif & Rabi',
    defaultYield: 28,
    defaultPrice: 2225,
    defaultCosts: { seed: 2400, fertilizer: 5000, labour: 6500, pesticides: 1800, machinery: 3200, irrigation: 2000, other: 1800 },
    tips: {
      en: 'Lower water need and steady poultry feed demand make this a safe bet.',
      te: 'తక్కువ నీరు, పౌల్ట్రీ రంగంలో స్థిరమైన గిరాకీ ఉంటుంది.',
    },
  },
  {
    id: 'groundnut',
    name: 'Groundnut (Peanut)',
    nameTe: 'వేరుశనగ',
    suitableSoils: ['Sandy Loam', 'Red Loamy', 'Laterite'],
    suitableWater: ['Moderate', 'Scarce', 'Rainfed Only'],
    minAcres: 0.5,
    riskLevel: 'Medium',
    season: 'Rabi & Kharif',
    defaultYield: 14,
    defaultPrice: 6780,
    defaultCosts: { seed: 4500, fertilizer: 3800, labour: 7000, pesticides: 1600, machinery: 3000, irrigation: 1800, other: 2000 },
    tips: {
      en: 'Nitrogen-fixing legume — improves soil health while generating high value per quintal.',
      te: 'భూసారం పెంచే పంట — క్వింటాల్‌కు అధిక ధర లభిస్తుంది.',
    },
  },
  {
    id: 'cotton',
    name: 'Cotton',
    nameTe: 'పత్తి',
    suitableSoils: ['Black Cotton', 'Clay Loam', 'Alluvial'],
    suitableWater: ['Moderate', 'Abundant'],
    minAcres: 1,
    riskLevel: 'High',
    season: 'Kharif',
    defaultYield: 8,
    defaultPrice: 7200,
    defaultCosts: { seed: 3000, fertilizer: 7000, labour: 14000, pesticides: 6000, machinery: 4000, irrigation: 4000, other: 3000 },
    tips: {
      en: 'High pesticide dependency and volatile market. Suitable for experienced growers.',
      te: 'అధిక పురుగుమందులు అవసరం, ధర హెచ్చుతగ్గులుంటాయి. అనుభవజ్ఞులకు అనుకూలం.',
    },
  },
  {
    id: 'turmeric',
    name: 'Turmeric',
    nameTe: 'పసుపు',
    suitableSoils: ['Sandy Loam', 'Clay Loam', 'Red Loamy', 'Alluvial'],
    suitableWater: ['Abundant', 'Moderate'],
    minAcres: 0.25,
    riskLevel: 'Medium',
    season: 'Kharif',
    defaultYield: 25,
    defaultPrice: 9500,
    defaultCosts: { seed: 15000, fertilizer: 8000, labour: 20000, pesticides: 3000, machinery: 5000, irrigation: 5000, other: 4000 },
    tips: {
      en: 'High investment but very high returns. Nizamabad and Warangal are prime markets.',
      te: 'అధిక పెట్టుబడి కానీ చాలా ఎక్కువ ఆదాయం. నిజామాబాద్ పసుపు మార్కెట్ ప్రసిద్ధి.',
    },
  },
  {
    id: 'soybean',
    name: 'Soybean',
    nameTe: 'సోయాబీన్',
    suitableSoils: ['Black Cotton', 'Clay Loam', 'Alluvial'],
    suitableWater: ['Rainfed Only', 'Moderate', 'Scarce'],
    minAcres: 0.5,
    riskLevel: 'Low',
    season: 'Kharif',
    defaultYield: 12,
    defaultPrice: 4600,
    defaultCosts: { seed: 3500, fertilizer: 3500, labour: 7000, pesticides: 2500, machinery: 3000, irrigation: 1000, other: 1500 },
    tips: {
      en: 'Good rainfed crop. Demand from oil mills is consistent across Telangana.',
      te: 'వర్షాధారపు పంట. తెలంగాణలో నూనె మిల్లుల నుండి స్థిరమైన గిరాకీ ఉంటుంది.',
    },
  },
];

/**
 * Get crop recommendations based on farm profile
 * @param {object} farmProfile
 * @returns {Array} sorted recommendations with suitability score
 */
function getCropRecommendations(farmProfile = {}) {
  const { soilType = '', waterAvailability = '', totalAcres = 1 } = farmProfile;

  return CROP_RULES.map((crop) => {
    let score = 0;

    // Soil match
    if (crop.suitableSoils.includes(soilType)) score += 40;
    else if (crop.suitableSoils.some((s) => s.toLowerCase().includes(soilType.toLowerCase()))) score += 20;

    // Water match
    if (crop.suitableWater.includes(waterAvailability)) score += 35;
    else if (waterAvailability === 'Abundant') score += 15; // most crops ok with abundant water

    // Acreage feasibility
    if (Number(totalAcres) >= crop.minAcres) score += 15;

    // Risk factor (penalize High risk crops unless soil/water match well)
    if (crop.riskLevel === 'High') score -= 10;
    if (crop.riskLevel === 'Low') score += 5;

    return {
      ...crop,
      suitabilityScore: Math.max(0, Math.min(100, score)),
    };
  }).sort((a, b) => b.suitabilityScore - a.suitabilityScore);
}

/**
 * Get a single crop's default cost structure by id
 */
function getCropDefaults(cropId) {
  return CROP_RULES.find((c) => c.id === cropId) || null;
}

module.exports = { getCropRecommendations, getCropDefaults, CROP_RULES };
