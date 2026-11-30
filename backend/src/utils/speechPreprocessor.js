/**
 * PantaPariksha AI — Speech Preprocessor & Language Detection
 * 
 * Handles:
 * 1. Markdown cleaning for speech (without aggressive stripping).
 * 2. Roman Telugu (Telenglish) detection & language determination.
 * 3. Transliteration of Roman Telugu to Telugu script for TTS pronunciation.
 * 4. Number, measurement, currency and symbol normalization for natural speech.
 */

// ─── Roman Telugu to Telugu Script Dictionary ───────────────────────────────
const TELUGU_DICT = {
  // Pronouns, Persons, Address
  'meeru': 'మీరు', 'mee': 'మీ', 'meeku': 'మీకు', 'miku': 'మీకు',
  'nenu': 'నేను', 'naa': 'నా', 'naaku': 'నాకు', 'naku': 'నాకు', 'natho': 'నాతో',
  'manamu': 'మనము', 'manaki': 'మనకి', 'mana': 'మన',
  'tanu': 'తాను', 'atanu': 'అతను', 'aame': 'ఆమె',
  'vaallu': 'వాళ్ళు', 'vallu': 'వాళ్ళు', 'vaari': 'వారి',
  'anna': 'అన్న', 'thammudu': 'తమ్ముడు', 'raithu': 'రైతు', 'raitulu': 'రైతులు',
  'saar': 'సార్', 'sir': 'సార్', 'ayya': 'అయ్యా',

  // Land, Soil, Water, Crops
  'bhoomi': 'భూమి', 'bhoomilo': 'భూమిలో', 'bhoomiki': 'భూమికి', 'bhoomini': 'భూమిని',
  'nela': 'నేల', 'nelalo': 'నేలలో', 'nelaki': 'నేలకి', 'nelaku': 'నేలకు',
  'swabhavam': 'స్వభావం', 'swabhavanni': 'స్వభావాన్ని',
  'mariyu': 'మరియు', 'inka': 'ఇంకా', 'kuda': 'కూడా', 'kooda': 'కూడా',
  'neeru': 'నీరు', 'neeti': 'నీటి', 'neetini': 'నీటిని', 'neetiki': 'నీటికి', 'neetitho': 'నీటితో',
  'labhyatha': 'లభ్యత', 'labhyam': 'లభ్యం',
  'batti': 'బట్టి', 'patti': 'బట్టి',
  'panta': 'పంట', 'pantalu': 'పంటలు', 'pantanu': 'పంటను', 'pantaki': 'పంటకి', 'pantaku': 'పంటకు',
  'vithanam': 'విత్తనం', 'vithanalu': 'విత్తనాలు',
  'eruvu': 'ఎరువు', 'eruvulu': 'ఎరువులు', 'eruvula': 'ఎరువుల',
  'purugu': 'పురుగు', 'purugulu': 'పురుగులు',
  'thegulu': 'తెగులు', 'tegulu': 'తెగులు', 'tegullu': 'తెగుళ్ళు',
  'digubadi': 'దిగుబడి', 'dhara': 'ధర', 'dharalu': 'ధరలు',
  'labham': 'లాభం', 'nashtam': 'నష్టం',
  'ekaram': 'ఎకరం', 'ekaraalu': 'ఎకరాలు', 'ekaraalalo': 'ఎకరాలలో',
  'saagu': 'సాగు', 'kharchu': 'ఖర్చు', 'karchu': 'ఖర్చు',
  'thema': 'తేమ', 'thodu': 'తోడు', 'gadda': 'గడ్డ',

  // Common Verbs and Auxiliaries
  'enchukovali': 'ఎంచుకోవాలి', 'enchukondi': 'ఎంచుకోండి', 'enchukondi': 'ఎంచుకోండి',
  'ivvali': 'ఇవ్వాలి', 'ivvandi': 'ఇవ్వండి', 'ivvochu': 'ఇవ్వచ్చు', 'ivvacha': 'ఇవ్వచ్చా',
  'vadali': 'వాడాలి', 'vaadali': 'వాడాలి', 'vadandi': 'వాడండి', 'vaadandi': 'వాడండి', 'vadachu': 'వాడొచ్చు',
  'cheyali': 'చేయాలి', 'cheyyali': 'చేయాలి', 'cheyadam': 'చేయడం', 'cheyyadam': 'చేయడం',
  'cheppandi': 'చెప్పండి', 'cheppu': 'చెప్పు', 'chepparu': 'చెప్పారు',
  'alochinchandi': 'ఆలోచించండి', 'alochinchuko': 'ఆలోచించుకో',
  'chudandi': 'చూడండి', 'chudu': 'చూడు',
  'undhi': 'ఉంది', 'undi': 'ఉంది', 'unnadi': 'ఉన్నది', 'vundhi': 'ఉంది', 'vundi': 'ఉంది',
  'unna': 'ఉన్న', 'unnaayi': 'ఉన్నాయి', 'unnayi': 'ఉన్నాయి', 'unnai': 'ఉన్నాయి',
  'ledu': 'లేదు', 'ledhu': 'లేదు',
  'kavali': 'కావాలి', 'kaavali': 'కావాలి',
  'avuthundi': 'అవుతుంది', 'avutundi': 'అవుతుంది',
  'vastundi': 'వస్తుంది', 'vasthundi': 'వస్తుంది', 'vasthayi': 'వస్తాయి', 'vastayi': 'వస్తాయి',
  'untundhi': 'ఉంటుంది', 'untundi': 'ఉంటుంది', 'untayi': 'ఉంటాయి',
  'peruguthundi': 'పెరుగుతుంది', 'perugutundi': 'పెరుగుతుంది',
  'tagguthundi': 'తగ్గుతుంది', 'taggutundi': 'తగ్గుతుంది',
  'pettali': 'పెట్టాలి', 'veyali': 'వేయాలి', 'veyaali': 'వేయాలి', 'vesanu': 'వేశాను', 'vesthe': 'వేస్తే',
  'chesanu': 'చేశాను', 'chesava': 'చేశావా', 'chesukovali': 'చేసుకోవాలి', 'chesukondi': 'చేసుకోండి',
  'poyindi': 'పోయింది', 'pettuko': 'పెట్టుకో',

  // Questions & Conversational Connectors
  'entha': 'ఎంత', 'yentha': 'ఎంత',
  'emi': 'ఏమి', 'em': 'ఏం', 'enti': 'ఏంటి', 'yenti': 'ఏంటి',
  'ela': 'ఎలా', 'elaa': 'ఎలా', 'yela': 'ఎలా',
  'eppudu': 'ఎప్పుడు', 'yeppudu': 'ఎప్పుడు',
  'ekkada': 'ఎక్కడ', 'yekkada': 'ఎక్కడ',
  'enduku': 'ఎందుకు', 'yenduku': 'ఎందుకు', 'yendhuku': 'ఎందుకు',
  'ye': 'ఏ', 'edi': 'ఏది', 'edaina': 'ఏదైనా',
  'manchiga': 'మంచిగా', 'manchi': 'మంచి', 'bagundi': 'బాగుంది', 'baga': 'బాగా',
  'ekkuva': 'ఎక్కువ', 'thakkuva': 'తక్కువ', 'takkuva': 'తక్కువ',
  'mundhu': 'ముందు', 'tarvatha': 'తర్వాత', 'tharuvaatha': 'తర్వాత',
  'gurinchi': 'గురించి', 'kosam': 'కోసం',
  'chaala': 'చాలా', 'chala': 'చాలా', 'konchem': 'కొంచెం',
  'roju': 'రోజు', 'rojulu': 'రోజులు', 'rojulaki': 'రోజులకి', 'varam': 'వారం', 'nelalu': 'నెలలు',

  // English Agricultural Terms used in Roman Telugu
  'tomato': 'టమాటా', 'tomatoes': 'టమాటాలు',
  'acres': 'ఎకరాల', 'acre': 'ఎకరం',
  'drainage': 'డ్రైనేజీ',
  'paddy': 'వరి',
  'cultivation': 'సాగు',
  'fertilizer': 'ఫెర్టిలైజర్', 'fertilizers': 'ఫెర్టిలైజర్స్',
  'crop': 'పంట', 'crops': 'పంటలు',
  'soil': 'నేల',
  'water': 'నీరు',
  'seed': 'విత్తనం', 'seeds': 'విత్తనాలు',
  'spray': 'స్ప్రే',
  'urea': 'యూరియా',
  'dap': 'డి ఏ పి',
  'mop': 'ఎం ఓ పి',
  'npk': 'ఎన్ పి కె',
  'msp': 'ఎం ఎస్ పి',
  'market': 'మార్కెట్',
  'suitable': 'అనువైన',
  'condition': 'పరిస్థితి',
  'season': 'సీజన్',
  'organic': 'సేంద్రీయ',
  'manure': 'ఎరువు',
  'drip': 'డ్రిప్',
  'borewell': 'బోర్‌వెల్',
  'plant': 'మొక్క', 'plants': 'మొక్కలు',
  'black': 'నల్ల', 'cotton': 'పత్తి',
  'yield': 'దిగుబడి', 'loam': 'రేగడి', 'sandy': 'ఇసుక',
  'chilli': 'మిరప', 'mirchi': 'మిర్చి',
  'groundnut': 'వేరుశనగ', 'turmeric': 'పసుపు',
  'maize': 'మొక్కజొన్న', 'corn': 'మొక్కజొన్న',
  'subsidy': 'సబ్సిడీ', 'test': 'పరీక్ష'
};

// Vowel & Consonant maps for fallback phonetic transliteration
const VOWELS = {
  'aa': 'ా', 'a': '', 'ee': 'ీ', 'ii': 'ీ', 'i': 'ి',
  'oo': 'ూ', 'uu': 'ూ', 'u': 'ు', 'ea': 'ే', 'ai': 'ై',
  'e': 'ె', 'o': 'ొ', 'oa': 'ో', 'au': 'ౌ', 'ou': 'ౌ'
};

const INIT_VOWELS = {
  'aa': 'ఆ', 'a': 'అ', 'ee': 'ఈ', 'ii': 'ఈ', 'i': 'ఇ',
  'oo': 'ఊ', 'uu': 'ఊ', 'u': 'ఉ', 'ai': 'ఐ',
  'e': 'ఎ', 'o': 'ఒ', 'oa': 'ఓ', 'au': 'ఔ', 'ou': 'ఔ'
};

const CONSONANTS = [
  ['kh', 'ఖ'], ['k', 'క'], ['gh', 'ఘ'], ['g', 'గ'],
  ['chh', 'ఛ'], ['ch', 'చ'], ['jh', 'ఝ'], ['j', 'జ'],
  ['th', 'త'], ['t', 'ట'], ['dh', 'ధ'], ['d', 'డ'],
  ['ph', 'ఫ'], ['p', 'ప'], ['bh', 'భ'], ['b', 'బ'],
  ['shh', 'ష'], ['sh', 'శ'], ['s', 'స'], ['h', 'హ'],
  ['m', 'మ'], ['n', 'న'], ['y', 'య'], ['r', 'ర'],
  ['l', 'ల'], ['v', 'వ'], ['w', 'వ']
];

function phoneticWordFallback(word) {
  let w = word.toLowerCase();
  let res = '';
  let i = 0;
  let isStart = true;
  while (i < w.length) {
    if (isStart) {
      let matchedV = null;
      for (const v of ['aa', 'ee', 'ii', 'oo', 'uu', 'ai', 'oa', 'au', 'ou', 'a', 'i', 'u', 'e', 'o']) {
        if (w.startsWith(v, i)) {
          matchedV = v;
          break;
        }
      }
      if (matchedV) {
        res += INIT_VOWELS[matchedV] || matchedV;
        i += matchedV.length;
        isStart = false;
        continue;
      }
    }

    let matchedC = null;
    for (const [c, telC] of CONSONANTS) {
      if (w.startsWith(c, i)) {
        matchedC = [c, telC];
        break;
      }
    }

    if (matchedC) {
      res += matchedC[1];
      i += matchedC[0].length;
      isStart = false;

      let matchedV = null;
      for (const v of ['aa', 'ee', 'ii', 'oo', 'uu', 'ai', 'oa', 'au', 'ou', 'a', 'i', 'u', 'e', 'o']) {
        if (w.startsWith(v, i)) {
          matchedV = v;
          break;
        }
      }
      if (matchedV) {
        res += VOWELS[matchedV] !== undefined ? VOWELS[matchedV] : '';
        i += matchedV.length;
      } else {
        const nextIsC = CONSONANTS.some(([c]) => w.startsWith(c, i));
        if (nextIsC) res += '్';
      }
      continue;
    }

    res += w[i];
    i++;
  }
  return res;
}

/**
 * Transliterates Roman Telugu into Telugu script for the TTS voice.
 * Chat display remains Roman Telugu; this is used solely for the TTS audio synthesizer.
 */
function transliterateRomanTeluguToTelugu(text) {
  if (!text || !text.trim()) return '';

  return text.split(/(\s+|[.,?!;:()\[\]"])/).map(tok => {
    if (!tok || /^\s+$/.test(tok) || /^[.,?!;:()\[\]"]+$/.test(tok)) {
      return tok;
    }

    // Preserve numbers
    if (/^\d+(?:\.\d+)?$/.test(tok)) {
      return tok;
    }

    // Separate leading/trailing punctuation
    const match = tok.match(/^([^a-zA-Z]*)([a-zA-Z]+)([^a-zA-Z]*)$/);
    if (!match) return tok;

    const prefix = match[1];
    const word = match[2];
    const suffix = match[3];
    const lower = word.toLowerCase();

    // 1. Direct dictionary match
    if (TELUGU_DICT[lower]) {
      return prefix + TELUGU_DICT[lower] + suffix;
    }

    // 2. Check suffix matching (e.g. pantalo, nelalo, bhoomilo, pantaki)
    const suffixRules = [
      { end: 'lo', rep: 'లో' },
      { end: 'ki', rep: 'కి' },
      { end: 'ku', rep: 'కు' },
      { end: 'tho', rep: 'తో' },
      { end: 'to', rep: 'తో' },
      { end: 'ni', rep: 'ని' },
      { end: 'nu', rep: 'ను' },
      { end: 'ga', rep: 'గా' },
      { end: 'la', rep: 'లా' },
    ];

    for (const rule of suffixRules) {
      if (lower.endsWith(rule.end) && lower.length > rule.end.length + 2) {
        const stem = lower.slice(0, -rule.end.length);
        if (TELUGU_DICT[stem]) {
          return prefix + TELUGU_DICT[stem] + rule.rep + suffix;
        }
      }
    }

    // 3. Fallback to phonetic syllable conversion
    return prefix + phoneticWordFallback(word) + suffix;
  }).join('');
}

// ─── Language Detection ─────────────────────────────────────────────────────

const ROMAN_TELUGU_KEYWORDS = [
  'naa', 'naaku', 'naku', 'meeru', 'mee', 'meeku', 'miku', 'manaki', 'mana', 'nenu',
  'bhoomi', 'bhoomilo', 'bhoomiki', 'nela', 'nelalo', 'nelaki', 'nelaku',
  'neeru', 'neeti', 'neetini', 'neetiki', 'panta', 'pantalu', 'pantaki', 'pantaku', 'pantanu',
  'eruvu', 'eruvulu', 'vithanam', 'vithanalu', 'purugu', 'purugulu', 'digubadi',
  'dhara', 'dharalu', 'ekaram', 'ekaraalu', 'saagu', 'kharchu',
  'undhi', 'undi', 'vundhi', 'vundi', 'unnayi', 'unnai', 'unna', 'ledu', 'ledhu',
  'kavali', 'kaavali', 'ivvali', 'ivvandi', 'vadali', 'vaadali', 'vadandi',
  'cheyali', 'cheyyali', 'cheppandi', 'cheppu', 'alochinchandi', 'chudandi',
  'emi', 'enti', 'yenti', 'ela', 'elaa', 'yela', 'eppudu', 'yeppudu', 'ekkada', 'enduku', 'entha', 'yentha',
  'manchiga', 'manchi', 'bagundi', 'ekkuva', 'thakkuva', 'takkuva',
  'mundhu', 'tarvatha', 'gurinchi', 'kosam', 'chala', 'chaala', 'avuthundi', 'vastundi', 'untundi',
  'vesanu', 'chesanu', 'vesthe', 'peruguthundi', 'tagguthundi'
];

/**
 * Detailed detection of language and script:
 * Returns: { lang: 'te' | 'te-Latn' | 'en', hasTeluguScript, isRomanTelugu, explicitLanguage }
 */
function detectLanguageDetailed(text) {
  if (!text || !text.trim()) {
    return { lang: 'en', hasTeluguScript: false, isRomanTelugu: false, explicitLanguage: null };
  }

  const trimmed = text.trim();
  const lower = trimmed.toLowerCase();

  // Check explicit language instruction in user text
  let explicitLanguage = null;
  if (/\b(in\s+english|reply\s+in\s+english|respond\s+in\s+english|english\s+please|english\s+lo\s+cheppu|english\s+lo\s+cheppandi)\b/i.test(lower)) {
    explicitLanguage = 'en';
  } else if (/\b(in\s+telugu|reply\s+in\s+telugu|telugu\s+lo\s+cheppu|telugulo\s+cheppandi|telugu\s+please|తెలుగులో\s*చెప్పండి)\b/i.test(lower)) {
    explicitLanguage = 'te';
  } else if (/\b(telenglish|roman\s+telugu|tenglish)\b/i.test(lower)) {
    explicitLanguage = 'te-Latn';
  }

  // 1. Check Telugu Unicode characters
  const teluguChars = (trimmed.match(/[\u0C00-\u0C7F]/g) || []).length;
  const nonSpaceChars = trimmed.replace(/\s/g, '').length;
  const hasTeluguScript = teluguChars >= 2 || (nonSpaceChars > 0 && (teluguChars / nonSpaceChars) > 0.15);

  if (hasTeluguScript) {
    return {
      lang: 'te',
      hasTeluguScript: true,
      isRomanTelugu: false,
      explicitLanguage,
    };
  }

  // 2. Check Roman Telugu keywords in Latin letters
  const words = lower.split(/[^a-z]+/).filter(w => w.length > 1);
  let romanTeluguScore = 0;

  for (const w of words) {
    if (ROMAN_TELUGU_KEYWORDS.includes(w)) {
      romanTeluguScore += 2;
    } else if (
      w.endsWith('lo') || w.endsWith('ki') || w.endsWith('ku') ||
      w.endsWith('tho') || w.endsWith('to') || w.endsWith('ga') ||
      w.endsWith('ni') || w.endsWith('nu') || w.endsWith('batti')
    ) {
      romanTeluguScore += 1;
    }
  }

  const isRomanTelugu = romanTeluguScore >= 2 || (words.length <= 3 && romanTeluguScore >= 1);

  if (isRomanTelugu) {
    return {
      lang: 'te-Latn',
      hasTeluguScript: false,
      isRomanTelugu: true,
      explicitLanguage,
    };
  }

  return {
    lang: 'en',
    hasTeluguScript: false,
    isRomanTelugu: false,
    explicitLanguage,
  };
}

/**
 * Determine AI response language according to user requirements:
 * 1. English selected + English input → English ('en')
 * 2. English selected + Roman Telugu/Telenglish input → Roman Telugu ('te-Latn')
 * 3. English selected + Telugu-script input → Telugu script ('te')
 * 4. Telugu selected + Telugu-script input → Telugu script ('te')
 * 5. Telugu selected + English input → Telugu script ('te') (follows UI preference)
 * 6. Roman Telugu input → Roman Telugu ('te-Latn')
 * 7. Explicit user language request respected
 */
function determineResponseLanguage(userMessage, uiLanguage = 'en') {
  const analysis = detectLanguageDetailed(userMessage);

  // Explicit user override
  if (analysis.explicitLanguage) {
    return analysis.explicitLanguage;
  }

  const isUIEnglish = uiLanguage !== 'te';

  if (analysis.hasTeluguScript) {
    return 'te';
  }

  if (analysis.isRomanTelugu) {
    return 'te-Latn';
  }

  // Pure English input
  if (isUIEnglish) {
    return 'en';
  } else {
    // User explicitly selected Telugu in UI preference
    return 'te';
  }
}

// ─── Markdown Cleaning & Speech Preprocessing ──────────────────────────────

/**
 * Cleans text for speech output:
 * - Strips raw Markdown, hashtags, asterisks, bullet points, code syntax, URLs, emojis.
 * - Expands currency, units, percentages, ranges without losing meaning or numbers.
 * - Leaves chat bubble displayed text completely unaffected.
 */
function cleanMarkdownForSpeech(text, lang = 'en') {
  if (!text || !text.trim()) return '';

  let s = text;

  // Code blocks & inline code
  s = s.replace(/```[\s\S]*?```/g, '');
  s = s.replace(/`([^`]+)`/g, '$1');

  // Links [text](url) -> text
  s = s.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');

  // Currency & Unit normalization
  if (lang === 'te' || lang === 'te-Latn') {
    s = s.replace(/₹\s*(\d+(?:,\d+)*(?:\.\d+)?)/g, '$1 రూపాయలు');
    s = s.replace(/Rs\.?\s*(\d+(?:,\d+)*(?:\.\d+)?)/gi, '$1 రూపాయలు');
    s = s.replace(/(\d+)\s*%/g, '$1 శాతం');
    s = s.replace(/(\d+)\s*°\s*C/gi, '$1 డిగ్రీల సెల్సియస్');
    s = s.replace(/(\d+)\s*q\s*\/\s*acre/gi, '$1 క్వింటాళ్ళు ఒక ఎకరానికి');
    s = s.replace(/\/quintal/gi, ' క్వింటాల్ కి');
    s = s.replace(/\/q\b/gi, ' క్వింటాల్ కి');
    s = s.replace(/\/acre/gi, ' ఎకరానికి');
    s = s.replace(/(\d+)\s+acres\b/gi, '$1 ఎకరాల');
    s = s.replace(/(\d+)\s+acre\b/gi, '$1 ఎకరం');
    // Ranges like 24-28
    s = s.replace(/(\d+)\s*[-–]\s*(\d+)/g, '$1 నుండి $2');
  } else {
    s = s.replace(/₹\s*(\d+(?:,\d+)*(?:\.\d+)?)/g, '$1 rupees');
    s = s.replace(/Rs\.?\s*(\d+(?:,\d+)*(?:\.\d+)?)/gi, '$1 rupees');
    s = s.replace(/(\d+)\s*%/g, '$1 percent');
    s = s.replace(/(\d+)\s*°\s*C/gi, '$1 degrees Celsius');
    s = s.replace(/(\d+)\s*q\s*\/\s*acre/gi, '$1 quintals per acre');
    s = s.replace(/\/quintal/gi, ' per quintal');
    s = s.replace(/\/q\b/gi, ' per quintal');
    s = s.replace(/\/acre/gi, ' per acre');
    // Ranges like 24-28
    s = s.replace(/(\d+)\s*[-–]\s*(\d+)/g, '$1 to $2');
  }

  // Handle fertilizer ratios like 19:19:19 or 10-26-26
  s = s.replace(/(\d+):(\d+):(\d+)/g, '$1 $2 $3');
  s = s.replace(/(\d+)-(\d+)-(\d+)/g, '$1 $2 $3');

  // Headings
  s = s.replace(/^#{1,6}\s+/gm, '');

  // Bullet points and numbered list markers
  s = s.replace(/^[\*\-\+•]\s+/gm, '');
  s = s.replace(/^\d+\.\s+/gm, '');

  // Bold / Italic / Strike
  s = s.replace(/\*\*([^*]+)\*\*/g, '$1');
  s = s.replace(/\*([^*]+)\*/g, '$1');
  s = s.replace(/__([^_]+)__/g, '$1');
  s = s.replace(/_([^_]+)_/g, '$1');
  s = s.replace(/~~([^~]+)~~/g, '$1');

  // Blockquotes and horizontal rules
  s = s.replace(/^>\s+/gm, '');
  s = s.replace(/^[\-\*_]{3,}\s*$/gm, '');

  // Acronyms with spaces so speech engines speak individual letters naturally
  s = s.replace(/\bMSP\b/g, 'M S P');
  s = s.replace(/\bDAP\b/g, 'D A P');
  s = s.replace(/\bNPK\b/g, 'N P K');
  s = s.replace(/\bAEO\b/g, 'A E O');
  s = s.replace(/\bpH\b/g, 'p H');

  // Remove stray markdown symbols and emojis
  s = s.replace(/[#\*_~|<>]/g, ' ');
  s = s.replace(/[\u{1F300}-\u{1F6FF}\u{1F900}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, '');

  // Normalize commas in numbers (2,320 -> 2320)
  s = s.replace(/(\d+),(\d+)/g, '$1$2');

  // Collapse whitespace
  s = s.replace(/\s+/g, ' ').trim();

  return s;
}

/**
 * Prepares text for speech output:
 * Returns: { speechText, ttsLanguage, isRomanTelugu }
 */
function prepareTextForSpeech(text, langHint = null) {
  if (!text || !text.trim()) {
    return { speechText: '', ttsLanguage: 'en', isRomanTelugu: false };
  }

  const analysis = detectLanguageDetailed(text);
  const effectiveLang = langHint || analysis.lang;

  if (effectiveLang === 'te-Latn' || analysis.isRomanTelugu) {
    // 1. Clean markdown and expand measurements
    const cleaned = cleanMarkdownForSpeech(text, 'te-Latn');
    // 2. Transliterate Roman Telugu into Telugu script for the Telugu TTS engine
    const transliterated = transliterateRomanTeluguToTelugu(cleaned);
    return {
      speechText: transliterated,
      ttsLanguage: 'te',
      isRomanTelugu: true,
    };
  }

  if (effectiveLang === 'te' || analysis.hasTeluguScript) {
    const cleaned = cleanMarkdownForSpeech(text, 'te');
    return {
      speechText: cleaned,
      ttsLanguage: 'te',
      isRomanTelugu: false,
    };
  }

  // English
  const cleaned = cleanMarkdownForSpeech(text, 'en');
  return {
    speechText: cleaned,
    ttsLanguage: 'en',
    isRomanTelugu: false,
  };
}

module.exports = {
  TELUGU_DICT,
  detectLanguageDetailed,
  determineResponseLanguage,
  cleanMarkdownForSpeech,
  transliterateRomanTeluguToTelugu,
  prepareTextForSpeech,
};
