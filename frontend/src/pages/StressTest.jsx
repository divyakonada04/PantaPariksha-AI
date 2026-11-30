import { useMemo } from "react";
import {
  ShieldAlert,
  Sliders,
  AlertOctagon,
  CheckCircle2,
  ArrowRight,
  Droplets,
  Sprout,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import PageHeader from "../components/PageHeader";
import { formatCurrency } from "../utils/calculations";
import { useFarmWorkflow } from "../context/useFarmWorkflow";

export default function StressTest({ t, language, setActivePage }) {
  const s = t.stressTest;
  const isTelugu = language === "te";

  // Consume live Crop Planner data and stress test settings
  const { cropPlan, stressSettings, stressResults, updateStressSettings } = useFarmWorkflow();

  const { priceDropPct = 20, yieldDropPct = 15, costIncreasePct = 10, waterRisk = "Medium" } = stressSettings || {};

  const hasValidPlan = cropPlan && (cropPlan.totalInvestment > 0 || cropPlan.acres > 0);

  // Comparison chart data using deterministic calculations
  const chartData = useMemo(() => {
    if (!hasValidPlan || !stressResults) return [];
    return [
      {
        metric: isTelugu ? "ఖర్చులు" : "Expenses",
        Original: cropPlan.totalInvestment || 0,
        Scenario: stressResults.scenarioExpenses || 0,
      },
      {
        metric: isTelugu ? "ఆదాయం" : "Revenue",
        Original: cropPlan.estimatedRevenue || 0,
        Scenario: stressResults.scenarioRevenue || 0,
      },
      {
        metric: isTelugu ? "నికర మిగులు" : "Net Balance",
        Original: cropPlan.netBalance || 0,
        Scenario: stressResults.scenarioBalance || 0,
      },
    ];
  }, [cropPlan, stressResults, isTelugu, hasValidPlan]);

  const handleSliderChange = (field, value) => {
    const safeVal = Math.max(0, Math.min(100, Number(value) || 0));
    updateStressSettings({ [field]: safeVal });
  };

  const handleWaterChange = (riskLevel) => {
    updateStressSettings({ waterRisk: riskLevel });
  };

  const handleProceedToPassport = () => {
    setActivePage("Decision Passport");
  };

  return (
    <div className="stresstest-page-wrapper">
      <PageHeader
        eyebrow={t.eyebrow}
        title={s.title}
        subtitle={s.subtitle}
        icon={ShieldAlert}
      />

      {!hasValidPlan ? (
        <div className="glass-panel" style={{ padding: "30px", textAlign: "center", maxWidth: 650, margin: "20px auto" }}>
          <Sprout size={36} className="icon-lime" style={{ margin: "0 auto 12px" }} />
          <h3>{isTelugu ? "మొదట పంట ప్రణాళికను రూపొందించండి" : "Set Up Your Crop Plan First"}</h3>
          <p style={{ color: "#a4bea9", margin: "10px 0 20px" }}>
            {isTelugu
              ? "రిస్క్ పరీక్షను ప్రారంభించడానికి క్రాప్ ప్లానర్‌లో పంట, విస్తీర్ణం మరియు అంచనా ఖర్చులను నమోదు చేయండి."
              : "Stress test simulates market price drops and yield shocks against your actual planned crop numbers."}
          </p>
          <button
            type="button"
            className="btn-primary"
            onClick={() => setActivePage("Crop Planner")}
            style={{ margin: "0 auto" }}
          >
            <span>{t.startPlanning}</span>
            <ArrowRight size={16} />
          </button>
        </div>
      ) : (
        <div className="stress-main-grid">
          {/* SCENARIO CONTROLS PANEL */}
          <div className="glass-panel stress-controls-panel">
            <div className="panel-header-row">
              <div className="panel-title-with-icon">
                <Sliders size={20} className="icon-lime" />
                <div>
                  <h3>{s.slidersTitle}</h3>
                  <span className="panel-subtext">
                    {isTelugu ? (cropPlan.cropNameTe || cropPlan.cropName) : cropPlan.cropName} (
                    {cropPlan.acres} {t.acres} • {formatCurrency(cropPlan.totalInvestment)})
                  </span>
                </div>
              </div>
            </div>

            <div className="sliders-container">
              {/* PRICE DROP SLIDER */}
              <div className="slider-control-group">
                <div className="slider-label-row">
                  <label htmlFor="priceDrop">{s.priceDrop}</label>
                  <span className="slider-value-pill red-pill">-{priceDropPct}%</span>
                </div>
                <input
                  id="priceDrop"
                  type="range"
                  min="0"
                  max="60"
                  step="5"
                  value={priceDropPct}
                  onChange={(e) => handleSliderChange("priceDropPct", e.target.value)}
                  className="range-slider slider-red"
                />
                <div className="slider-scale-ticks">
                  <span>0% (MSP / Stable)</span>
                  <span>30%</span>
                  <span>60% (Market Crash)</span>
                </div>
              </div>

              {/* YIELD LOSS SLIDER */}
              <div className="slider-control-group">
                <div className="slider-label-row">
                  <label htmlFor="yieldDrop">{s.yieldDrop}</label>
                  <span className="slider-value-pill yellow-pill">-{yieldDropPct}%</span>
                </div>
                <input
                  id="yieldDrop"
                  type="range"
                  min="0"
                  max="70"
                  step="5"
                  value={yieldDropPct}
                  onChange={(e) => handleSliderChange("yieldDropPct", e.target.value)}
                  className="range-slider slider-yellow"
                />
                <div className="slider-scale-ticks">
                  <span>0% (Full Harvest)</span>
                  <span>35%</span>
                  <span>70% (Severe Pest Attack)</span>
                </div>
              </div>

              {/* COST INCREASE SLIDER */}
              <div className="slider-control-group">
                <div className="slider-label-row">
                  <label htmlFor="costHike">{s.costIncrease}</label>
                  <span className="slider-value-pill orange-pill">+{costIncreasePct}%</span>
                </div>
                <input
                  id="costHike"
                  type="range"
                  min="0"
                  max="50"
                  step="5"
                  value={costIncreasePct}
                  onChange={(e) => handleSliderChange("costIncreasePct", e.target.value)}
                  className="range-slider slider-orange"
                />
                <div className="slider-scale-ticks">
                  <span>0% (Planned Budget)</span>
                  <span>25%</span>
                  <span>50% (Input Inflation)</span>
                </div>
              </div>

              {/* WATER SHORTAGE RISK SEGMENT */}
              <div className="water-risk-section">
                <label>
                  <Droplets size={14} style={{ display: "inline", marginRight: 5 }} />
                  {s.waterRisk}
                </label>
                <div className="segmented-button-group">
                  {["Low", "Medium", "High"].map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      className={`segmented-btn ${waterRisk === lvl ? "seg-active" : ""}`}
                      onClick={() => handleWaterChange(lvl)}
                    >
                      {s[lvl.toLowerCase()]}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* SCENARIO RESULTS & COMPARISON PANEL */}
          <div className="glass-panel stress-results-panel">
            <div className="panel-header-row">
              <h3>{s.resultsTitle}</h3>
              <span className={`status-pill ${stressResults.isScenarioProfitable ? "pill-profit" : "pill-loss"}`}>
                {stressResults.isScenarioProfitable
                  ? (isTelugu ? "తట్టుకోగలదు (Solvent)" : "Solvent Under Stress")
                  : (isTelugu ? "నష్టభయం ఏర్పడింది (Deficit Alert)" : "Deficit Warning")}
              </span>
            </div>

            {/* SIDE-BY-SIDE METRICS TABLE */}
            <div className="comparison-table-wrapper">
              <table className="comparison-table">
                <thead>
                  <tr>
                    <th>{isTelugu ? "సూచిక" : "Financial Metric"}</th>
                    <th>{s.originalPlan}</th>
                    <th>{s.stressedPlan}</th>
                    <th>{isTelugu ? "వ్యత్యాసం" : "Variance"}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>{s.scenarioExpenses}</td>
                    <td>{formatCurrency(cropPlan.totalInvestment)}</td>
                    <td className="warn-text">{formatCurrency(stressResults.scenarioExpenses)}</td>
                    <td className="warn-text">+{costIncreasePct}%</td>
                  </tr>
                  <tr>
                    <td>{s.scenarioRevenue}</td>
                    <td>{formatCurrency(cropPlan.estimatedRevenue)}</td>
                    <td className="loss-text">{formatCurrency(stressResults.scenarioRevenue)}</td>
                    <td className="loss-text">
                      -{Math.round(((cropPlan.estimatedRevenue - stressResults.scenarioRevenue) / (cropPlan.estimatedRevenue || 1)) * 100)}%
                    </td>
                  </tr>
                  <tr>
                    <td>{s.scenarioBalance}</td>
                    <td className={cropPlan.netBalance >= 0 ? "profit-text" : "loss-text"}>
                      {formatCurrency(cropPlan.netBalance)}
                    </td>
                    <td className={stressResults.scenarioBalance >= 0 ? "profit-text" : "loss-text"}>
                      {formatCurrency(stressResults.scenarioBalance)}
                    </td>
                    <td className="loss-text">
                      {formatCurrency(stressResults.financialImpact)}
                    </td>
                  </tr>
                  <tr>
                    <td>{s.scenarioBreakEven}</td>
                    <td>{formatCurrency(cropPlan.breakEvenPrice)}/{t.quintal}</td>
                    <td className="warn-text">{formatCurrency(stressResults.scenarioBreakEven)}/{t.quintal}</td>
                    <td>+{formatCurrency(Math.max(0, stressResults.scenarioBreakEven - cropPlan.breakEvenPrice))}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* RECHARTS COMPARISON BAR CHART */}
            <div className="chart-wrapper-box" style={{ marginTop: 20 }}>
              <span className="chart-label">
                {isTelugu ? "ఆర్థిక పోలిక చార్ట్" : "Financial Comparison (₹)"}
              </span>
              <div style={{ width: "100%", height: 210 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 15, right: 20, left: 10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                    <XAxis dataKey="metric" stroke="#b4c6b8" />
                    <YAxis
                      stroke="#b4c6b8"
                      tickFormatter={(val) => `₹${Math.round(val / 1000)}k`}
                    />
                    <Tooltip
                      formatter={(val) => [formatCurrency(val), ""]}
                      contentStyle={{ background: "#102f22", borderRadius: 8, border: "none", color: "#fff" }}
                    />
                    <Legend />
                    <Bar dataKey="Original" fill="#c5e68b" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Scenario" fill="#e5a34f" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* RISK SUMMARY ADVISORY BANNER */}
            <div className={`advisory-banner ${stressResults.isScenarioProfitable ? "advisory-safe" : "advisory-risky"}`}>
              {stressResults.isScenarioProfitable ? (
                <CheckCircle2 size={24} className="adv-icon icon-profit" />
              ) : (
                <AlertOctagon size={24} className="adv-icon icon-loss" />
              )}
              <div>
                <strong>
                  {stressResults.isScenarioProfitable ? s.adviceSafe : s.adviceRisky}
                </strong>
                <p>
                  {isTelugu
                    ? stressResults.isScenarioProfitable
                      ? "మీ ప్రస్తుత ప్రణాళిక ఈ స్థాయి ఒడిదుడుకులను తట్టుకోగలదు. స్థిరమైన మిగులు రక్షణ ఉంది."
                      : "సిఫార్సు: ఈ నష్టభయాన్ని తగ్గించుకోవడానికి 'భూమి ప్రణాళిక (Land Planner)' లో రెండు పంటల విభజనను పరిశీలించండి లేదా పంటల బీమాను తప్పనిసరిగా తీసుకోండి."
                    : stressResults.isScenarioProfitable
                    ? "Financial resilience verified: Operating margins remain in positive territory under this test."
                    : "Actionable Advice: To prevent this projected deficit, consider allocating 40-50% land to a low-water backup crop in Land Planner."}
                </p>
              </div>
            </div>

            {/* ACTION BUTTON */}
            <div className="stress-action-row">
              <button
                type="button"
                className="btn-primary"
                onClick={handleProceedToPassport}
              >
                <span>{s.viewPassport}</span>
                <ArrowRight size={17} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
