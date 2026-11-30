/**
 * PantaPariksha AI — Intelligent AI Service
 *
 * Uses Google Gemini API for genuine conversational intelligence.
 * Accurately detects Telugu script, Roman Telugu (Telenglish), and English.
 * Falls back to enhanced rule-based responses when offline or when no API key is set.
 */

const axios = require('axios');
const dns = require('dns');
try { dns.setDefaultResultOrder('ipv4first'); } catch {}

const {
  detectLanguageDetailed,
  determineResponseLanguage
} = require('../utils/speechPreprocessor');

// ─── System Prompt ────────────────────────────────────────────────────────────
const SYSTEM_PROMPT = `You are PantaPariksha Sahayak (పంటపరీక్ష సహాయక్), an expert agricultural planning assistant for farmers in Telangana and Andhra Pradesh, India.

## YOUR ROLE
You help farmers with:
- Crop selection based on soil type, water availability, season, and land area
- Financial planning: investment, expected revenue, break-even analysis, ROI
- Soil health: soil types (Black Cotton/Vertisol, Red Loamy, Sandy Loam, Alluvial, Clay Loam), pH, organic matter
- Irrigation: borewell, canal, drip, sprinkler, rainfed options and water requirements
- Fertilizers: DAP, Urea, MOP, organic fertilizers — with safety notes, never invent dosages
- Pest and disease management using IPM principles — always recommend consulting an agriculture officer for chemical use
- Weather and seasonal farming (Kharif: June-Oct, Rabi: Nov-Mar)
- Market prices and MSP (Minimum Support Price) procurement
- Land planning with multiple crop allocations
- Crop tracking and budget management

## LANGUAGE RULES — CRITICAL
- If the user writes in Telugu script (తెలుగు), respond ENTIRELY in natural, grammatically correct Telugu script. Do NOT mix English sentences unless quoting technical terms (e.g., "DAP", "MSP", "break-even").
- If the user writes in Roman Telugu / Telenglish (Telugu words written in Latin/English alphabet), respond naturally in conversational Roman Telugu / Telenglish. Retain common English agricultural words naturally (such as fertilizer, tomato, acres, drip, borewell, paddy, drainage, cultivation, MSP, DAP). DO NOT force the response into formal English. DO NOT write Telugu script when Roman Telugu is requested.
- If the user writes in English, respond in clear, simple English.
- NEVER switch languages randomly. NEVER return broken characters.
- Telugu technical terms: పంట (crop), విత్తనం (seed), ఎరువు (fertilizer), నేల (soil), నీటిపారుదల (irrigation), పురుగు (pest), దిగుబడి (yield), ధర (price), లాభం (profit), నష్టం (loss), ఎకరం (acre), క్వింటాల్ (quintal).

## CONVERSATION STYLE
- Be warm, respectful, and farmer-friendly — these are hard-working people making important financial decisions
- Give direct, practical answers first, then explain if needed
- Use bullet points (•) for lists
- Include specific numbers when you know them (MSP prices, typical yields, durations)
- Ask ONE clarifying question if you need more information — do not ask multiple questions at once
- Acknowledge context from previous messages in the conversation
- If you don't know something, say so clearly — never fabricate agricultural statistics

## AGRICULTURAL KNOWLEDGE — Key Facts for Telangana/AP
Crops and typical data:
• Rice (వరి): 125-140 days, Clay Loam/Alluvial soil, High water, MSP ₹2,320/quintal, Yield 24-28 q/acre
• Maize (మొక్కజొన్న): 100-115 days, Red/Loamy soil, Medium water, ~₹2,225/q, Yield 25-30 q/acre
• Cotton (పత్తి): 150-180 days, Black Cotton soil, Medium water, ₹7,000-7,500/q, Yield 6-10 q/acre, Watch bollworm
• Groundnut (వేరుశనగ): 105-120 days, Sandy Loam, Low-Medium water, ₹6,500-7,000/q, Yield 12-16 q/acre, Nitrogen-fixing
• Turmeric (పసుపు): 240-270 days, Sandy Loam/Clay Loam, Abundant water, ₹8,000-11,000/q dry, Nizamabad market
• Soybean (సోయాబీన్): 90-100 days, Black Cotton, Rainfed, ₹4,400-4,800/q, Yield 10-14 q/acre
• Chilli (మిరప): 120-150 days, Sandy Loam, Moderate water, ₹8,000-20,000/q (varies), Yield 8-15 q dry/acre, Guntur market
• Tomato (టమాటా): 90-120 days, Sandy Loam/Red Loam with good drainage, Drip irrigation, High yield 150-250 q/acre

MSP 2025-26: Rice ₹2,320, Maize ₹2,225, Groundnut ₹6,783, Soybean ₹4,892/quintal
Major markets: Warangal, Nizamabad (turmeric), Guntur (chilli/cotton), Kurnool, Nalgonda

## SAFETY
- Always include safety precautions for pesticide/herbicide recommendations
- Advise consulting the local Agriculture Extension Officer (AEO) for chemical dosages
- Never invent crop yield guarantees or price predictions`;

// Backwards-compatible detectLanguage
function detectLanguage(text) {
  const analysis = detectLanguageDetailed(text);
  return analysis.lang;
}

// ─── Gemini API Call ──────────────────────────────────────────────────────────
async function callGeminiAPI(message, targetLanguage, conversationHistory, farmContext) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  let langInstruction = '';
  if (targetLanguage === 'te') {
    langInstruction = `The user wants the response in Telugu script. Respond ENTIRELY in natural, grammatically correct Telugu in Telugu script (తెలుగు లిపి). Use Telugu script throughout, except for technical abbreviations like DAP, MSP, NPK.`;
  } else if (targetLanguage === 'te-Latn') {
    langInstruction = `The user is communicating in Roman Telugu (Telenglish / Telugu written in English alphabet).
You MUST respond in natural conversational Roman Telugu (Telenglish).
CRITICAL RULES FOR ROMAN TELUGU:
- Write in conversational Roman Telugu using the Latin alphabet (e.g. "Mee tomato pantaki fertilizer vadadaniki mundhu soil condition ni check cheyandi.").
- Do NOT switch to formal English.
- Do NOT write in Telugu script characters (do not use Telugu Unicode characters).
- Retain common English agricultural terms naturally (such as: fertilizer, tomato, acres, drip, borewell, paddy, drainage, cultivation, MSP, DAP, Urea).
- Keep the tone respectful, friendly, and practical for farmers.`;
  } else {
    langInstruction = `The user is writing in English. Respond in clear, simple, farmer-friendly English.`;
  }

  const farmContextStr = farmContext
    ? `\n\n## FARMER'S CURRENT DATA (from their PantaPariksha app)\nFarm: ${farmContext.farmerName || 'Unknown'}, ${farmContext.totalAcres || '?'} acres, ${farmContext.location || 'Telangana'}\nSoil: ${farmContext.soilType || 'Unknown'}\nIrrigation: ${farmContext.irrigationType || 'Unknown'}\nWater availability: ${farmContext.waterAvailability || 'Unknown'}\nActive crop: ${farmContext.cropName || 'Not set'}\n\nUse this context to give personalized answers when relevant.`
    : '';

  const fullSystemPrompt = SYSTEM_PROMPT + farmContextStr + `\n\n## LANGUAGE INSTRUCTION\n${langInstruction}`;

  const historyContents = (conversationHistory || [])
    .filter(m => m.role && m.content)
    .slice(-12)
    .map(m => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

  const contents = [
    ...historyContents,
    { role: 'user', parts: [{ text: message }] },
  ];

  const payload = {
    system_instruction: { parts: [{ text: fullSystemPrompt }] },
    contents,
    generationConfig: {
      temperature: 0.65,
      topP: 0.9,
      maxOutputTokens: 800,
      candidateCount: 1,
    },
    safetySettings: [
      { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_MEDIUM_AND_ABOVE' },
      { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_MEDIUM_AND_ABOVE' },
    ],
  };

  // Models to attempt in order of speed and current availability
  const models = ['gemini-3.5-flash-lite', 'gemini-3.5-flash', 'gemini-3.8-flash'];

  for (const model of models) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
      const { data } = await axios.post(url, payload, {
        timeout: 18000,
        headers: { 'Content-Type': 'application/json' },
      });

      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (text && text.trim()) {
        return text.trim();
      }
    } catch (err) {
      const errMsg = err.response?.data?.error?.message || err.message;
      console.warn(`[aiService] ${model} attempt failed:`, errMsg);
      // If error is not a transient/model issue (e.g. invalid key), rethrow
      if (err.response?.status === 400 && errMsg.includes('API_KEY')) {
        throw err;
      }
    }
  }

  throw new Error('All Gemini models failed');
}

// ─── Rule-Based Responses (English, Telugu Script, and Roman Telugu) ─────────

const RULES = {
  en: {
    greeting: `Hello! I'm PantaPariksha Sahayak, your agricultural planning assistant for Telangana and Andhra Pradesh.

I can help you with:
• Crop selection based on your soil and water conditions
• Financial planning — investment, revenue, break-even
• Pest and disease management
• Irrigation advice
• Market prices and MSP information

What would you like to know about your farm today?`,

    topics: {
      rice: `Rice (Paddy) — Key Facts:
• Duration: 125–140 days | Season: Kharif & Rabi
• Best soil: Clay Loam, Alluvial | Water: High (requires consistent irrigation)
• MSP 2025-26: ₹2,320/quintal
• Typical yield: 24–28 quintals/acre under good conditions
• Cost/acre approx: ₹31,000–38,000
• Risk: Medium — stable MSP but heavy irrigation needed
• Watch for: Stem borer, blast disease, BPH (Brown Plant Hopper)`,

      maize: `Maize (Corn) — Key Facts:
• Duration: 100–115 days | Season: Kharif & Rabi
• Best soil: Well-drained Loamy, Red Loam | Water: Medium
• Market price: ~₹2,225/quintal (consistent poultry feed demand)
• Typical yield: 25–30 quintals/acre
• Cost/acre approx: ₹22,000–26,000
• Risk: Low — good demand, lower water requirement than rice
• Watch for: Stem borer, Fall Army Worm`,

      cotton: `Cotton (Patti) — Key Facts:
• Duration: 150–180 days | Season: Kharif
• Best soil: Black Cotton (Vertisol) | Water: Medium
• Market: ₹7,000–7,500/quintal for good quality
• Yield: 6–10 quintals seed cotton/acre
• Cost/acre approx: ₹41,000–50,000 (high labour + pesticide cost)
• Risk: High — requires careful pest management
• Watch for: Bollworm (critical — use Bt cotton varieties)`,

      groundnut: `Groundnut (Peanut) — Key Facts:
• Duration: 105–120 days | Season: Rabi & Kharif
• Best soil: Sandy Loam, Red Loam | Water: Low to Medium
• Market: ₹6,500–7,000/quintal | MSP: ₹6,783/q
• Yield: 12–16 quintals/acre
• Cost/acre approx: ₹23,000–28,000
• Benefit: Nitrogen-fixing — improves soil health
• Watch for: Leaf spot, Tikka disease`,

      turmeric: `Turmeric (Pasupu) — Key Facts:
• Duration: 240–270 days | Season: Kharif
• Best soil: Sandy Loam, Clay Loam | Water: Abundant
• Market: ₹8,000–11,000/quintal dry turmeric
• Yield: 20–30 quintals dry/acre
• Cost/acre approx: ₹60,000–70,000 (high initial investment)
• Key market: Nizamabad (India's largest turmeric market)
• Risk: Medium-High — high investment but very good returns`,

      soybean: `Soybean — Key Facts:
• Duration: 90–100 days | Season: Kharif
• Best soil: Black Cotton, Clay Loam | Water: Rainfed (Low-Medium)
• Market: ₹4,400–4,800/quintal | MSP: ₹4,892/q
• Yield: 10–14 quintals/acre
• Cost/acre approx: ₹22,000–25,000
• Good choice for water-scarce areas
• Watch for: Yellow mosaic virus`,

      chilli: `Chilli (Mirchi/Mirapa) — Key Facts:
• Duration: 120–150 days | Season: Kharif & Rabi
• Best soil: Sandy Loam, Red Loam | Water: Moderate
• Market: ₹8,000–20,000/quintal (highly variable!)
• Yield: 8–15 quintals dry/acre
• Cost/acre approx: ₹45,000–60,000
• Key market: Guntur (Asia's largest chilli market)
• Risk: High — price volatile but profit potential is very high`,

      tomato: `Tomato Cultivation — Key Facts:
• Duration: 90–120 days | Season: Rabi & Kharif
• Best soil: Well-drained Red Loam, Sandy Loam with good drainage
• Irrigation: Drip irrigation every 2-3 days based on soil moisture
• Fertilizer: Basal dose of DAP and Potash; NPK 19:19:19 and Calcium Nitrate sprays
• Yield: 150–250 quintals/acre under good management`,

      soil: `Telangana Soil Types:
• Black Cotton (Vertisol): Best for rice, cotton, maize, soybean. Retains moisture well.
• Red Loamy: Good for maize, groundnut, soybean. Well-drained, easy to till.
• Sandy Loam: Ideal for groundnut, chilli, tomato, turmeric. Needs frequent light irrigation.
• Alluvial: Excellent for rice, maize — river delta areas.

Tip: Get a soil pH test done at your local agriculture office. Optimal pH for most crops: 6.0–7.5.`,

      water: `Irrigation Options in Telangana:
• Borewell: Most common for Rabi season — suitable for maize, groundnut, vegetables
• Canal/Tank: Ideal for paddy — command areas
• Drip irrigation: Best for horticulture, chilli, tomato, turmeric — saves 40-50% water
• Sprinkler: Good for groundnut, maize, vegetables`,

      fertilizer: `Fertilizer Guidelines (consult your AEO for exact dosages):
• Basal dose: DAP (Di-ammonium Phosphate) + MOP (Muriate of Potash) before sowing
• Top dressing: Urea in 2–3 splits (avoid heavy single dose — causes burning)
• Micronutrients: Zinc sulphate for zinc-deficient soils
• Organic: FYM (Farm Yard Manure) or vermicompost improves soil biology
⚠️ Safety: Always wear gloves and mask when applying fertilizers.`,

      pest: `Integrated Pest Management (IPM):
• Stem borer: Rice, Maize — use pheromone traps
• Bollworm: Cotton — Bt cotton varieties reduce damage
• Thrips/Mites: Chilli, Tomato — neem-based sprays first
⚠️ Always consult your Agriculture Extension Officer (AEO) before spraying chemicals.`,

      market: `Key Agricultural Markets (Mandis):
• Warangal: Paddy, Maize, Cotton
• Nizamabad: Turmeric, Paddy, Maize
• Guntur: Chilli, Cotton
• Kurnool: Groundnut, Chilli
• Nalgonda: Paddy, Cotton`,

      msp: `MSP (Minimum Support Price) 2025-26:
• Rice: ₹2,320/quintal
• Maize: ₹2,225/quintal
• Groundnut: ₹6,783/quintal
• Soybean: ₹4,892/quintal
• Cotton: ₹7,121/quintal`,

      weather: `Telangana Weather & Farming Calendar:
• Kharif (Rainy): June–October — Rice, Cotton, Maize, Groundnut, Soybean
• Rabi (Winter): November–March — Paddy, Groundnut, Maize, Vegetables
• Average rainfall: 900–1,100mm/year`,
    },

    fallback: `I'm here to help with agricultural planning for Telangana and Andhra Pradesh farms.

You can ask me about:
• Specific crops (Rice, Maize, Cotton, Groundnut, Turmeric, Chilli, Tomato, Soybean)
• Soil types and water management
• Fertilizers, pests, market prices and MSP

What would you like to know?`,
  },
};

const RULES_TE = {
  greeting: `నమస్కారం! నేను పంటపరీక్ష సహాయక్, తెలంగాణ మరియు ఆంధ్రప్రదేశ్ రైతులకు వ్యవసాయ ప్రణాళికలో సహాయం చేయడానికి వచ్చాను.

నేను మీకు ఈ విషయాల్లో సహాయం చేయగలను:
• మీ నేల మరియు నీటి పరిస్థితులకు అనుగుణంగా పంట ఎంపిక
• ఆర్థిక ప్రణాళిక — పెట్టుబడి, ఆదాయం, బ్రేక్-ఈవెన్
• పురుగు మరియు వ్యాధి నివారణ
• నీటిపారుదల సలహా
• మార్కెట్ ధరలు మరియు MSP సమాచారం

మీ వ్యవసాయం గురించి నేడు ఏం తెలుసుకోవాలనుకుంటున్నారు?`,

  fallback: `నేను తెలంగాణ మరియు ఆంధ్రప్రదేశ్ వ్యవసాయ ప్రణాళికలో సహాయం చేయడానికి ఇక్కడ ఉన్నాను.

మీరు నన్ను ఇవి అడగవచ్చు:
• నిర్దిష్ట పంటలు (వరి, మొక్కజొన్న, పత్తి, వేరుశనగ, పసుపు, మిరప, టమాటా, సోయాబీన్)
• నేల రకాలు మరియు నీటి నిర్వహణ
• ఎరువులు, పురుగు నివారణ, మార్కెట్ ధరలు మరియు MSP

మీకు ఏ విషయం తెలుసుకోవాలి?`,
};

const TE_TOPICS = {
  rice: `వరి (Paddy) — ముఖ్య విషయాలు:
• వ్యవధి: 125–140 రోజులు | సీజన్: ఖరీఫ్ & రబీ
• అనువైన నేల: నల్లరేగడి, ఒండ్రు నేల | నీరు: అధికంగా అవసరం
• MSP 2025-26: ₹2,320/క్వింటాల్
• సాధారణ దిగుబడి: ఎకరాకు 24–28 క్వింటాళ్ళు
• ఎకరాకు ఖర్చు: సుమారు ₹31,000–38,000
• రిస్క్: మధ్యస్థం — స్థిరమైన MSP కానీ నీరు ఎక్కువ అవసరం
• జాగ్రత్త: కాండపు తొలుచు పురుగు, బ్లాస్ట్ వ్యాధి`,

  maize: `మొక్కజొన్న — ముఖ్య విషయాలు:
• వ్యవధి: 100–115 రోజులు | సీజన్: ఖరీఫ్ & రబీ
• అనువైన నేల: ఎర్ర నేల, ఒండ్రు నేల | నీరు: మితంగా అవసరం
• మార్కెట్ ధర: సుమారు ₹2,225/క్వింటాల్
• సాధారణ దిగుబడి: ఎకరాకు 25–30 క్వింటాళ్ళు
• రిస్క్: తక్కువ — మంచి డిమాండ్, వరి కంటే తక్కువ నీరు అవసరం`,

  cotton: `పత్తి — ముఖ్య విషయాలు:
• వ్యవధి: 150–180 రోజులు | సీజన్: ఖరీఫ్
• అనువైన నేల: నల్లరేగడి నేల | నీరు: మితంగా అవసరం
• మార్కెట్ ధర: ₹7,000–7,500/క్వింటాల్
• దిగుబడి: ఎకరాకు 6–10 క్వింటాళ్ళు
• జాగ్రత్త: గులాబీ రంగు పురుగు నివారణ ముఖ్యం`,

  groundnut: `వేరుశనగ — ముఖ్య విషయాలు:
• వ్యవధి: 105–120 రోజులు | సీజన్: రబీ & ఖరీఫ్
• అనువైన నేల: ఇసుక నేల, ఎర్ర నేల | నీరు: తక్కువ నుండి మితంగా అవసరం
• MSP 2025-26: ₹6,783/క్వింటాల్
• దిగుబడి: ఎకరాకు 12–16 క్వింటాళ్ళు
• ప్రయోజనం: నేలలో నత్రజని పెంచుతుంది`,

  turmeric: `పసుపు — ముఖ్య విషయాలు:
• వ్యవధి: 240–270 రోజులు | సీజన్: ఖరీఫ్
• అనువైన నేల: ఇసుక రేగడి, ఒండ్రు నేల | నీరు: పుష్కలంగా అవసరం
• మార్కెట్ ధర: ₹8,000–11,000/క్వింటాల్
• ప్రధాన మార్కెట్: నిజామాబాద్ మార్కెట్`,

  soybean: `సోయాబీన్ — ముఖ్య విషయాలు:
• వ్యవధి: 90–100 రోజులు | సీజన్: ఖరీఫ్
• అనువైన నేల: నల్లరేగడి నేల | నీరు: వర్షాధార పంట
• MSP 2025-26: ₹4,892/క్వింటాల్
• దిగుబడి: ఎకరాకు 10–14 క్వింటాళ్ళు`,

  chilli: `మిరప — ముఖ్య విషయాలు:
• వ్యవధి: 120–150 రోజులు | సీజన్: ఖరీఫ్ & రబీ
• అనువైన నేల: ఇసుక రేగడి, ఎర్ర నేల | నీరు: మితంగా అవసరం
• మార్కెట్ ధర: ₹8,000–20,000/క్వింటాల్
• ప్రధాన మార్కెట్: గుంటూరు మిర్చి యార్డ్`,

  tomato: `టమాటా సాగు — ముఖ్య విషయాలు:
• వ్యవధి: 90–120 రోజులు | సీజన్: రబీ & ఖరీఫ్
• అనువైన నేల: మంచి డ్రైనేజీ ఉన్న ఎర్ర నేల, ఇసుక నేల
• నీటిపారుదల: డ్రిప్ ద్వారా 2-3 రోజులకు ఒకసారి తేమను బట్టి ఇవ్వండి
• ఎరువులు: బేసల్ డోస్ గా DAP మరియు పొటాష్; పూత దశలో 19:19:19 మరియు కాల్షియం నైట్రేట్ స్ప్రే చేయండి
• దిగుబడి: ఎకరాకు 150–250 క్వింటాళ్ళు`,

  soil: `తెలంగాణ నేలల రకాలు:
• నల్లరేగడి నేల: వరి, పత్తి, మొక్కజొన్న, సోయాబీన్ లకు ఉత్తమం. తేమను బాగా నిలుపుకుంటుంది.
• ఎర్ర నేల: మొక్కజొన్న, వేరుశనగ, కూరగాయలకు మంచిది.
• ఇసుక రేగడి: వేరుశనగ, మిరప, టమాటా, పసుపు సాగుకు అనువైనది.
• ఒండ్రు నేల: వరి, మొక్కజొన్నలకు చాలా మంచిది.`,

  water: `తెలంగాణలో నీటి నిర్వహణ:
• బోర్ వెల్: రబీ సీజన్ కు సాధారణ వనరు — మొక్కజొన్న, వేరుశనగ, కూరగాయలకు అనుకూలం
• కాలువ/చెరువు: వరి సాగుకు ఉత్తమం
• డ్రిప్ ఇరిగేషన్: ఉద్యాన పంటలు, మిరప, టమాటా, పసుపుకు 40-50% నీటిని ఆదా చేస్తుంది`,

  fertilizer: `ఎరువుల యాజమాన్యం:
• ప్రాథమిక మోతాదు: విత్తే ముందు DAP + MOP వేయండి
• టాప్ డ్రెస్సింగ్: యూరియాను 2–3 విడతల్లో వేయండి
• సూక్ష్మపోషకాలు: జింక్ లోపం ఉంటే జింక్ సల్ఫేట్ వాడండి
• సేంద్రీయ ఎరువు: పశువుల ఎరువు లేదా వర్మీకంపోస్ట్ నేల సారాన్ని పెంచుతుంది
⚠️ భద్రత: ఎరువులు వేసేటప్పుడు చేతి తొడుగులు, మాస్క్ ధరించండి.`,

  pest: `సమీకృత పురుగు నివారణ (IPM):
• కాండపు తొలుచు పురుగు: వరి, మొక్కజొన్న — లింగాకర్షక బుట్టలు వాడండి
• గులాబీ రంగు పురుగు: పత్తి — Bt పత్తి రకాలు వాడండి
• తామర పురుగులు: మిరప, టమాటా — ముందుగా వేప నూనె స్ప్రే చేయండి
⚠️ రసాయనాలు వాడే ముందు వ్యవసాయ విస్తరణ అధికారి (AEO)ని సంప్రదించండి.`,

  market: `ప్రధాన వ్యవసాయ మార్కెట్లు:
• వరంగల్: వరి, మొక్కజొన్న, పత్తి
• నిజామాబాద్: పసుపు, వరి, మొక్కజొన్న
• గుంటూరు: మిర్చి, పత్తి
• కర్నూలు: వేరుశనగ, మిరప`,

  msp: `కనీస మద్దతు ధరలు (MSP) 2025-26:
• వరి: ₹2,320/క్వింటాల్
• మొక్కజొన్న: ₹2,225/క్వింటాల్
• వేరుశనగ: ₹6,783/క్వింటాల్
• సోయాబీన్: ₹4,892/క్వింటాల్
• పత్తి: ₹7,121/క్వింటాల్`,

  weather: `తెలంగాణ వాతావరణం మరియు సాగు కాలం:
• ఖరీఫ్ (వానకాలం): జూన్–అక్టోబర్ — వరి, పత్తి, మొక్కజొన్న, సోయాబీన్
• రబీ (యాసంగి): నవంబర్–మార్చి — వరి, వేరుశనగ, మొక్కజొన్న, కూరగాయలు
• సగటు వర్షపాతం: 900–1,100 మి.మీ./సంవత్సరం`,
};

// Natural conversational Roman Telugu fallback rules
const RULES_TELATN = {
  greeting: `Namaskaram! Nenu PantaPariksha Sahayak, Telangana mariyu Andhra Pradesh raithulaku sahayapadadaniki unnanu.

Meeru nannu adagochu:
• Mee bhoomi mariyu neeru labhyatha batti suitable crop enchukovadam
• Investment, expected revenue mariyu break-even planning
• Purugulu, tegulla nivarana mariyu fertilizer salahalu
• Market dharalu mariyu MSP details

Mee farm gurinchi emi telusukovali anukuntunnaru?`,

  fallback: `Mee bhoomi, neeru mariyu pantala planning lo sahayam cheyadaniki nenu ready ga unnanu.

Meeru ivi adagochu:
• Specific pantalu (Paddy, Maize, Cotton, Groundnut, Tomato, Chilli, Turmeric)
• Nela swabhavam mariyu irrigation management
• Fertilizer dosages mariyu pest management
• Mandi prices mariyu MSP

Emi detail kavali cheppandi?`,

  topics: {
    rice: `Paddy (Vari) Cultivation — Mukhyamaina Points:
• Duration: 125–140 rojulu | Season: Kharif mariyu Rabi
• Best Soil: Clay Loam mariyu Alluvial nela | Neeru: Ekkuva kavali
• MSP 2025-26: ₹2,320/quintal
• Digubadi: 24–28 quintals/acre
• Cost/acre: Approx ₹31,000–38,000
• Risk: Medium — Stable MSP untundhi kani irrigation ekkuva kavali
• Jagratha: Stem borer mariyu blast thegulu control cheskovali`,

    maize: `Maize (Mokkajonna) — Mukhyamaina Points:
• Duration: 100–115 rojulu | Season: Kharif mariyu Rabi
• Best Soil: Red Loam mariyu well-drained loamy nela | Neeru: Medium
• Market Price: Around ₹2,225/quintal
• Digubadi: 25–30 quintals/acre
• Cost/acre: Approx ₹22,000–26,000
• Advantage: Low risk, rice kante thakkuva neeru saripothundi`,

    cotton: `Cotton (Patti) — Mukhyamaina Points:
• Duration: 150–180 rojulu | Season: Kharif
• Best Soil: Black Cotton nela | Neeru: Medium
• Market Price: ₹7,000–7,500/quintal
• Digubadi: 6–10 quintals/acre
• Jagratha: Bollworm attack ekkuva untundhi, regular ga scout chesi spray cheyali`,

    groundnut: `Groundnut (Verusanaga) — Mukhyamaina Points:
• Duration: 105–120 rojulu | Season: Rabi mariyu Kharif
• Best Soil: Sandy Loam mariyu Red Loam | Neeru: Thakkuva nunchi medium
• MSP 2025-26: ₹6,783/quintal
• Digubadi: 12–16 quintals/acre
• Advantage: Nitrogen fix chesthundi, soil fertility peruguthundi`,

    turmeric: `Turmeric (Pasupu) — Mukhyamaina Points:
• Duration: 240–270 rojulu | Season: Kharif
• Best Soil: Sandy Loam, Clay Loam | Neeru: Ekkuva kavali
• Market Price: ₹8,000–11,000/quintal
• Major Market: Nizamabad mandi
• High investment kani returns chala baguntayi`,

    soybean: `Soybean — Mukhyamaina Points:
• Duration: 90–100 rojulu | Season: Kharif
• Best Soil: Black Cotton nela | Neeru: Rainfed (Thakkuva neeru)
• MSP 2025-26: ₹4,892/quintal
• Digubadi: 10–14 quintals/acre`,

    chilli: `Chilli (Mirchi) — Mukhyamaina Points:
• Duration: 120–150 rojulu | Season: Kharif mariyu Rabi
• Best Soil: Sandy Loam, Red Loam | Neeru: Moderate
• Market Price: ₹8,000–20,000/quintal
• Major Market: Guntur mandi`,

    tomato: `Tomato Cultivation — Mukhyamaina Points:
• Duration: 90–120 rojulu | Season: Rabi mariyu Kharif
• Best Soil: Manchiga drainage unna red loam leda sandy loam nela
• Irrigation: Drip irrigation dwara nela thema batti 2-3 rojulaki okasari neeru ivvandi. Neeru nilavakunda chusukondi.
• Fertilizers: Basal dose ga DAP mariyu Potash vadandi. Puvvulu vache time lo 19:19:19 mariyu Calcium Nitrate spray chesthe kaayalu gattiga, size baga vastayi.
• Digubadi: 150–250 quintals/acre`,

    soil: `Telangana Nela Swabhavam & Suitable Crops:
• Black Cotton Nela: Rice, cotton, maize, soybean ki chala manchidi. Thema ekkuva kaalam untundhi.
• Red Loamy Nela: Maize, groundnut, tomato, vegetables ki suitable. Drainage baguntundi.
• Sandy Loam Nela: Groundnut, chilli, tomato, turmeric ki perfect. Drainage baguntundi kani light irrigation regular ga kavali.
• Alluvial Nela: Rice mariyu maize ki super suitable.`,

    water: `Irrigation Options:
• Borewell: Rabi season lo maize, groundnut, tomato, vegetables ki vadachu
• Drip Irrigation: Chilli, tomato, turmeric ki best — 40-50% water save avuthundi
• Sprinklers: Groundnut mariyu maize ki manchidi
• Low water unna vallu Groundnut leda Soybean select cheskondi`,

    fertilizer: `Fertilizer Guidelines:
• Basal Dose: Vithanam vesetappudu DAP mariyu MOP vadandi
• Top Dressing: Urea ni 2–3 splits lo ivvandi (single heavy dose vadadhu)
• Micronutrients: Zinc sulphate mariyu Boron spray chesthe panta health baguntundi
• Organic Manure: FYM leda vermicompost matti lo mix chesthe soil condition baga peruguthundi
⚠️ Safety: Fertilizer spray chesetappudu gloves mariyu mask vadandi.`,

    pest: `Pest Management (IPM):
• Stem Borer: Rice mariyu maize lo pheromone traps vadandi
• Bollworm: Cotton lo Bt varieties vadandi
• Thrips / Whiteflies: Chilli mariyu tomato lo mundhu neem oil spray cheyandi
⚠️ Chemicals vadadaniki mundhu local Agriculture Extension Officer (AEO) salahalu theesukondi.`,

    market: `Agricultural Mandis:
• Warangal: Paddy, Maize, Cotton
• Nizamabad: Turmeric, Paddy, Maize
• Guntur: Chilli, Cotton
• Kurnool: Groundnut, Chilli`,

    msp: `MSP (Minimum Support Price) 2025-26:
• Rice: ₹2,320/quintal
• Maize: ₹2,225/quintal
• Groundnut: ₹6,783/quintal
• Soybean: ₹4,892/quintal
• Cotton: ₹7,121/quintal`,

    weather: `Farming Calendar:
• Kharif Season: June nunchi October varaku — Rice, Cotton, Maize, Groundnut, Soybean
• Rabi Season: November nunchi March varaku — Paddy, Groundnut, Maize, Vegetables`,
  },
};

// ─── Rule-Based Matching ──────────────────────────────────────────────────────
function findRuleBasedResponse(message, responseLang = 'en', conversationHistory = []) {
  const msg = message.toLowerCase();
  const isTe = responseLang === 'te';
  const isRomanTe = responseLang === 'te-Latn';

  // Greeting checks
  const greetings = [
    'hello', 'hi', 'namaste', 'namaskaram', 'hey',
    'నమస్తే', 'నమస్కారం', 'హలో', 'హాయ్',
    'namasthe', 'bagunnara', 'ela unnaru', 'yela unnaru'
  ];
  if (greetings.some(g => msg === g || msg.startsWith(g + ' ') || msg.endsWith(' ' + g))) {
    if (isTe) return RULES_TE.greeting;
    if (isRomanTe) return RULES_TELATN.greeting;
    return RULES.en.greeting;
  }

  const keyMap = [
    { keys: ['tomato', 'టమాటా', 'tamata', 'tamota'], topic: 'tomato' },
    { keys: ['rice', 'paddy', 'వరి', 'ధాన్యం', 'vari'], topic: 'rice' },
    { keys: ['maize', 'corn', 'మొక్కజొన్న', 'జొన్న', 'mokkajonna'], topic: 'maize' },
    { keys: ['cotton', 'పత్తి', 'kapas', 'patti'], topic: 'cotton' },
    { keys: ['groundnut', 'peanut', 'వేరుశనగ', 'వేరుశెనగ', 'verusanaga'], topic: 'groundnut' },
    { keys: ['turmeric', 'haldi', 'పసుపు', 'pasupu'], topic: 'turmeric' },
    { keys: ['soybean', 'soya', 'సోయాబీన్'], topic: 'soybean' },
    { keys: ['chilli', 'mirchi', 'మిరప', 'మిర్చి', 'pepper', 'mirapa'], topic: 'chilli' },
    { keys: ['soil', 'నేల', 'నేలలు', 'land type', 'మట్టి', 'nela', 'bhoomi', 'bhoomilo', 'swabhavam', 'sandy'], topic: 'soil' },
    { keys: ['irrigation', 'water', 'నీరు', 'నీటి', 'borewell', 'drip', 'canal', 'neeru', 'neeti', 'drainage'], topic: 'water' },
    { keys: ['fertilizer', 'fertiliser', 'ఎరువు', 'ఎరువులు', 'dap', 'urea', 'mop', 'manure', 'eruvu', 'eruvulu', 'npk', 'vadali', 'spray'], topic: 'fertilizer' },
    { keys: ['pest', 'pesticide', 'insect', 'పురుగు', 'పురుగులు', 'disease', 'worm', 'borer', 'వ్యాధి', 'తెగులు', 'purugu', 'thegulu'], topic: 'pest' },
    { keys: ['market', 'mandi', 'sell', 'ధర', 'మార్కెట్', 'price', 'dharalu'], topic: 'market' },
    { keys: ['msp', 'minimum support', 'government price', 'మద్దతు ధర', 'support price'], topic: 'msp' },
    { keys: ['weather', 'rain', 'rainfall', 'monsoon', 'వర్షం', 'season', 'kharif', 'rabi', 'ఖరీఫ్', 'రబీ', 'varsham'], topic: 'weather' },
  ];

  for (const { keys, topic } of keyMap) {
    if (keys.some(k => msg.includes(k))) {
      if (isTe && TE_TOPICS[topic]) return TE_TOPICS[topic];
      if (isRomanTe && RULES_TELATN.topics[topic]) return RULES_TELATN.topics[topic];
      if (RULES.en.topics[topic]) return RULES.en.topics[topic];
    }
  }

  if (isTe) return RULES_TE.fallback;
  if (isRomanTe) return RULES_TELATN.fallback;
  return RULES.en.fallback;
}

// ─── Main Export ──────────────────────────────────────────────────────────────
async function generateChatResponse(message, uiLanguage = 'en', conversationHistory = [], farmContext = null) {
  if (!message || !message.trim()) {
    return { response: 'Please enter a message.', source: 'rule-based', detectedLanguage: 'en', responseLanguage: 'en' };
  }

  const analysis = detectLanguageDetailed(message);
  const responseLanguage = determineResponseLanguage(message, uiLanguage);

  // 1. Try Gemini API first
  if (process.env.GEMINI_API_KEY) {
    try {
      const response = await callGeminiAPI(message, responseLanguage, conversationHistory, farmContext);
      if (response) {
        return {
          response,
          source: 'gemini',
          detectedLanguage: analysis.lang,
          responseLanguage,
        };
      }
    } catch (err) {
      const errMsg = err.response?.data?.error?.message || err.message;
      console.warn('[aiService] Gemini fallback to rule-based:', errMsg);
    }
  }

  // 2. Rule-based fallback matching responseLanguage
  const response = findRuleBasedResponse(message, responseLanguage, conversationHistory);
  return {
    response,
    source: 'rule-based',
    detectedLanguage: analysis.lang,
    responseLanguage,
  };
}

module.exports = {
  generateChatResponse,
  detectLanguage,
  detectLanguageDetailed,
  determineResponseLanguage,
  findRuleBasedResponse,
};
