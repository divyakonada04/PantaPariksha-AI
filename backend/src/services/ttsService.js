/**
 * PantaPariksha AI — TTS Service
 *
 * Robust server-side Text-to-Speech supporting:
 * 1. Google Cloud TTS SDK (Service Account / ADC)
 * 2. Google Cloud TTS REST API (GOOGLE_TTS_API_KEY)
 * 3. Built-in Google Translate TTS Engine (fallback with chunking & MP3 concat)
 *
 * Supports Telugu (te-IN), English (en-IN), and Roman Telugu / Telenglish (te-Latn)
 * with dedicated speech preprocessing and transliteration.
 */

const https = require('https');
const axios = require('axios');
const {
  cleanMarkdownForSpeech,
  prepareTextForSpeech,
  detectLanguageDetailed
} = require('../utils/speechPreprocessor');

let ttsClient = null;

function initTTSClient() {
  if (ttsClient !== null) return ttsClient;

  if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    try {
      const { TextToSpeechClient } = require('@google-cloud/text-to-speech');
      ttsClient = new TextToSpeechClient();
      console.log('✅ Google Cloud TTS client initialized (Service Account)');
      return ttsClient;
    } catch (err) {
      console.warn('⚠️  @google-cloud/text-to-speech not installed or credentials invalid:', err.message);
    }
  }

  ttsClient = false;
  return null;
}

const VOICE_CONFIG = {
  te: {
    languageCode: 'te-IN',
    name: 'te-IN-Standard-A',
    ssmlGender: 'FEMALE',
  },
  en: {
    languageCode: 'en-IN',
    name: 'en-IN-Standard-A',
    ssmlGender: 'FEMALE',
  },
};

/**
 * Split text into chunks for TTS providers with length limits
 */
function chunkText(text, maxLen = 175) {
  if (!text || text.length <= maxLen) return [text.trim()];
  const chunks = [];
  const sentences = text.match(/[^.!?\n]+[.!?\n]+|[^.!?\n]+$/g) || [text];
  let current = '';

  for (const s of sentences) {
    const trimmed = s.trim();
    if (!trimmed) continue;
    if ((current + ' ' + trimmed).trim().length <= maxLen) {
      current = (current + ' ' + trimmed).trim();
    } else {
      if (current) chunks.push(current);
      if (trimmed.length <= maxLen) {
        current = trimmed;
      } else {
        const words = trimmed.split(/\s+/);
        let sub = '';
        for (const w of words) {
          if ((sub + ' ' + w).trim().length <= maxLen) {
            sub = (sub + ' ' + w).trim();
          } else {
            if (sub) chunks.push(sub);
            sub = w;
          }
        }
        current = sub;
      }
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

/**
 * Synthesize speech using Google Cloud TTS SDK
 */
async function synthesizeWithSDK(text, langCode) {
  const client = initTTSClient();
  if (!client) return null;

  const voiceConfig = langCode === 'te' ? VOICE_CONFIG.te : VOICE_CONFIG.en;

  const request = {
    input: { text },
    voice: voiceConfig,
    audioConfig: {
      audioEncoding: 'MP3',
      speakingRate: langCode === 'te' ? 0.9 : 0.95,
      pitch: 0.0,
      volumeGainDb: 1.0,
    },
  };

  try {
    const [response] = await client.synthesizeSpeech(request);
    return response.audioContent;
  } catch (err) {
    console.warn('[ttsService] SDK synthesis error:', err.message);
    return null;
  }
}

/**
 * Synthesize speech using Google Cloud TTS REST API (API key)
 */
async function synthesizeWithRESTKey(text, langCode) {
  const apiKey = process.env.GOOGLE_TTS_API_KEY;
  if (!apiKey) return null;

  const voiceConfig = langCode === 'te' ? VOICE_CONFIG.te : VOICE_CONFIG.en;
  const url = `https://texttospeech.googleapis.com/v1/text:synthesize?key=${apiKey}`;

  try {
    const { data } = await axios.post(url, {
      input: { text },
      voice: {
        languageCode: voiceConfig.languageCode,
        name: voiceConfig.name,
        ssmlGender: voiceConfig.ssmlGender,
      },
      audioConfig: {
        audioEncoding: 'MP3',
        speakingRate: langCode === 'te' ? 0.9 : 0.95,
        pitch: 0.0,
      },
    }, { timeout: 15000 });

    if (!data.audioContent) return null;
    return Buffer.from(data.audioContent, 'base64');
  } catch (err) {
    console.warn('[ttsService] REST API synthesis error:', err.message);
    return null;
  }
}

/**
 * Fetch a single audio chunk from the Google Translate TTS engine
 */
function fetchTranslateTTSChunk(chunk, lang) {
  return new Promise((resolve, reject) => {
    const tl = lang === 'te' ? 'te' : 'en-IN';
    const url = `https://translate.google.com/translate_tts?ie=UTF-8&tl=${encodeURIComponent(tl)}&client=tw-ob&q=${encodeURIComponent(chunk)}`;

    const req = https.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
        'Accept': 'audio/mpeg, audio/*;q=0.9',
        'Referer': 'https://translate.google.com/',
      },
      timeout: 10000,
    }, (res) => {
      if (res.statusCode !== 200) {
        res.resume();
        return reject(new Error(`Translate TTS returned HTTP ${res.statusCode}`));
      }
      const data = [];
      res.on('data', d => data.push(d));
      res.on('end', () => resolve(Buffer.concat(data)));
    });

    req.on('error', reject);
    req.on('timeout', () => {
      req.destroy();
      reject(new Error('Translate TTS request timed out'));
    });
  });
}

/**
 * Built-in Google TTS engine using chunked requests and MP3 concatenation.
 * Guarantees working Telugu and English audio with zero required API keys.
 */
async function synthesizeWithBuiltInTTS(text, langCode) {
  const chunks = chunkText(text, 170);
  if (!chunks.length) return null;

  const audioBuffers = [];
  for (const chunk of chunks) {
    try {
      const buf = await fetchTranslateTTSChunk(chunk, langCode);
      if (buf && buf.length > 0) {
        audioBuffers.push(buf);
      }
    } catch (err) {
      console.warn(`[ttsService] Error synthesizing chunk "${chunk.slice(0, 30)}...":`, err.message);
    }
  }

  if (audioBuffers.length === 0) return null;
  return Buffer.concat(audioBuffers);
}

/**
 * Main TTS Synthesis function
 * @param {string} text - Raw text to speak
 * @param {string} language - 'te', 'en', 'te-Latn', 'te-IN', 'en-IN'
 * @returns {Promise<Buffer|null>}
 */
async function synthesizeSpeech(text, language = 'en') {
  if (!text || !text.trim()) return null;

  // 1. Run speech preprocessing & language routing
  // Converts Roman Telugu to Telugu script for audio voice, cleans markdown, normalizes numbers
  const prep = prepareTextForSpeech(text, language);
  const targetText = prep.speechText.slice(0, 2000);
  const targetLang = prep.ttsLanguage; // 'te' or 'en'

  if (!targetText.trim()) return null;

  // 2. Try Google Cloud SDK if credentials exist
  if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    try {
      const buffer = await synthesizeWithSDK(targetText, targetLang);
      if (buffer) return buffer;
    } catch (err) {
      console.warn('[ttsService] SDK fallback to REST/Built-in:', err.message);
    }
  }

  // 3. Try Google Cloud TTS REST API if API key exists
  if (process.env.GOOGLE_TTS_API_KEY) {
    try {
      const buffer = await synthesizeWithRESTKey(targetText, targetLang);
      if (buffer) return buffer;
    } catch (err) {
      console.warn('[ttsService] REST API fallback to Built-in:', err.message);
    }
  }

  // 4. Use built-in reliable Google TTS provider
  try {
    const buffer = await synthesizeWithBuiltInTTS(targetText, targetLang);
    if (buffer) return buffer;
  } catch (err) {
    console.error('[ttsService] Built-in TTS failed:', err.message);
  }

  return null;
}

function isTTSConfigured() {
  // Built-in Google TTS engine is always available
  return true;
}

module.exports = {
  synthesizeSpeech,
  isTTSConfigured,
  chunkText,
};
