import {
  Leaf,
  Sprout,
  ArrowUpRight,
  Scale,
  ShieldCheck,
  AlertTriangle,
  Activity,
  MapPin,
  Wheat,
  FileCheck,
  LandPlot,
  Mic,
} from "lucide-react";
import { useFarmWorkflow } from "../context/useFarmWorkflow";
import { formatCurrency } from "../utils/calculations";

export default function Dashboard({ setActivePage, t }) {
  const { farmProfile, cropPlan, tracker, stressResults, language } = useFarmWorkflow();
  const isTelugu = language === "te";

  // Essential quick tools across the core workflow
  const quickTools = [
    {
      name: "My Farm",
      icon: Sprout,
      desc: isTelugu ? "భూమి & రైతు వివరాలు" : "Farm & land records",
    },
    {
      name: "Crop Planner",
      icon: Wheat,
      desc: isTelugu ? "పెట్టుబడి & బ్రేక్-ఈవెన్" : "Simulate costs & break-even",
    },
    {
      name: "Stress Test",
      icon: ShieldCheck,
      desc: isTelugu ? "ధర & దిగుబడి రిస్క్ పరీక్ష" : "Simulate adverse shocks",
    },
    {
      name: "Land Planner",
      icon: LandPlot,
      desc: isTelugu ? "పంటల విభజన పోలిక" : "Diversified plot allocation",
    },
    {
      name: "Decision Passport",
      icon: FileCheck,
      desc: isTelugu ? "ధృవీకరించిన నిర్ణయ పత్రం" : "Verified farm plan dossier",
    },
    {
      name: "Crop Tracker",
      icon: Activity,
      desc: isTelugu ? "వారపు ఖర్చులు & పరిశీలనలు" : "Log weekly spend & notes",
    },
    {
      name: "Voice Assistant",
      icon: Mic,
      desc: isTelugu ? "రైతు సహాయక వాయిస్" : "Natural Telugu/English advice",
    },
  ];

  const hasCropPlan = cropPlan && cropPlan.totalInvestment > 0;
  const hasTrackerEntries = tracker && tracker.entries && tracker.entries.length > 0;

  return (
    <div className="welcome-section">
      {/* WELCOME HEADING */}
      <div className="welcome-heading">
        <div>
          <span className="eyebrow">
            <Leaf size={15} />
            {t.eyebrow}
          </span>

          <h1>
            {t.welcome}
            <br />
            <span>{t.journey}</span>
          </h1>

          <p>{t.intro}</p>
        </div>
      </div>

      {/* LIVE CONNECTED FARM & FINANCIAL OVERVIEW */}
      <div className="glass-panel dashboard-live-workflow-card" style={{ marginBottom: 26 }}>
        <div className="workflow-card-topbar">
          <div className="workflow-title-box">
            <div className="panel-badge-icon" style={{ width: 34, height: 34 }}>
              <Sprout size={18} />
            </div>
            <div>
              <h3>
                {farmProfile.name || (isTelugu ? "రైతు ఖాతా" : "Farmer Profile")} • {farmProfile.village || "Village"}, {farmProfile.district || "District"}
              </h3>
              <span className="panel-subtext">
                <MapPin size={12} style={{ display: "inline", marginRight: 3 }} />
                {farmProfile.landArea || 5} {t.acres} • {farmProfile.soilType || "Soil"} • {farmProfile.irrigationSource || "Irrigation"} ({farmProfile.waterAvailability || "Medium"})
              </span>
            </div>
          </div>

          <button
            type="button"
            className="action-pill-button"
            onClick={() => setActivePage("My Farm")}
          >
            {t.pages["My Farm"]}
            <ArrowUpRight size={14} />
          </button>
        </div>

        {/* 3 LIVE WORKFLOW SUMMARY METRICS */}
        <div className="dashboard-workflow-metrics-grid">
          {/* CROP PLANNER SUMMARY */}
          <div
            className="db-metric-cell"
            onClick={() => setActivePage("Crop Planner")}
            style={{ cursor: "pointer" }}
            title="Open Crop Planner"
          >
            <div className="db-cell-head">
              <span className="cell-label">{t.pages["Crop Planner"]}</span>
              <ArrowUpRight size={15} className="cell-arrow" />
            </div>

            {hasCropPlan ? (
              <>
                <strong className="cell-main-val highlight-lime">
                  {isTelugu ? (cropPlan.cropNameTe || cropPlan.cropName) : cropPlan.cropName}
                </strong>
                <span className="cell-sub-val">
                  {cropPlan.acres} {t.acres} • {formatCurrency(cropPlan.totalInvestment)} {isTelugu ? "పెట్టుబడి" : "investment"}
                </span>
                <span className="cell-hint">
                  <Scale size={12} style={{ display: "inline", marginRight: 4 }} />
                  {t.cropPlanner.breakEvenPrice}: {formatCurrency(cropPlan.breakEvenPrice)}/{t.quintal}
                </span>
              </>
            ) : (
              <div style={{ padding: "8px 0" }}>
                <strong className="cell-main-val" style={{ fontSize: 14, color: "#c5e68b" }}>
                  {isTelugu ? "ప్రణాళిక ప్రారంభించండి" : "Create First Plan"}
                </strong>
                <span className="cell-hint" style={{ display: "block", marginTop: 4 }}>
                  {isTelugu ? "ఖర్చులు మరియు రక్షణ ధరను లెక్కించండి" : "Simulate costs and break-even price"}
                </span>
              </div>
            )}
          </div>

          {/* STRESS TEST SUMMARY */}
          <div
            className="db-metric-cell"
            onClick={() => setActivePage("Stress Test")}
            style={{ cursor: "pointer" }}
            title="Open Stress Test"
          >
            <div className="db-cell-head">
              <span className="cell-label">{t.pages["Stress Test"]}</span>
              <ArrowUpRight size={15} className="cell-arrow" />
            </div>

            {hasCropPlan && stressResults ? (
              <>
                <strong className={`cell-main-val ${stressResults.isScenarioProfitable ? "profit-text" : "loss-text"}`}>
                  {stressResults.isScenarioProfitable
                    ? (isTelugu ? "తట్టుకోగలదు (Solvent)" : "Resilient Under Stress")
                    : (isTelugu ? "నష్టభయం (Deficit Alert)" : "Deficit Warning")}
                </strong>
                <span className="cell-sub-val">
                  {isTelugu ? "రిస్క్ నికర మిగులు" : "Stressed Balance"}: {formatCurrency(stressResults.scenarioBalance)}
                </span>
                <span className="cell-hint">
                  {stressResults.isScenarioProfitable ? (
                    <ShieldCheck size={12} style={{ display: "inline", marginRight: 4 }} />
                  ) : (
                    <AlertTriangle size={12} style={{ display: "inline", marginRight: 4 }} />
                  )}
                  {isTelugu ? "ప్రతికూల ప్రభావం" : "Scenario Impact"}: {formatCurrency(stressResults.financialImpact)}
                </span>
              </>
            ) : (
              <div style={{ padding: "8px 0" }}>
                <strong className="cell-main-val" style={{ fontSize: 14 }}>
                  {isTelugu ? "రిస్క్ పరీక్ష సిద్ధంగా ఉంది" : "Ready for Simulation"}
                </strong>
                <span className="cell-hint" style={{ display: "block", marginTop: 4 }}>
                  {isTelugu ? "ధర పడిపోతే రక్షణ ఎలా ఉంటుందో పరీక్షించండి" : "Test shocks to prices and yields"}
                </span>
              </div>
            )}
          </div>

          {/* CROP TRACKER SUMMARY */}
          <div
            className="db-metric-cell"
            onClick={() => setActivePage("Crop Tracker")}
            style={{ cursor: "pointer" }}
            title="Open Crop Tracker"
          >
            <div className="db-cell-head">
              <span className="cell-label">{t.pages["Crop Tracker"]}</span>
              <ArrowUpRight size={15} className="cell-arrow" />
            </div>

            {hasTrackerEntries ? (
              <>
                <strong className="cell-main-val">
                  {formatCurrency(tracker.totalSpent)} <small style={{ fontSize: 13, color: "#a4bea9" }}>/ {formatCurrency(tracker.budget)}</small>
                </strong>
                <span className="cell-sub-val">
                  {tracker.usagePct}% {isTelugu ? "బడ్జెట్ ఖర్చయింది" : "Budget utilized"} ({tracker.entries.length} {isTelugu ? "నమోదులు" : "entries"})
                </span>
                <span className={`cell-hint ${tracker.isOverBudget ? "loss-text" : "profit-text"}`}>
                  <Activity size={12} style={{ display: "inline", marginRight: 4 }} />
                  {isTelugu ? "మిగిలిన బడ్జెట్" : "Remaining Buffer"}: {formatCurrency(tracker.remaining)}
                </span>
              </>
            ) : (
              <div style={{ padding: "8px 0" }}>
                <strong className="cell-main-val" style={{ fontSize: 14 }}>
                  {formatCurrency(tracker.budget)} {isTelugu ? "బడ్జెట్" : "Budget"}
                </strong>
                <span className="cell-hint" style={{ display: "block", marginTop: 4 }}>
                  {isTelugu ? "ఇంకా ఖర్చులు నమోదు కాలేదు. ట్రాకింగ్ ప్రారంభించండి." : "No expenses logged yet. Ready for Week 1 logs."}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* HERO BANNER WITH DIRECT PLANNER CTA */}
      <div className="hero-banner">
        <div className="hero-content">
          <span className="hero-tag">
            <Sprout size={15} />
            {t.heroTag}
          </span>

          <h2>
            {t.heroTitle1}
            <br />
            {t.heroTitle2} <em>{t.heroHighlight}</em>
          </h2>

          <p>{t.heroDescription}</p>

          <button
            type="button"
            className="hero-button"
            onClick={() => setActivePage("Crop Planner")}
          >
            {t.startPlanning}
            <ArrowUpRight size={18} />
          </button>
        </div>
      </div>

      {/* ESSENTIAL TOOLS SECTION */}
      <div className="quick-heading">
        <div>
          <span className="eyebrow">{t.tools}</span>
          <h2>{t.explore}</h2>
        </div>
      </div>

      <div className="quick-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))" }}>
        {quickTools.map((tool) => {
          const Icon = tool.icon;

          return (
            <button
              key={tool.name}
              type="button"
              className="quick-card"
              onClick={() => setActivePage(tool.name)}
            >
              <div className="quick-icon">
                <Icon size={21} />
              </div>

              <div>
                <strong>{t.pages[tool.name] || tool.name}</strong>
                <span style={{ display: "block", fontSize: 11, color: "#69806e", marginTop: 2 }}>
                  {tool.desc}
                </span>
              </div>

              <ArrowUpRight size={17} className="quick-arrow" />
            </button>
          );
        })}
      </div>

      {/* DISCLAIMER */}
      <div className="disclaimer" style={{ marginTop: 24 }}>
        <Leaf size={16} />
        <span>{t.disclaimer}</span>
      </div>
    </div>
  );
}
