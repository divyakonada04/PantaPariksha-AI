const ChatHistory = require('../models/ChatHistory');
const { generateChatResponse } = require('../services/aiService');
const Farm = require('../models/Farm');
const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');

// POST /api/chat
const chat = async (req, res, next) => {
  try {
    const { message, language = 'en', sessionId, conversationHistory, farmContext } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({ success: false, message: 'Message is required.' });
    }

    const sid = sessionId || uuidv4();
    const isDbConnected = mongoose.connection.readyState === 1;

    // Load conversation history from DB (merge with client-sent history for context)
    let session = null;
    if (isDbConnected) {
      session = await ChatHistory.findOne({ sessionId: sid }).catch(() => null);
      if (!session) {
        session = new ChatHistory({ sessionId: sid, language });
      }
    }

    // Build history for AI: DB history takes priority, supplement with client-sent if DB is empty
    let historyForAI = (session && session.messages) ? session.messages.slice(-12) : [];
    if (historyForAI.length === 0 && Array.isArray(conversationHistory) && conversationHistory.length > 0) {
      // Client sends { sender, text } OR { role, content } — normalize both
      historyForAI = conversationHistory.slice(-12).map(m => ({
        role: (m.role === 'user' || m.sender === 'user') ? 'user' : 'assistant',
        content: m.content || m.text || '',
      })).filter(m => m.content.trim());
    } else if (historyForAI.length === 0 && Array.isArray(conversationHistory)) {
      historyForAI = [];
    }

    // Get farm context for personalized responses
    let resolvedFarmContext = farmContext;
    if (!resolvedFarmContext) {
      try {
        const farm = await Farm.getSingleton();
        resolvedFarmContext = farm ? {
          farmerName: farm.farmerName,
          totalAcres: farm.totalAcres,
          location: farm.location || farm.village || farm.district,
          soilType: farm.soilType,
          irrigationType: farm.irrigationType,
          waterAvailability: farm.waterAvailability,
        } : null;
      } catch (e) {
        resolvedFarmContext = null;
      }
    }

    // If Gemini API key is missing, respond with guidance and skip AI call
    if (!process.env.GEMINI_API_KEY) {
      const warningMsg = 'Gemini API key is not set. Please add GEMINI_API_KEY to the backend .env file.';
      console.warn('[chatController] ' + warningMsg);
      // Persist only the user message
      try {
        session.messages.push({ role: 'user', content: message.trim(), language });
        await session.save();
      } catch (dbErr) {
        console.warn('[chatController] DB save failed (continuing):', dbErr.message);
      }
      return res.json({
        success: true,
        data: {
          sessionId: sid,
          response: warningMsg,
          source: 'error',
          language: language,
          detectedLanguage: language,
        },
      });
    }
    // Generate AI response
    const { response, source, detectedLanguage, responseLanguage } = await generateChatResponse(
      message.trim(),
      language,
      historyForAI,
      resolvedFarmContext
    );

    const effectiveResponseLang = responseLanguage || detectedLanguage || language;

    // Persist messages to DB if database is connected
    if (isDbConnected && session) {
      try {
        session.messages.push({ role: 'user', content: message.trim(), language: detectedLanguage || language });
        session.messages.push({ role: 'assistant', content: response, language: effectiveResponseLang });
        if (session.messages.length > 50) {
          session.messages = session.messages.slice(-50);
        }
        session.language = language;
        await session.save();
      } catch (dbErr) {
        console.warn('[chatController] DB save failed (continuing):', dbErr.message);
      }
    }

    res.json({
      success: true,
      data: {
        sessionId: sid,
        response,
        source,
        language: effectiveResponseLang,
        detectedLanguage,
        responseLanguage: effectiveResponseLang,
      },
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/chat/history?sessionId=xxx
const getChatHistory = async (req, res, next) => {
  try {
    const { sessionId } = req.query;
    if (!sessionId) return res.status(400).json({ success: false, message: 'sessionId required.' });
    const session = await ChatHistory.findOne({ sessionId }).catch(() => null);
    res.json({ success: true, data: session ? session.messages : [] });
  } catch (err) { next(err); }
};

// DELETE /api/chat/history?sessionId=xxx
const clearChatHistory = async (req, res, next) => {
  try {
    const { sessionId } = req.query;
    if (sessionId) {
      await ChatHistory.findOneAndDelete({ sessionId }).catch(() => {});
    }
    res.json({ success: true, message: 'Chat history cleared.' });
  } catch (err) { next(err); }
};

module.exports = { chat, getChatHistory, clearChatHistory };
