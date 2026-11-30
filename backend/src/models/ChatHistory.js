const mongoose = require('mongoose');

const MessageSchema = new mongoose.Schema(
  {
    role: { type: String, enum: ['user', 'assistant'], required: true },
    content: { type: String, required: true },
    language: { type: String, enum: ['en', 'te', 'te-Latn', 'mixed'], default: 'en' },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const ChatHistorySchema = new mongoose.Schema(
  {
    sessionId: { type: String, required: true, unique: true },
    language: { type: String, enum: ['en', 'te', 'te-Latn', 'mixed'], default: 'en' },
    messages: [MessageSchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model('ChatHistory', ChatHistorySchema);
