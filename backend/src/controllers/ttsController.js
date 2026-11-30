const { synthesizeSpeech } = require('../services/ttsService');
const { detectLanguageDetailed } = require('../utils/speechPreprocessor');

// POST /api/tts
const textToSpeech = async (req, res, next) => {
  try {
    const { text, language } = req.body;

    if (!text || !text.trim()) {
      return res.status(400).json({ success: false, message: 'text is required.' });
    }

    const detected = detectLanguageDetailed(text);
    const effectiveLang = language || detected.lang;

    const audioBuffer = await synthesizeSpeech(text, effectiveLang);

    if (!audioBuffer) {
      return res.status(503).json({
        success: false,
        message: 'TTS synthesis failed.',
        useBrowserTTS: true,
      });
    }

    res.set({
      'Content-Type': 'audio/mpeg',
      'Content-Length': audioBuffer.length,
      'Cache-Control': 'no-cache',
      'X-Detected-Language': detected.lang,
    });

    res.send(audioBuffer);
  } catch (err) {
    next(err);
  }
};

module.exports = { textToSpeech };
