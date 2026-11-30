/**
 * Voice Controller
 * POST /api/voice/synthesize — Server-side TTS (te-IN / en-IN / te-Latn)
 * POST /api/voice/transcribe — Server-side STT
 */
const { synthesizeSpeech, isTTSConfigured } = require('../services/ttsService');
const { detectLanguageDetailed } = require('../utils/speechPreprocessor');

// POST /api/voice/synthesize
const synthesize = async (req, res, next) => {
  try {
    const { text, language } = req.body;

    if (!text || !text.trim()) {
      return res.status(400).json({ success: false, message: 'text is required.' });
    }

    const detected = detectLanguageDetailed(text);
    // Prefer explicit language requested, or detected language
    const effectiveLang = language || detected.lang;

    const audioBuffer = await synthesizeSpeech(text, effectiveLang);

    if (!audioBuffer) {
      return res.status(503).json({
        success: false,
        message: 'TTS synthesis failed.',
        useBrowserTTS: true,
        detectedLanguage: detected.lang,
      });
    }

    res.set({
      'Content-Type': 'audio/mpeg',
      'Content-Length': audioBuffer.length,
      'Cache-Control': 'no-store',
      'X-Detected-Language': detected.lang,
      'X-Speech-Language': effectiveLang === 'te' || effectiveLang === 'te-Latn' ? 'te' : 'en',
    });

    res.send(audioBuffer);
  } catch (err) {
    next(err);
  }
};

// POST /api/voice/transcribe
const transcribe = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Audio file required. Send as multipart/form-data with field name "audio".',
        useBrowserSTT: true,
      });
    }

    const language = req.body.language || 'en';
    const detectedFile = req.file;

    if (!process.env.GOOGLE_STT_API_KEY && !process.env.GOOGLE_APPLICATION_CREDENTIALS) {
      return res.status(503).json({
        success: false,
        message: 'Server-side STT not configured. Browser SpeechRecognition is being used instead.',
        useBrowserSTT: true,
        language,
      });
    }

    const axios = require('axios');
    const audioContent = detectedFile.buffer.toString('base64');
    const languageCode = language === 'te' ? 'te-IN' : 'en-IN';

    const sttUrl = `https://speech.googleapis.com/v1/speech:recognize?key=${process.env.GOOGLE_STT_API_KEY}`;
    const { data } = await axios.post(sttUrl, {
      config: {
        encoding: 'WEBM_OPUS',
        sampleRateHertz: 48000,
        languageCode,
        alternativeLanguageCodes: ['te-IN', 'en-IN'],
        enableAutomaticPunctuation: true,
      },
      audio: { content: audioContent },
    }, { timeout: 20000 });

    const transcript = data?.results?.[0]?.alternatives?.[0]?.transcript || '';
    const confidence = data?.results?.[0]?.alternatives?.[0]?.confidence || 0;

    res.json({
      success: true,
      data: {
        transcript,
        confidence,
        language: languageCode,
      },
    });
  } catch (err) {
    console.error('[voiceController] STT error:', err.message);
    res.status(500).json({
      success: false,
      message: 'Speech-to-text processing failed.',
      useBrowserSTT: true,
      error: err.message,
    });
  }
};

module.exports = { synthesize, transcribe };
