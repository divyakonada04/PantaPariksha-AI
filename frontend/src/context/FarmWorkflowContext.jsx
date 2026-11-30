import { useState, useMemo, useCallback } from "react";
import { FarmWorkflowContext } from "./FarmContextDefinition";
import {
  getStoredData,
  setStoredData,
  KEYS,
  defaultFarmProfile,
  defaultCropPlan,
} from "../utils/storage";
import {
  calculateCropMetrics,
  calculateStressScenario,
} from "../utils/calculations";
import { CROPS } from "../utils/cropData";

const DEFAULT_SAMPLE_ENTRIES = [
  {
    id: "entry-1",
    date: "2026-06-15",
    category: "Seeds (విత్తనాలు)",
    stage: "Sowing (విత్తనం వేయడం)",
    amount: 6600,
    observation: "Purchased high-yield certified seeds from Agri Cooperative society.",
  },
  {
    id: "entry-2",
    date: "2026-06-22",
    category: "Machinery (యంత్రాలు)",
    stage: "Sowing (విత్తనం వేయడం)",
    amount: 4500,
    observation: "Tractor deep plowing completed after initial pre-monsoon shower.",
  },
  {
    id: "entry-3",
    date: "2026-07-05",
    category: "Fertilizers (ఎరువులు)",
    stage: "Vegetative (మొక్క దశ)",
    amount: 7200,
    observation: "Basal dose of DAP and Potash applied before sowing.",
  },
];

export function FarmWorkflowProvider({ children }) {
  // 1. LANGUAGE
  const [language, setLanguageState] = useState(() => {
    return getStoredData(KEYS.LANGUAGE, "en");
  });

  const setLanguage = useCallback((lang) => {
    setLanguageState(lang);
    setStoredData(KEYS.LANGUAGE, lang);
  }, []);

  // 2. FARM PROFILE
  const [farmProfile, setFarmProfileState] = useState(() => {
    return getStoredData(KEYS.FARM_PROFILE, defaultFarmProfile);
  });

  const updateFarmProfile = useCallback((newProfile) => {
    setFarmProfileState(newProfile);
    setStoredData(KEYS.FARM_PROFILE, newProfile);
  }, []);

  // 3. CROP PLAN
  const [cropPlanData, setCropPlanData] = useState(() => {
    const saved = getStoredData(KEYS.CROP_PLAN, defaultCropPlan);
    return saved;
  });

  // Calculate live deterministic metrics for Crop Plan
  const cropPlanMetrics = useMemo(() => {
    return calculateCropMetrics(cropPlanData);
  }, [cropPlanData]);

  // Combined full crop plan object
  const fullCropPlan = useMemo(() => {
    return {
      ...cropPlanData,
      ...cropPlanMetrics,
    };
  }, [cropPlanData, cropPlanMetrics]);

  const updateCropPlan = useCallback((newPlanFields) => {
    setCropPlanData((prev) => {
      const merged = { ...prev, ...newPlanFields };
      setStoredData(KEYS.CROP_PLAN, merged);
      return merged;
    });
  }, []);

  // 4. STRESS TEST SETTINGS & SNAPSHOT
  const [stressSettings, setStressSettings] = useState(() => {
    return getStoredData(KEYS.STRESS_TEST, {
      priceDropPct: 20,
      yieldDropPct: 15,
      costIncreasePct: 10,
      waterRisk: "Medium",
    });
  });

  // Live stress calculations tied directly to fullCropPlan
  const stressResults = useMemo(() => {
    return calculateStressScenario(fullCropPlan, stressSettings);
  }, [fullCropPlan, stressSettings]);

  const updateStressSettings = useCallback((newSettings) => {
    setStressSettings((prev) => {
      const updated = { ...prev, ...newSettings };
      setStoredData(KEYS.STRESS_TEST, updated);
      return updated;
    });
  }, []);

  // 5. CROP TRACKER
  // Budget is directly tied to the crop plan's calculated total investment
  const trackerBudget = fullCropPlan.totalInvestment;

  const [trackerEntries, setTrackerEntries] = useState(() => {
    return getStoredData(KEYS.CROP_TRACKER, DEFAULT_SAMPLE_ENTRIES);
  });

  const trackerTotalSpent = useMemo(() => {
    return trackerEntries.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  }, [trackerEntries]);

  const trackerRemaining = trackerBudget - trackerTotalSpent;
  const trackerUsagePct =
    trackerBudget > 0
      ? Math.min(100, Math.round((trackerTotalSpent / trackerBudget) * 100))
      : 0;

  const addTrackerEntry = useCallback((entry) => {
    setTrackerEntries((prev) => {
      const updated = [entry, ...prev];
      setStoredData(KEYS.CROP_TRACKER, updated);
      return updated;
    });
  }, []);

  const deleteTrackerEntry = useCallback((id) => {
    setTrackerEntries((prev) => {
      const updated = prev.filter((item) => item.id !== id);
      setStoredData(KEYS.CROP_TRACKER, updated);
      return updated;
    });
  }, []);

  // 6. DECISION PASSPORT
  // Generates fresh verified decision document based on current workflow state
  const generatePassportData = useCallback(() => {
    const cropMeta = CROPS.find((c) => c.id === fullCropPlan.cropId) || CROPS[0];
    const backupCrop = CROPS.find((c) => c.id === cropMeta.backupCropId) || CROPS[1];

    let score = 75;
    if (fullCropPlan.roiPercent > 35) score += 10;
    if (stressResults.isScenarioProfitable) score += 10;
    if (farmProfile.waterAvailability === "Abundant") score += 5;
    if (fullCropPlan.roiPercent < 10) score -= 20;

    return {
      passportId: `PP-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      issueDate: new Date().toLocaleDateString(language === "te" ? "te-IN" : "en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }),
      farm: farmProfile,
      plan: fullCropPlan,
      stress: { ...stressSettings, ...stressResults },
      cropMeta,
      backupCrop,
      viabilityScore: Math.min(98, Math.max(45, score)),
    };
  }, [farmProfile, fullCropPlan, stressResults, stressSettings, language]);

  const [savedPassport, setSavedPassport] = useState(() => {
    return getStoredData(KEYS.DECISION_PASSPORT, null);
  });

  const savePassport = useCallback((passport) => {
    setSavedPassport(passport);
    setStoredData(KEYS.DECISION_PASSPORT, passport);
  }, []);

  const value = {
    language,
    setLanguage,
    farmProfile,
    updateFarmProfile,
    cropPlan: fullCropPlan,
    updateCropPlan,
    stressSettings,
    stressResults,
    updateStressSettings,
    tracker: {
      budget: trackerBudget,
      entries: trackerEntries,
      totalSpent: trackerTotalSpent,
      remaining: trackerRemaining,
      usagePct: trackerUsagePct,
      isOverBudget: trackerRemaining < 0,
      addEntry: addTrackerEntry,
      deleteEntry: deleteTrackerEntry,
    },
    passport: {
      saved: savedPassport,
      generate: generatePassportData,
      save: savePassport,
    },
  };

  return (
    <FarmWorkflowContext.Provider value={value}>
      {children}
    </FarmWorkflowContext.Provider>
  );
}
