import { useState } from "react";
import {
  FileCheck,
  Printer,
  RefreshCw,
  Save,
  CheckCircle,
  ShieldCheck,
  Award,
  Calendar,
  Clock,
} from "lucide-react";
import PageHeader from "../components/PageHeader";
import { formatCurrency } from "../utils/calculations";
import { useFarmWorkflow } from "../context/useFarmWorkflow";

export default function DecisionPassport({ t, language }) {
  const dp = t.passport;
  const isTelugu = language === "te";

  const { passport } = useFarmWorkflow();

  // Load either the locked saved passport or generate a fresh one from live workflow state
  const [passportData, setPassportData] = useState(() => {
    return passport.saved || passport.generate();
  });

  const [savedSuccess, setSavedSuccess] = useState(false);
  const isSavedDocument = Boolean(passport.saved && passport.saved.passportId === passportData.passportId);

  const handleRefresh = () => {
    const fresh = passport.generate();
    setPassportData(fresh);
    passport.save(fresh);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2000);
  };

  const handleSave = () => {
    const recordToSave = {
      ...passportData,
      savedAt: new Date().toISOString(),
    };
    passport.save(recordToSave);
    setPassportData(recordToSave);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  const handlePrint = () => {
    window.print();
  };

  const farm = passportData.farm || {};
  const plan = passportData.plan || {};
  const stress = passportData.stress || {};
  const cropMeta = passportData.cropMeta || {};
  const backupCrop = passportData.backupCrop || {};
  const viabilityScore = passportData.viabilityScore || 75;

  return (
    <div className="passport-page-wrapper">
      <div className="no-print">
        <PageHeader
          eyebrow={t.eyebrow}
          title={dp.title}
          subtitle={dp.subtitle}
          icon={FileCheck}
        />

        {savedSuccess && (
          <div className="alert-success-banner">
            <CheckCircle size={18} />
            <span>{t.saved}</span>
          </div>
        )}

        {/* CONTROLS BAR */}
        <div className="passport-controls-bar">
          <button type="button" className="action-pill-button" onClick={handleRefresh} title="Sync with latest planner numbers">
            <RefreshCw size={15} />
            <span>{dp.updatePassport}</span>
          </button>

          <button type="button" className="action-pill-button" onClick={handleSave} title="Save official decision to records">
            <Save size={15} />
            <span>{t.save}</span>
          </button>

          <button type="button" className="btn-primary" onClick={handlePrint}>
            <Printer size={16} />
            <span>{dp.downloadPdf}</span>
          </button>
        </div>
      </div>

      {/* PRINTABLE PASSPORT CONTAINER */}
      <div className="decision-passport-document">
        {/* DOCUMENT HEADER */}
        <div className="passport-doc-header">
          <div className="doc-brand">
            <Award size={36} className="doc-seal" />
            <div>
              <h2>PantaPariksha AI</h2>
              <p>AGRICULTURAL DECISION PASSPORT • పంట నిర్ణయ ధృవీకరణ పత్రం</p>
            </div>
          </div>

          <div className="doc-meta-right">
            <div className="passport-id-badge">{passportData.passportId || "PP-2026-FARM"}</div>
            <span className="doc-date">
              <Calendar size={13} style={{ display: "inline", marginRight: 4 }} />
              {passportData.issueDate}
            </span>
            {passportData.savedAt && (
              <span style={{ fontSize: 10, color: "#55795c", display: "block", marginTop: 2 }}>
                <Clock size={10} style={{ display: "inline", marginRight: 3 }} />
                {isTelugu ? "భద్రపరిచిన సమయం: " : "Saved: "}
                {new Date(passportData.savedAt).toLocaleDateString()}
              </span>
            )}
          </div>
        </div>

        {/* VERIFIED BANNER */}
        <div className="doc-status-stripe">
          <ShieldCheck size={16} />
          <span>
            {isSavedDocument
              ? (isTelugu ? "ధృవీకరించిన అధికారిక రికార్డు" : "Official Saved Record")
              : dp.savedNotice}{" "}
            — {t.tagline}
          </span>
        </div>

        {/* 2-COLUMN SECTION: FARMER & STRATEGY */}
        <div className="doc-section-grid">
          {/* SECTION 1: FARMER PROFILE */}
          <div className="doc-card">
            <h4>{dp.farmerDetails}</h4>
            <div className="doc-kv-list">
              <div className="doc-kv-row">
                <span>{t.myFarm.name}:</span>
                <strong>{farm.name || "Farmer"}</strong>
              </div>
              <div className="doc-kv-row">
                <span>{t.myFarm.village} & {t.myFarm.district}:</span>
                <strong>{farm.village || "Village"}, {farm.district || "District"}</strong>
              </div>
              <div className="doc-kv-row">
                <span>{t.myFarm.landArea}:</span>
                <strong>{farm.landArea || 5} {t.acres}</strong>
              </div>
              <div className="doc-kv-row">
                <span>{t.myFarm.soilType}:</span>
                <strong>{farm.soilType || "Soil"}</strong>
              </div>
              <div className="doc-kv-row">
                <span>{t.myFarm.irrigation}:</span>
                <strong>{farm.irrigationSource || "Borewell"} ({farm.waterAvailability || "Medium"})</strong>
              </div>
            </div>
          </div>

          {/* SECTION 2: CROP STRATEGY */}
          <div className="doc-card">
            <h4>{dp.cropStrategy}</h4>
            <div className="doc-kv-list">
              <div className="doc-kv-row">
                <span>{t.cropPlanner.selectCrop}:</span>
                <strong className="highlight-dark-green">
                  {isTelugu ? (cropMeta.nameTe || cropMeta.name) : cropMeta.name}
                </strong>
              </div>
              <div className="doc-kv-row">
                <span>{t.cropPlanner.enterAcreage}:</span>
                <strong>{plan.acres || 1} {t.acres}</strong>
              </div>
              <div className="doc-kv-row">
                <span>{isTelugu ? "సీజన్ & వ్యవధి" : "Season & Duration"}:</span>
                <strong>{isTelugu ? (cropMeta.seasonTe || cropMeta.season) : cropMeta.season} • {cropMeta.duration}</strong>
              </div>
              <div className="doc-kv-row">
                <span>{t.cropPlanner.expectedYield}:</span>
                <strong>{plan.expectedYield || 0} {t.quintal}/{t.acres}</strong>
              </div>
              <div className="doc-kv-row">
                <span>{t.cropPlanner.expectedPrice}:</span>
                <strong>{formatCurrency(plan.expectedPrice)}/{t.quintal}</strong>
              </div>
            </div>
          </div>
        </div>

        {/* FINANCIAL SUMMARY TABLE */}
        <div className="doc-financials-card">
          <h4>{t.cropPlanner.summaryTitle}</h4>
          <div className="passport-metrics-strip">
            <div className="p-strip-item">
              <span>{t.cropPlanner.totalInvestment}</span>
              <strong>{formatCurrency(plan.totalInvestment)}</strong>
            </div>
            <div className="p-strip-item">
              <span>{t.cropPlanner.expectedProduction}</span>
              <strong>{plan.expectedProduction || 0} {t.quintal}</strong>
            </div>
            <div className="p-strip-item">
              <span>{t.cropPlanner.estimatedRevenue}</span>
              <strong className="profit-text">{formatCurrency(plan.estimatedRevenue)}</strong>
            </div>
            <div className="p-strip-item">
              <span>{t.cropPlanner.netBalance}</span>
              <strong className={plan.netBalance >= 0 ? "profit-text" : "loss-text"}>
                {formatCurrency(plan.netBalance)} ({plan.roiPercent || 0}%)
              </strong>
            </div>
            <div className="p-strip-item be-item">
              <span>{dp.targetBreakEven}</span>
              <strong className="highlight-lime-text">{formatCurrency(plan.breakEvenPrice)}/{t.quintal}</strong>
            </div>
          </div>

          {/* EXPENSE BREAKDOWN LINE */}
          <div className="doc-expense-chips">
            <span>{t.cropPlanner.seed}: {formatCurrency((plan.seed || 0) * (plan.acres || 1))}</span>
            <span>{t.cropPlanner.fertilizer}: {formatCurrency((plan.fertilizer || 0) * (plan.acres || 1))}</span>
            <span>{t.cropPlanner.labour}: {formatCurrency((plan.labour || 0) * (plan.acres || 1))}</span>
            {(plan.pesticides || 0) > 0 && (
              <span>{t.cropPlanner.pesticides}: {formatCurrency(plan.pesticides * (plan.acres || 1))}</span>
            )}
            {(plan.machinery || 0) > 0 && (
              <span>{t.cropPlanner.machinery}: {formatCurrency(plan.machinery * (plan.acres || 1))}</span>
            )}
            <span>{t.cropPlanner.irrigation}: {formatCurrency((plan.irrigation || 0) * (plan.acres || 1))}</span>
            <span>{t.cropPlanner.other}: {formatCurrency((plan.other || 0) * (plan.acres || 1))}</span>
          </div>
        </div>

        {/* STRESS TEST & RESILIENCE ASSUMPTIONS */}
        <div className="doc-section-grid">
          <div className="doc-card">
            <h4>{t.stressTest.title}</h4>
            <p className="doc-subnote">
              {isTelugu
                ? "ప్రతికూల పరిస్థితుల్లో ఈ ప్రణాళిక పనితీరు:"
                : "Tested against simulated adverse conditions:"}
            </p>
            <div className="doc-kv-list">
              <div className="doc-kv-row">
                <span>{t.stressTest.priceDrop}:</span>
                <strong>-{stress.priceDropPct || 0}%</strong>
              </div>
              <div className="doc-kv-row">
                <span>{t.stressTest.yieldDrop}:</span>
                <strong>-{stress.yieldDropPct || 0}%</strong>
              </div>
              <div className="doc-kv-row">
                <span>{t.stressTest.costIncrease}:</span>
                <strong>+{stress.costIncreasePct || 0}%</strong>
              </div>
              <div className="doc-kv-row">
                <span>{t.stressTest.scenarioBreakEven}:</span>
                <strong>{formatCurrency(stress.scenarioBreakEven)}/{t.quintal}</strong>
              </div>
              <div className="doc-kv-row">
                <span>{t.stressTest.scenarioBalance}:</span>
                <strong className={stress.scenarioBalance >= 0 ? "profit-text" : "loss-text"}>
                  {formatCurrency(stress.scenarioBalance)}
                </strong>
              </div>
            </div>
          </div>

          {/* CONTINGENCY & VIABILITY */}
          <div className="doc-card">
            <h4>{dp.contingencyPlan} & {dp.viabilityScore}</h4>
            <div className="viability-badge-row">
              <div className="score-circle">
                <span>{viabilityScore}</span>
                <small>/ 100</small>
              </div>
              <div>
                <strong>{dp.riskRating}: {isTelugu ? (cropMeta.riskLevelTe || cropMeta.riskLevel) : cropMeta.riskLevel}</strong>
                <p className="doc-subnote">
                  {stress.isScenarioProfitable
                    ? (isTelugu ? "ప్రతికూల పరిస్థితుల్లో కూడా సానుకూల రాబడి." : "Financially resilient under stress parameters.")
                    : (isTelugu ? "ధర పడిపోతే నష్టభయం. జాగ్రత్త వహించండి." : "Deficit exposure detected. Tight cost controls advised.")}
                </p>
              </div>
            </div>

            <div className="contingency-box">
              <strong>{isTelugu ? "ప్రత్యామ్నాయ పంట:" : "Recommended Contingency Crop:"}</strong>
              <p>
                {isTelugu
                  ? `${cropMeta.nameTe || cropMeta.name} సాధ్యం కాకపోతే లేదా వర్షాలు ఆలస్యమైతే, ${backupCrop.nameTe || backupCrop.name} వేయడం మంచిది (${backupCrop.duration}).`
                  : `In event of delayed monsoon or initial pest attack on ${cropMeta.name}, pivot to ${backupCrop.name} (${backupCrop.duration}) with lower capital requirement.`}
              </p>
            </div>
          </div>
        </div>

        {/* BANKER / COOP SUMMARY */}
        <div className="doc-bank-summary">
          <h4>{dp.bankSummary}</h4>
          <p>
            {isTelugu
              ? `రైతు ${farm.name || "రైతు"} గారు ${farm.village || "గ్రామం"} గ్రామంలో ${plan.acres || 1} ఎకరాల్లో ${cropMeta.nameTe || cropMeta.name} సాగు చేయాలని నిర్ణయించారు. దీనికి కావలసిన మొత్తం వర్కింగ్ క్యాపిటల్ పెట్టుబడి ${formatCurrency(plan.totalInvestment)}. కనీస బ్రేక్-ఈవెన్ రక్షణ ధర క్వింటాలుకు ${formatCurrency(plan.breakEvenPrice)}. ఈ పత్రం రైతు విచక్షణతో రూపొందించిన ఆర్థిక ప్రణాళికను తెలియజేస్తుంది.`
              : `Farmer ${farm.name || "Farmer"} (${farm.village || "Village"}, ${farm.district || "District"}) has planned ${plan.acres || 1} acres of ${cropMeta.name || "Crop"} with a total calculated working capital of ${formatCurrency(plan.totalInvestment)}. The break-even recovery benchmark is ${formatCurrency(plan.breakEvenPrice)}/Quintal. This verified projection provides financial transparency for micro-lending and crop insurance evaluation.`}
          </p>

          <div className="doc-signatures">
            <div className="sig-line">
              <span>{farm.name || "Farmer"}</span>
              <label>{isTelugu ? "రైతు సంతకం" : "Farmer Signature"}</label>
            </div>
            <div className="sig-line">
              <span>PantaPariksha AI Decision Engine</span>
              <label>{isTelugu ? "సిస్టమ్ వెరిఫికేషన్" : "Automated Verification"}</label>
            </div>
          </div>
        </div>

        {/* FOOTER DISCLAIMER */}
        <div className="doc-footer-legal">
          <span>{t.disclaimer}</span>
        </div>
      </div>
    </div>
  );
}
