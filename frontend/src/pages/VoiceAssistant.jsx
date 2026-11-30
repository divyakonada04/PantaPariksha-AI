import { useState, useEffect, useRef, useCallback } from "react";
import {
  Mic, MicOff, Send, Volume2, VolumeX, Sparkles, ArrowRight,
  CheckCircle, HelpCircle, RefreshCw, User, Bot,
  AlertTriangle, Scale, X, Radio, RotateCcw, Loader,
  Wifi, WifiOff,
} from "lucide-react";

import PageHeader from "../components/PageHeader";
import { CROPS } from "../utils/cropData";
import { calculateCropMetrics, formatCurrency, checkCropSuitability } from "../utils/calculations";
import { useFarmWorkflow } from "../context/useFarmWorkflow";
import { sendChatMessage, requestServerTTS, checkBackendHealth } from "../api/voiceApi";
import { prepareTextForSpeech, detectLanguageDetailed } from "../utils/speechPreprocessor";

// ─── Initial messages ─────────────────────────────────────────────────────────
const INITIAL_EN = [{
  id: "init-en",
  sender: "bot",
  text: "Namaste! I'm PantaPariksha Sahayak, your AI-powered agricultural assistant for Telangana and Andhra Pradesh.\n\nYou can ask me anything about:\n• Crop selection for your soil and water conditions\n• Investment planning and break-even analysis\n• Pest management and fertilizer guidance\n• Market prices and MSP\n• Stress-testing your crop plan\n\nSpeak or type in Telugu or English — I'll respond in the same language.",
  timestamp: "Just now",
  source: "local",
}];

const INITIAL_TE = [{
  id: "init-te",
  sender: "bot",
  text: "నమస్కారం! నేను పంటపరీక్ష సహాయక్, తెలంగాణ మరియు ఆంధ్రప్రదేశ్ రైతులకు AI-శక్తితో వ్యవసాయ సహాయం చేయడానికి వచ్చాను.\n\nమీరు నన్ను ఏమైనా అడగవచ్చు:\n• మీ నేల మరియు నీటి పరిస్థితులకు అనువైన పంట ఎంపిక\n• పెట్టుబడి ప్రణాళిక మరియు బ్రేక్-ఈవెన్ విశ్లేషణ\n• పురుగు నివారణ మరియు ఎరువుల సలహా\n• మార్కెట్ ధరలు మరియు MSP\n• మీ పంట ప్రణాళికను స్ట్రెస్-టెస్ట్ చేయడం\n\nతెలుగు లేదా ఇంగ్లీషులో మాట్లాడండి లేదా టైప్ చేయండి.",
  timestamp: "ఇప్పుడే",
  source: "local",
}];

// ─── Helpers ──────────────────────────────────────────────────────────────────
function parseAcreage(text) {
  if (!text) return null;
  const numMatch = text.match(/(\d+(\.\d+)?)/);
  if (numMatch) return parseFloat(numMatch[1]);
  const wordMap = { ఒక: 1, ఒకటి: 1, రెండు: 2, మూడు: 3, నాలుగు: 4, ఐదు: 5, ఆరు: 6, ఏడు: 7, ఎనిమిది: 8, తొమ్మిది: 9, పది: 10, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
  for (const [word, val] of Object.entries(wordMap)) {
    if (text.includes(word) || new RegExp(`\\b${word}\\b`, "i").test(text)) return val;
  }
  return null;
}

function matchCropFromText(text) {
  const q = text.toLowerCase();
  return CROPS.find(c => {
    if (q.includes(c.id)) return true;
    if (q.includes(c.name.toLowerCase())) return true;
    if (c.nameTe && q.includes(c.nameTe.toLowerCase())) return true;
    if (c.id === "rice" && (q.includes("paddy") || q.includes("వరి") || q.includes("ధాన్యం"))) return true;
    if (c.id === "cotton" && (q.includes("పత్తి") || q.includes("kapas"))) return true;
    if (c.id === "chilli" && (q.includes("మిరప") || q.includes("mirchi") || q.includes("మిర్చి"))) return true;
    if (c.id === "groundnut" && (q.includes("వేరుశనగ") || q.includes("వేరుశెనగ") || q.includes("peanut") || q.includes("ground nut"))) return true;
    if (c.id === "maize" && (q.includes("మొక్కజొన్న") || q.includes("corn") || q.includes("జొన్న"))) return true;
    return false;
  });
}

function formatTimer(sec) {
  return `${Math.floor(sec / 60).toString().padStart(2, "0")}:${(sec % 60).toString().padStart(2, "0")}`;
}

export default function VoiceAssistant({ t, language, setActivePage }) {
  const va = t.voice;
  const isTelugu = language === "te";
  const { farmProfile, updateCropPlan } = useFarmWorkflow();

  // ─── State ───────────────────────────────────────────────────────────────────
  const [conversation, setConversation] = useState(() => isTelugu ? INITIAL_TE : INITIAL_EN);
  const [inputText, setInputText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [audioStatus, setAudioStatus] = useState("idle"); // idle | generating | playing | blocked | error
  const [pendingAudioUrl, setPendingAudioUrl] = useState(null); // Blob URL when autoplay blocked
  const [pendingAudioText, setPendingAudioText] = useState(null); // Text for browser TTS retry
  const [ttsNotice, setTtsNotice] = useState(null);
  const [micError, setMicError] = useState(null);
  const [pendingProposal, setPendingProposal] = useState(null);
  const [sessionId] = useState(() => `session-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  const [backendStatus, setBackendStatus] = useState(null); // null=unknown, true=online, false=offline
  const [serverTTSAvailable, setServerTTSAvailable] = useState(null); // null=unknown

  // ─── Refs ────────────────────────────────────────────────────────────────────
  const recognitionRef = useRef(null);
  const accumulatedTranscriptRef = useRef("");
  const interimTranscriptRef = useRef("");
  const timerIntervalRef = useRef(null);
  const chatBottomRef = useRef(null);
  const shouldProcessOnEndRef = useRef(true);
  const hasProcessedRecordingRef = useRef(false);
  const audioRef = useRef(null); // For <audio> element playback of server TTS
  const audioContextRef = useRef(null);

  // ─── Backend health check on mount ───────────────────────────────────────────
  useEffect(() => {
    checkBackendHealth().then(health => {
      setBackendStatus(!!health);
      if (health) {
        setServerTTSAvailable(true);
      }
    });
  }, []);

  // ─── Browser voice helpers ────────────────────────────────────────────────────
  const getBestVoice = useCallback((targetIsTelugu) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
    const available = window.speechSynthesis.getVoices() || [];
    if (!available.length) return null;
    if (targetIsTelugu) {
      return available.find(v =>
        v.lang?.toLowerCase().startsWith("te") || v.name?.toLowerCase().includes("telugu")
      ) || null;
    }
    return available.find(v => v.lang?.toLowerCase() === "en-in" || v.lang?.toLowerCase() === "en_in")
      || available.find(v => v.lang?.toLowerCase().startsWith("en"))
      || available[0] || null;
  }, []);

  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    const refresh = () => window.speechSynthesis.getVoices();
    refresh();
    window.speechSynthesis.addEventListener("voiceschanged", refresh);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", refresh);
      try { window.speechSynthesis.cancel(); } catch {}
    };
  }, []);

  useEffect(() => {
    if ("speechSynthesis" in window) {
      try { window.speechSynthesis.cancel(); } catch {}
    }
    if (audioRef.current) {
      try { audioRef.current.pause(); audioRef.current.src = ""; } catch {}
    }
    setIsSpeaking(false);
  }, [language]);

  // ─── Stop all audio ────────────────────────────────────────────────────────────
  const stopSpeaking = useCallback(() => {
    if ("speechSynthesis" in window) {
      try { window.speechSynthesis.cancel(); } catch {}
    }
    if (audioRef.current) {
      try { audioRef.current.pause(); audioRef.current.currentTime = 0; } catch {}
    }
    // Revoke any pending blob URL
    if (pendingAudioUrl) {
      try { URL.revokeObjectURL(pendingAudioUrl); } catch {}
    }
    setIsSpeaking(false);
    setAudioStatus("idle");
    setPendingAudioUrl(null);
    setPendingAudioText(null);
  }, [pendingAudioUrl]);

  // ─── Browser TTS fallback ─────────────────────────────────────────────────────
  const speakWithBrowser = useCallback((text, langCode = "en-IN") => {
    if (!text || !("speechSynthesis" in window)) return;
    stopSpeaking();
    setTtsNotice(null);

    const isTe = langCode.toLowerCase().startsWith("te");
    const targetVoice = getBestVoice(isTe);
    if (isTe && !targetVoice) {
      setTtsNotice(isTelugu
        ? "ఈ బ్రౌజర్‌లో తెలుగు వాయిస్ లభ్యం కాలేదు. సర్వర్ TTS అందుబాటులో లేదు. దయచేసి సమాధానం చదవండి."
        : "Telugu browser voice is unavailable. Start backend server for Telugu audio playback.");
      return;
    }

    try {
      const utterance = new SpeechSynthesisUtterance(text);
      if (targetVoice) {
        utterance.voice = targetVoice;
        utterance.lang = targetVoice.lang || (isTe ? "te-IN" : "en-IN");
      } else {
        utterance.lang = isTe ? "te-IN" : "en-IN";
      }
      utterance.rate = isTe ? 0.88 : 0.95;
      utterance.pitch = 1.0;
      utterance.onstart = () => { setIsSpeaking(true); setAudioStatus("playing"); };
      utterance.onend = () => { setIsSpeaking(false); setAudioStatus("idle"); };
      utterance.onerror = (e) => {
        if (e.error !== "canceled" && e.error !== "interrupted") {
          console.warn("Browser TTS error:", e.error);
        }
        setIsSpeaking(false);
        setAudioStatus("idle");
      };
      window.speechSynthesis.speak(utterance);
    } catch (err) {
      console.warn("Browser TTS exception:", err);
      setIsSpeaking(false);
      setAudioStatus("idle");
    }
  }, [getBestVoice, isTelugu, stopSpeaking]);

  // ─── Server TTS → audio element playback ─────────────────────────────────────
  const speakWithServerTTS = useCallback(async (speechText, lang = "en") => {
    stopSpeaking();
    setTtsNotice(null);
    setAudioStatus("generating");

    try {
      const { audioBuffer, useBrowserTTS } = await requestServerTTS(speechText, lang);

      if (useBrowserTTS || !audioBuffer || audioBuffer.byteLength === 0) {
        setAudioStatus("idle");
        if (lang === "te" || lang === "te-Latn") {
          setTtsNotice(isTelugu
            ? "ఈ బ్రౌజర్‌లో తెలుగు వాయిస్ లభ్యం కాలేదు. సర్వర్ TTS అనుసంధానం కాలేదు. దయచేసి సమాధానం చదవండి."
            : "Telugu audio requires the backend server. Server TTS is currently unavailable.");
          return;
        }
        speakWithBrowser(speechText, "en-IN");
        return;
      }

      setServerTTSAvailable(true);

      if (pendingAudioUrl) {
        try { URL.revokeObjectURL(pendingAudioUrl); } catch {}
      }

      const blob = new Blob([audioBuffer], { type: "audio/mpeg" });
      const url = URL.createObjectURL(blob);

      if (!audioRef.current) {
        audioRef.current = new Audio();
      }
      const audio = audioRef.current;
      audio.src = url;
      audio.onplay = () => { setIsSpeaking(true); setAudioStatus("playing"); };
      audio.onended = () => {
        setIsSpeaking(false);
        setAudioStatus("idle");
        URL.revokeObjectURL(url);
        setPendingAudioUrl(null);
      };
      audio.onerror = () => {
        setIsSpeaking(false);
        setAudioStatus("idle");
        URL.revokeObjectURL(url);
        setPendingAudioUrl(null);
        if (lang === "te" || lang === "te-Latn") {
          setTtsNotice(isTelugu
            ? "ఆడియో ప్లే చేయడంలో సమస్య ఏర్పడింది."
            : "Audio playback error occurred.");
        } else {
          speakWithBrowser(speechText, "en-IN");
        }
      };

      try {
        await audio.play();
      } catch (playErr) {
        if (playErr.name === "NotAllowedError") {
          setPendingAudioUrl(url);
          setPendingAudioText(speechText);
          setAudioStatus("blocked");
          setIsSpeaking(false);
        } else {
          URL.revokeObjectURL(url);
          setPendingAudioUrl(null);
          setAudioStatus("idle");
          if (lang !== "te" && lang !== "te-Latn") {
            speakWithBrowser(speechText, "en-IN");
          }
        }
      }
    } catch (err) {
      console.warn("Server TTS error:", err.message);
      setAudioStatus("idle");
      if (lang !== "te" && lang !== "te-Latn") {
        speakWithBrowser(speechText, "en-IN");
      } else {
        setTtsNotice(isTelugu
          ? "సర్వర్ TTS లోపం. దయచేసి సమాధానం చదవండి."
          : "Server TTS error. Please read the response.");
      }
    }
  }, [isTelugu, pendingAudioUrl, speakWithBrowser, stopSpeaking]);

  // ─── Play pending audio (after user gesture to unblock autoplay) ──────────────
  const playPendingAudio = useCallback(() => {
    if (pendingAudioUrl && audioRef.current) {
      audioRef.current.play()
        .then(() => { setAudioStatus("playing"); setIsSpeaking(true); })
        .catch(() => {
          if (pendingAudioText) speakWithBrowser(pendingAudioText, "en-IN");
          setAudioStatus("idle");
          setPendingAudioUrl(null);
          setPendingAudioText(null);
        });
    } else if (pendingAudioText) {
      speakWithBrowser(pendingAudioText, "en-IN");
      setAudioStatus("idle");
      setPendingAudioUrl(null);
      setPendingAudioText(null);
    }
  }, [pendingAudioUrl, pendingAudioText, speakWithBrowser]);

  // ─── Main speak dispatcher ────────────────────────────────────────────────────
  const speakText = useCallback((rawText, explicitLang = null) => {
    if (!rawText) return;

    // Run speech preprocessor (leaves original text in UI intact, creates speech-friendly representation)
    const prep = prepareTextForSpeech(rawText, explicitLang);

    if (!prep.speechText.trim()) return;

    // For Telugu script and Roman Telugu: ALWAYS use server TTS because Chrome lacks Telugu voice
    if (prep.ttsLanguage === "te" || prep.isRomanTelugu) {
      speakWithServerTTS(prep.speechText, "te");
    } else {
      // For English: use server TTS if connected, or browser TTS fallback
      if (backendStatus !== false) {
        speakWithServerTTS(prep.speechText, "en");
      } else {
        speakWithBrowser(prep.speechText, "en-IN");
      }
    }
  }, [backendStatus, speakWithServerTTS, speakWithBrowser]);

  // ─── Crop extraction logic (preserved from original) ─────────────────────────
  const checkCropExtraction = useCallback((query) => {
    const matchedCrop = matchCropFromText(query);
    const parsedAcres = parseAcreage(query);

    if (matchedCrop && parsedAcres) {
      const maxLand = farmProfile.landArea || farmProfile.totalAcres || 5;
      const validAcres = Math.min(parsedAcres, maxLand);
      const isExceeded = parsedAcres > maxLand;

      const calculated = calculateCropMetrics({
        acres: validAcres,
        seed: matchedCrop.defaultSeed,
        fertilizer: matchedCrop.defaultFertilizer,
        labour: matchedCrop.defaultLabour,
        pesticides: matchedCrop.defaultPesticides || 3000,
        machinery: matchedCrop.defaultMachinery || 3500,
        irrigation: matchedCrop.defaultIrrigation,
        other: matchedCrop.defaultOther,
        expectedYield: matchedCrop.defaultYield,
        expectedPrice: matchedCrop.defaultPrice,
      });

      const suit = checkCropSuitability(matchedCrop, farmProfile);

      setPendingProposal({ crop: matchedCrop, acres: validAcres, metrics: calculated, suitability: suit, isExceeded });
      return true;
    }
    return false;
  }, [farmProfile]);

  // ─── Process query through backend AI ────────────────────────────────────────
  const processUserQuery = useCallback(async (queryText) => {
    if (!queryText || !queryText.trim()) return;
    const cleanText = queryText.trim();

    const timestamp = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const userMsg = { id: `u-${Date.now()}`, sender: "user", text: cleanText, timestamp };

    setConversation(prev => [...prev, userMsg]);
    setInputText("");
    setIsLoading(true);
    setPendingProposal(null);

    // Try to extract a crop+acreage proposal locally
    checkCropExtraction(cleanText);

    let botResponseText = "";
    let responseSource = "local";

    if (backendStatus !== false) {
      try {
        // Format conversation history as { role, content } for backend AI
        const formattedHistory = conversation.slice(-10).map(m => ({
          role: m.sender === "user" ? "user" : "assistant",
          content: m.text || "",
        })).filter(m => m.content.trim());

        // Send to backend Gemini AI
        const result = await sendChatMessage({
          message: cleanText,
          language: isTelugu ? "te" : "en",
          sessionId,
          conversationHistory: formattedHistory,
          farmContext: {
            farmerName: farmProfile.farmerName || farmProfile.name,
            totalAcres: farmProfile.landArea || farmProfile.totalAcres,
            location: farmProfile.village || farmProfile.location || farmProfile.district,
            soilType: farmProfile.soilType,
            irrigationType: farmProfile.irrigationType,
            waterAvailability: farmProfile.waterAvailability,
          },
        });

        botResponseText = result?.response || "";
        responseSource = result?.source || "gemini";
        var botResponseLang = result?.responseLanguage || result?.language || (isTelugu ? "te" : "en");
        setBackendStatus(true);
      } catch (err) {
        console.warn("[VoiceAssistant] Backend AI error:", err.message);
        setBackendStatus(false);
      }
    }

    // If backend failed or offline, use minimal local response
    if (!botResponseText) {
      responseSource = "offline";
      botResponseLang = isTelugu ? "te" : "en";
      botResponseText = isTelugu
        ? `మీ ప్రశ్న: "${cleanText}"\n\nసర్వర్ ప్రస్తుతం అందుబాటులో లేదు. మీ పంట ప్రణాళిక, బ్రేక్-ఈవెన్ విశ్లేషణ మరియు స్ట్రెస్ టెస్ట్ కోసం సంబంధిత పేజీలను ఉపయోగించండి.`
        : `I received your message: "${cleanText}"\n\nThe AI server is currently offline. Please use the Crop Planner, Stress Test, and other pages for detailed analysis.`;
    }

    const botMsg = {
      id: `b-${Date.now()}`,
      sender: "bot",
      text: botResponseText,
      timestamp,
      source: responseSource,
      language: botResponseLang,
    };

    setIsLoading(false);
    setConversation(prev => [...prev, botMsg]);
    speakText(botResponseText, botResponseLang);
  }, [backendStatus, checkCropExtraction, conversation, farmProfile, isTelugu, sessionId, speakText]);

  // ─── Speech Recognition ───────────────────────────────────────────────────────
  const finalizeRecording = useCallback(() => {
    if (hasProcessedRecordingRef.current) return;
    hasProcessedRecordingRef.current = true;
    if (timerIntervalRef.current) { clearInterval(timerIntervalRef.current); timerIntervalRef.current = null; }
    setIsRecording(false);
    const finalSpeech = (`${accumulatedTranscriptRef.current} ${interimTranscriptRef.current}`).trim();
    accumulatedTranscriptRef.current = "";
    interimTranscriptRef.current = "";
    setInterimTranscript("");
    setRecordingSeconds(0);
    recognitionRef.current = null;
    if (shouldProcessOnEndRef.current && finalSpeech) processUserQuery(finalSpeech);
    shouldProcessOnEndRef.current = true;
  }, [processUserQuery]);

  const stopRecording = useCallback(() => {
    if (!recognitionRef.current) { setIsRecording(false); if (timerIntervalRef.current) { clearInterval(timerIntervalRef.current); timerIntervalRef.current = null; } return; }
    shouldProcessOnEndRef.current = true;
    try { recognitionRef.current.stop(); } catch { finalizeRecording(); }
  }, [finalizeRecording]);

  const startRecording = useCallback(() => {
    if (isRecording) return;
    stopSpeaking();
    setMicError(null);
    accumulatedTranscriptRef.current = "";
    interimTranscriptRef.current = "";
    setInterimTranscript("");
    setRecordingSeconds(0);
    hasProcessedRecordingRef.current = false;
    shouldProcessOnEndRef.current = true;

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) { setMicError(va.speechUnsupported || "Browser does not support speech recognition. Please type your message."); return; }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = isTelugu ? "te-IN" : "en-IN";
      recognition.maxAlternatives = 1;
      recognition.onstart = () => {
        setIsRecording(true); setMicError(null);
        if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = setInterval(() => setRecordingSeconds(p => p + 1), 1000);
      };
      recognition.onresult = (event) => {
        let interim = "", finalChunk = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const r = event.results[i];
          if (r.isFinal) finalChunk += `${r[0].transcript} `;
          else interim += r[0].transcript;
        }
        if (finalChunk) accumulatedTranscriptRef.current += finalChunk;
        interimTranscriptRef.current = interim;
        setInterimTranscript(interim);
      };
      recognition.onerror = (event) => {
        const code = event.error;
        if (["not-allowed", "service-not-allowed", "permission-denied"].includes(code)) { setMicError(va.micPermissionDenied || "Microphone access denied."); shouldProcessOnEndRef.current = false; }
        else if (code === "no-speech") setMicError(va.noSpeechDetected || "No speech detected. Try again.");
        else if (code !== "aborted") setMicError(code || "Speech recognition error.");
      };
      recognition.onend = finalizeRecording;
      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      setMicError(va.micPermissionDenied || "Could not start microphone.");
      setIsRecording(false);
      recognitionRef.current = null;
      if (timerIntervalRef.current) { clearInterval(timerIntervalRef.current); timerIntervalRef.current = null; }
    }
  }, [finalizeRecording, isRecording, isTelugu, stopSpeaking, va]);

  useEffect(() => () => {
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    shouldProcessOnEndRef.current = false;
    if (recognitionRef.current) { try { recognitionRef.current.abort(); } catch {} recognitionRef.current = null; }
    stopSpeaking();
  }, [stopSpeaking]);

  useEffect(() => {
    if (chatBottomRef.current) chatBottomRef.current.scrollIntoView({ behavior: "smooth" });
  }, [conversation, interimTranscript, pendingProposal, isLoading]);

  // ─── Confirm and apply crop proposal ─────────────────────────────────────────
  const handleConfirmAndApply = () => {
    if (!pendingProposal) return;
    const { crop, acres } = pendingProposal;
    updateCropPlan({
      cropId: crop.id, cropName: crop.name, cropNameTe: crop.nameTe, acres,
      seed: crop.defaultSeed, fertilizer: crop.defaultFertilizer, labour: crop.defaultLabour,
      pesticides: crop.defaultPesticides || 3000, machinery: crop.defaultMachinery || 3500,
      irrigation: crop.defaultIrrigation, other: crop.defaultOther,
      expectedYield: crop.defaultYield, expectedPrice: crop.defaultPrice,
    });
    setPendingProposal(null);
    setActivePage("Crop Planner");
  };

  // ─── Clear conversation ───────────────────────────────────────────────────────
  const handleClearHistory = () => {
    if (recognitionRef.current) { shouldProcessOnEndRef.current = false; try { recognitionRef.current.abort(); } catch {} recognitionRef.current = null; }
    if (timerIntervalRef.current) { clearInterval(timerIntervalRef.current); timerIntervalRef.current = null; }
    hasProcessedRecordingRef.current = true;
    accumulatedTranscriptRef.current = "";
    interimTranscriptRef.current = "";
    setIsRecording(false); setRecordingSeconds(0); setInterimTranscript(""); setInputText("");
    setPendingProposal(null); setMicError(null); setTtsNotice(null); stopSpeaking();
    setAudioStatus("idle"); setPendingAudioUrl(null); setPendingAudioText(null);
    setConversation(isTelugu ? INITIAL_TE : INITIAL_EN);
  };

  const handleSendText = (e) => {
    e.preventDefault();
    const message = inputText.trim();
    if (!message) return;
    if (recognitionRef.current) {
      shouldProcessOnEndRef.current = false;
      try { recognitionRef.current.abort(); } catch {}
      recognitionRef.current = null; setIsRecording(false);
      if (timerIntervalRef.current) { clearInterval(timerIntervalRef.current); timerIntervalRef.current = null; }
      accumulatedTranscriptRef.current = ""; interimTranscriptRef.current = ""; setInterimTranscript(""); setRecordingSeconds(0);
    }
    stopSpeaking();
    processUserQuery(message);
  };

  // ─── Render ───────────────────────────────────────────────────────────────────
  return (
    <div className="voiceassistant-page-wrapper">
      <PageHeader eyebrow={t.eyebrow} title={va.title} subtitle={va.subtitle} icon={Mic} />

      <div className="voice-main-layout">
        <div className="glass-panel voice-chat-card">
          {/* Header row */}
          <div className="panel-header-row">
            <div className="panel-title-with-icon">
              <Sparkles size={20} className="icon-lime" />
              <div>
                <h3>{va.assistantName || (isTelugu ? "పంటపరీక్ష సహాయక్" : "PantaPariksha Sahayak")}</h3>
                <span className="panel-subtext" style={{ display: "flex", alignItems: "center", gap: 4 }}>
                  {backendStatus === true
                    ? <><Wifi size={11} style={{ color: "#86efac" }} />{isTelugu ? "AI అనుసంధానమైంది" : "AI Connected (Gemini)"}</>
                    : backendStatus === false
                      ? <><WifiOff size={11} style={{ color: "#fca5a5" }} />{isTelugu ? "ఆఫ్‌లైన్ మోడ్" : "Offline mode"}</>
                      : <><Loader size={11} className="spinning" />{isTelugu ? "కనెక్ట్ అవుతోంది..." : "Connecting..."}</>}
                </span>
              </div>
            </div>
            <button type="button" className="text-cancel-btn" onClick={handleClearHistory} title="Reset conversation">
              <RefreshCw size={13} style={{ display: "inline", marginRight: 4 }} />
              {isTelugu ? "రీసెట్" : "Clear"}
            </button>
          </div>

          {/* Chat messages */}
          <div className="voice-messages-scroll">
            {conversation.map((msg) => (
              <div key={msg.id} className={`chat-bubble-row ${msg.sender === "user" ? "user-bubble-row" : "bot-bubble-row"}`}>
                <div className="bubble-avatar">
                  {msg.sender === "user" ? <User size={16} /> : <Bot size={16} />}
                </div>
                <div className="bubble-content">
                  <p style={{ whiteSpace: "pre-wrap", lineHeight: 1.65 }}>{msg.text}</p>
                  <div className="bubble-footer">
                    <span className="bubble-time">{msg.timestamp}</span>
                    {msg.source && msg.source !== "local" && (
                      <span style={{ fontSize: 10, color: msg.source === "gemini" ? "#86efac" : "#94a3b8", marginLeft: 6 }}>
                        {msg.source === "gemini" ? "✦ AI" : msg.source === "rule-based" ? "⚙ local" : "⚡ offline"}
                      </span>
                    )}
                    {msg.sender === "bot" && (
                      <button
                        type="button"
                        className="voice-replay-btn"
                        onClick={() => isSpeaking ? stopSpeaking() : speakText(msg.text, msg.language)}
                        title={isSpeaking ? (va.stopAudio || "Stop audio") : (va.playAudio || "Read aloud")}
                      >
                        {isSpeaking ? <VolumeX size={14} className="icon-lime" /> : <Volume2 size={13} />}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}

            {/* Typing indicator while loading */}
            {isLoading && (
              <div className="chat-bubble-row bot-bubble-row">
                <div className="bubble-avatar"><Bot size={16} /></div>
                <div className="bubble-content">
                  <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 0" }}>
                    <Loader size={14} className="spinning" style={{ color: "#86efac" }} />
                    <span style={{ fontSize: 13, color: "#a4bea9" }}>
                      {isTelugu ? "AI ఆలోచిస్తోంది..." : "AI is thinking..."}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Live recording preview */}
            {isRecording && (
              <div className="chat-bubble-row user-bubble-row recording-live-bubble">
                <div className="bubble-avatar"><User size={16} /></div>
                <div className="bubble-content">
                  <div className="live-speech-box">
                    <div className="live-speech-waves">
                      <span className="wave-bar" /><span className="wave-bar" /><span className="wave-bar" /><span className="wave-bar" />
                    </div>
                    <p className="interim-text">
                      {interimTranscript || (isTelugu ? "వింటోంది... మాట్లాడండి" : "Listening... speak now")}
                    </p>
                  </div>
                  <span className="bubble-time">{formatTimer(recordingSeconds)}</span>
                </div>
              </div>
            )}

            <div ref={chatBottomRef} />
          </div>

          {/* Crop proposal card */}
          {pendingProposal && (
            <div className="extracted-proposal-banner" style={{ flexDirection: "column", alignItems: "stretch", gap: 12, background: "linear-gradient(135deg, rgba(22, 60, 43, 0.95), rgba(16, 47, 34, 0.98))", border: "2px solid #c5e68b" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                  <CheckCircle size={22} className="icon-lime" />
                  <div>
                    <strong style={{ fontSize: 14, color: "#ffffff" }}>{va.confirmationTitle || "Crop Plan Detected"}</strong>
                    <span style={{ fontSize: 12, color: "#c5e68b" }}>
                      {isTelugu ? pendingProposal.crop.nameTe : pendingProposal.crop.name} • {pendingProposal.acres} {t.acres || "acres"}
                    </span>
                  </div>
                </div>
                <button type="button" onClick={() => setPendingProposal(null)} style={{ background: "transparent", border: "none", color: "#a4bea9", cursor: "pointer" }}>
                  <X size={16} />
                </button>
              </div>
              <div style={{ background: "rgba(0,0,0,0.3)", borderRadius: 8, padding: "10px 14px", fontSize: 12, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <div>
                  <span style={{ color: "#a4bea9", display: "block", fontSize: 11 }}>{t.cropPlanner?.totalInvestment || "Total Investment"}</span>
                  <strong style={{ color: "#fff", fontSize: 15 }}>{formatCurrency(pendingProposal.metrics.totalInvestment)}</strong>
                </div>
                <div>
                  <span style={{ color: "#a4bea9", display: "block", fontSize: 11 }}><Scale size={11} style={{ display: "inline", marginRight: 3 }} />{t.cropPlanner?.breakEvenPrice || "Break-even Price"}</span>
                  <strong style={{ color: "#c5e68b", fontSize: 15 }}>{formatCurrency(pendingProposal.metrics.breakEvenPrice)}/{t.quintal || "Q"}</strong>
                </div>
              </div>
              {pendingProposal.isExceeded && (
                <div style={{ color: "#ffb0b0", fontSize: 11, display: "flex", gap: 5, alignItems: "center" }}>
                  <AlertTriangle size={13} /><span>{t.landPlanner?.exceedsError || "Exceeds registered land area"}</span>
                </div>
              )}
              <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
                <button type="button" className="btn-secondary" style={{ padding: "8px 14px", fontSize: 12 }} onClick={() => setPendingProposal(null)}>{t.cancel || "Cancel"}</button>
                <button type="button" className="btn-primary" style={{ padding: "8px 16px", fontSize: 12 }} onClick={handleConfirmAndApply}>
                  <span>{va.applyToPlanner || "Apply to Crop Planner"}</span><ArrowRight size={14} />
                </button>
              </div>
            </div>
          )}

          {/* Mic error */}
          {micError && (
            <div className="mic-error-banner">
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}><AlertTriangle size={16} /><span>{micError}</span></div>
              <button type="button" className="retry-mic-btn" onClick={startRecording}><RotateCcw size={12} /><span>{va.retry || "Retry"}</span></button>
            </div>
          )}

          {/* TTS notice */}
          {ttsNotice && (
            <div className="tts-notice-banner">
              <div style={{ display: "flex", alignItems: "center", gap: 8, flex: 1 }}><VolumeX size={16} style={{ flexShrink: 0 }} /><span>{ttsNotice}</span></div>
              <button type="button" onClick={() => setTtsNotice(null)} style={{ background: "transparent", border: "none", color: "#fef3c7", cursor: "pointer", padding: 4 }} aria-label="Dismiss"><X size={15} /></button>
            </div>
          )}

          {/* Speaking indicator */}
          {(isSpeaking || audioStatus === "playing") && (
            <div className="audio-playing-indicator">
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div className="audio-wave-bars"><span className="wave-bar" /><span className="wave-bar" /><span className="wave-bar" /></div>
                <span>{va.speakingAudio || (isTelugu ? "ఆడియో వినిపిస్తోంది..." : "Playing audio...")}</span>
              </div>
              <button type="button" className="btn-stop-audio" onClick={stopSpeaking} title={va.stopAudio || "Stop"}>
                <VolumeX size={14} /><span>{va.stopAudio || (isTelugu ? "ఆపండి" : "Stop")}</span>
              </button>
            </div>
          )}

          {/* Generating audio indicator */}
          {audioStatus === "generating" && (
            <div className="audio-playing-indicator" style={{ background: "rgba(134,239,172,0.08)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Loader size={14} className="spinning" style={{ color: "#86efac" }} />
                <span>{isTelugu ? "ఆడియో తయారవుతోంది..." : "Generating audio..."}</span>
              </div>
            </div>
          )}

          {/* Autoplay blocked — show Play button */}
          {audioStatus === "blocked" && (
            <div className="audio-playing-indicator" style={{ background: "rgba(254,243,199,0.12)", borderColor: "rgba(253,224,71,0.3)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Volume2 size={14} style={{ color: "#fde047" }} />
                <span style={{ color: "#fef3c7" }}>{isTelugu ? "ఆటో-ప్లే నిరోధించబడింది. ఆడియో వినడానికి క్లిక్ చేయండి." : "Autoplay blocked. Click to play audio."}</span>
              </div>
              <button type="button" className="btn-stop-audio" onClick={playPendingAudio} style={{ background: "rgba(134,239,172,0.15)", borderColor: "#86efac", color: "#86efac" }}>
                <Volume2 size={14} /><span>{isTelugu ? "▶ ప్లే చేయండి" : "▶ Play"}</span>
              </button>
            </div>
          )}

          {/* Recording status */}
          {isRecording && (
            <div className="recording-status-stripe">
              <div className="recording-indicator">
                <span className="rec-pulse-dot" />
                <span className="rec-label">{va.recordingStatus || (isTelugu ? "రికార్డ్ అవుతోంది" : "Recording")}</span>
                <span className="rec-time"><Radio size={12} style={{ display: "inline", marginRight: 4 }} />{formatTimer(recordingSeconds)}</span>
              </div>
              <button type="button" className="btn-stop-recording" onClick={stopRecording}>
                <MicOff size={15} /><span>{va.stopListening || "Stop"}</span>
              </button>
            </div>
          )}

          {/* Input strip */}
          <div className="voice-input-strip">
            {!isRecording ? (
              <button type="button" className="mic-trigger-button" onClick={startRecording} title={va.startListening || "Start recording"} disabled={isLoading}>
                <Mic size={22} />
              </button>
            ) : (
              <button type="button" className="mic-trigger-button mic-listening-pulse" onClick={stopRecording} title={va.stopListening || "Stop recording"}>
                <MicOff size={22} />
              </button>
            )}

            <form onSubmit={handleSendText} className="text-input-form">
              <input
                type="text"
                placeholder={isRecording
                  ? (isTelugu ? "వింటోంది... లేదా ఇక్కడ టైప్ చేయండి..." : "Listening... or type here...")
                  : (va.typePlaceholder || (isTelugu ? "పంట, నేల, ధర గురించి అడగండి..." : "Ask about crops, soil, prices..."))}
                value={inputText}
                onChange={e => setInputText(e.target.value)}
                disabled={isLoading}
              />
              <button type="submit" className="send-button" disabled={!inputText.trim() || isLoading} aria-label="Send">
                {isLoading ? <Loader size={16} className="spinning" /> : <Send size={18} />}
              </button>
            </form>
          </div>
        </div>

        {/* Suggestions panel */}
        <div className="glass-panel voice-suggestions-panel">
          <div className="panel-header-row">
            <HelpCircle size={18} className="icon-lime" />
            <h3>{va.suggestionsTitle || (isTelugu ? "సూచనలు" : "Quick Questions")}</h3>
          </div>
          <div className="suggestions-list">
            {(va.suggestions || [
              isTelugu ? "2 ఎకరాల వరి ఖర్చు ఎంత?" : "Cost for 2 acres of rice?",
              isTelugu ? "నల్లరేగడి నేలకు ఏ పంట?" : "Best crop for black cotton soil?",
              isTelugu ? "వేరుశనగ MSP ధర ఎంత?" : "What is groundnut MSP price?",
              isTelugu ? "తక్కువ నీటికి ఏ పంట సేఫ్?" : "Safe crop for low water?",
              isTelugu ? "పత్తిలో పురుగు నివారణ ఎలా?" : "Cotton pest management tips?",
            ]).map((suggestion, idx) => (
              <button
                key={idx}
                type="button"
                className="suggestion-pill-item"
                onClick={() => !isLoading && processUserQuery(suggestion)}
                disabled={isLoading}
              >
                <span>"{suggestion}"</span>
                <ArrowRight size={14} className="sug-arrow" />
              </button>
            ))}
          </div>

          <div className="voice-disclaimer-note">
            <p>
              {backendStatus === true
                ? (isTelugu
                    ? "✦ Gemini AI తో అనుసంధానమైంది. సహజమైన తెలుగు మరియు ఇంగ్లీషులో సమాధానాలు అందిస్తాను."
                    : "✦ Connected to Gemini AI. Answers are intelligent and context-aware.")
                : (isTelugu
                    ? "⚙ ఆఫ్‌లైన్ మోడ్. బేసిక్ సమాధానాలు అందుబాటులో ఉన్నాయి. AI కనెక్షన్ కోసం backend ప్రారంభించండి."
                    : "⚙ Offline mode. Basic answers available. Start the backend server for full AI responses.")}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
