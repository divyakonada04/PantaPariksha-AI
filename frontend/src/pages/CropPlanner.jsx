import { useState, useMemo } from "react";
import {
  Wheat,
  PieChart as PieChartIcon,
  ShieldAlert,
  Save,
  CheckCircle,
  Scale,
  AlertTriangle,
  RotateCcw,
  Droplets,
  Layers,
  Sparkles,
} from "lucide-react";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import PageHeader from "../components/PageHeader";
import { CROPS } from "../utils/cropData";
import { formatCurrency, checkCropSuitability, calculateCropMetrics } from "../utils/calculations";
import { useFarmWorkflow } from "../context/useFarmWorkflow";

const PIE_COLORS = ["#c5e68b", "#77ad50", "#2c643e", "#e5a34f", "#6cb8cf", "#8e44ad", "#d35400"];

export default function CropPlanner({ t, language, setActivePage }) {
  const p = t.cropPlanner;
  const isTelugu = language === "te";

  const { farmProfile, cropPlan, updateCropPlan } = useFarmWorkflow();

  const [selectedCropId, setSelectedCropId] = useState(cropPlan.cropId || "cotton");
  const [acres, setAcres] = useState(cropPlan.acres || Math.min(3, farmProfile.landArea || 5));

  // Per-acre expenses (7 core farm categories)
  const [seed, setSeed] = useState(cropPlan.seed || 2200);
  const [fertilizer, setFertilizer] = useState(cropPlan.fertilizer || 6500);
  const [labour, setLabour] = useState(cropPlan.labour || 12000);
  const [pesticides, setPesticides] = useState(cropPlan.pesticides || 4500);
  const [machinery, setMachinery] = useState(cropPlan.machinery || 4000);
  const [irrigation, setIrrigation] = useState(cropPlan.irrigation || 2500);
  const [other, setOther] = useState(cropPlan.other || 2800);

  // Production assumptions
  const [expectedYield, setExpectedYield] = useState(cropPlan.expectedYield || 11);
  const [expectedPrice, setExpectedPrice] = useState(cropPlan.expectedPrice || 7520);

  const [saveSuccess, setSaveSuccess] = useState(false);

  const activeCropMeta = useMemo(
    () => CROPS.find((c) => c.id === selectedCropId) || CROPS[0],
    [selectedCropId]
  );

  // Multi-factor suitability check based on farm profile (soil, water, holding)
  const suitability = useMemo(
    () => checkCropSuitability(activeCropMeta, farmProfile),
    [activeCropMeta, farmProfile]
  );

  // Load benchmarks when crop chip is clicked
  const handleSelectCrop = (crop) => {
    setSelectedCropId(crop.id);
    setSeed(crop.defaultSeed);
    setFertilizer(crop.defaultFertilizer);
    setLabour(crop.defaultLabour);
    setPesticides(crop.defaultPesticides || 2500);
    setMachinery(crop.defaultMachinery || 3500);
    setIrrigation(crop.defaultIrrigation || 2000);
    setOther(crop.defaultOther || 2000);
    setExpectedYield(crop.defaultYield);
    setExpectedPrice(crop.defaultPrice);
  };

  const handleResetDefaults = () => {
    if (activeCropMeta) {
      handleSelectCrop(activeCropMeta);
    }
  };

  // Shared deterministic financial calculations
  const metrics = useMemo(() => {
    return calculateCropMetrics({
      acres,
      seed,
      fertilizer,
      labour,
      pesticides,
      machinery,
      irrigation,
      other,
      expectedYield,
      expectedPrice,
    });
  }, [acres, seed, fertilizer, labour, pesticides, machinery, irrigation, other, expectedYield, expectedPrice]);

  // Save plan into shared context and localStorage
  const handleSavePlan = () => {
    const updatedPlan = {
      cropId: selectedCropId,
      cropName: activeCropMeta.name,
      cropNameTe: activeCropMeta.nameTe,
      acres: Math.max(0.1, Number(acres) || 1),
      seed: Math.max(0, Number(seed) || 0),
      fertilizer: Math.max(0, Number(fertilizer) || 0),
      labour: Math.max(0, Number(labour) || 0),
      pesticides: Math.max(0, Number(pesticides) || 0),
      machinery: Math.max(0, Number(machinery) || 0),
      irrigation: Math.max(0, Number(irrigation) || 0),
      other: Math.max(0, Number(other) || 0),
      expectedYield: Math.max(0.1, Number(expectedYield) || 1),
      expectedPrice: Math.max(1, Number(expectedPrice) || 1),
    };

    updateCropPlan(updatedPlan);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2500);
  };

  const handleSaveAndStressTest = () => {
    handleSavePlan();
    setTimeout(() => {
      setActivePage("Stress Test");
    }, 350);
  };

  // Expense distribution chart data
  const expenseChartData = useMemo(() => {
    const safeAcres = Math.max(0.1, Number(acres) || 1);
    return [
      { name: isTelugu ? "విత్తనాలు" : "Seed", value: seed * safeAcres },
      { name: isTelugu ? "ఎరువులు" : "Fertilizer", value: fertilizer * safeAcres },
      { name: isTelugu ? "కూలీలు" : "Labour", value: labour * safeAcres },
      { name: isTelugu ? "పురుగుమందులు" : "Pesticides", value: pesticides * safeAcres },
      { name: isTelugu ? "యంత్రాలు" : "Machinery", value: machinery * safeAcres },
      { name: isTelugu ? "నీరు/కరెంట్" : "Irrigation", value: irrigation * safeAcres },
      { name: isTelugu ? "ఇతర ఖర్చులు" : "Other", value: other * safeAcres },
    ];
  }, [seed, fertilizer, labour, pesticides, machinery, irrigation, other, acres, isTelugu]);

  const exceedsFarmLand = Number(acres) > (farmProfile.landArea || 5);

  return (
    <div className="planner-page-wrapper">
      <PageHeader
        eyebrow={t.eyebrow}
        title={p.title}
        subtitle={p.subtitle}
        icon={Wheat}
      />

      {saveSuccess && (
        <div className="alert-success-banner">
          <CheckCircle size={18} />
          <span>{t.saved}</span>
        </div>
      )}

      {/* CROP SELECTOR CHIPS */}
      <div className="glass-panel crop-selector-panel">
        <div className="crop-selector-header">
          <h3>{p.selectCrop}</h3>
          <span className="info-badge">
            {farmProfile.name} • {farmProfile.landArea} {t.acres} ({farmProfile.waterAvailability} {isTelugu ? "నీటి వసతి" : "water"})
          </span>
        </div>

        <div className="crop-chips-grid">
          {CROPS.map((crop) => {
            const isSelected = crop.id === selectedCropId;
            return (
              <button
                key={crop.id}
                type="button"
                className={`crop-chip-card ${isSelected ? "selected-chip" : ""}`}
                onClick={() => handleSelectCrop(crop)}
              >
                <div className="crop-chip-top">
                  <h4>{isTelugu ? crop.nameTe : crop.name}</h4>
                  <span className={`risk-tag tag-${crop.riskLevel.toLowerCase().replace(" ", "-")}`}>
                    {isTelugu ? crop.riskLevelTe : crop.riskLevel}
                  </span>
                </div>
                <p className="crop-chip-desc">{isTelugu ? crop.descriptionTe : crop.description}</p>
                <div className="crop-chip-details">
                  <span>⏱ {isTelugu ? crop.seasonTe : crop.season}</span>
                  <span>💧 {isTelugu ? crop.waterReqTe : crop.waterReq}</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* SUITABILITY & RECOMMENDATION ACCORDION BAR */}
        <div
          style={{
            marginTop: 14,
            padding: "12px 16px",
            borderRadius: 10,
            fontSize: 12.5,
            display: "flex",
            flexDirection: "column",
            gap: 6,
            background:
              suitability.recommendationLevel === "good"
                ? "rgba(119, 173, 80, 0.18)"
                : suitability.recommendationLevel === "moderate"
                ? "rgba(229, 163, 79, 0.18)"
                : "rgba(220, 53, 69, 0.18)",
            border: `1px solid ${
              suitability.recommendationLevel === "good"
                ? "#77ad50"
                : suitability.recommendationLevel === "moderate"
                ? "#e5a34f"
                : "#dc3545"
            }`,
            color: "#ffffff",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Sparkles size={16} className="icon-lime" />
              <strong>
                {p.recommendationScore}: {suitability.score}/100 —{" "}
                <span style={{ color: suitability.recommendationLevel === "good" ? "#c5e68b" : "#fca5a5" }}>
                  {suitability.recommendationLevel === "good"
                    ? (isTelugu ? "అత్యంత అనుకూలమైనది" : "Recommended Choice")
                    : suitability.recommendationLevel === "moderate"
                    ? (isTelugu ? "మధ్యస్థ అనుకూలత" : "Moderate Compatibility")
                    : (isTelugu ? "అధిక రిస్క్ / జాగ్రత్త" : "High Risk Exposure")}
                </span>
              </strong>
            </div>

            <span style={{ fontSize: 11, color: "#a4bea9" }}>
              {farmProfile.soilType} • {farmProfile.waterAvailability}
            </span>
          </div>

          <div style={{ display: "flex", gap: 16, flexWrap: "wrap", fontSize: 11.5, color: "#e0ece2", marginTop: 4 }}>
            <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <Droplets size={13} style={{ color: suitability.waterCompatible ? "#c5e68b" : "#ff9b9b" }} />
              {isTelugu ? suitability.statusTe : suitability.statusEn}
            </span>
            <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <Layers size={13} style={{ color: suitability.soilCompatible ? "#c5e68b" : "#ff9b9b" }} />
              {isTelugu ? suitability.soilStatusTe : suitability.soilStatusEn}
            </span>
          </div>
        </div>
      </div>

      <div className="planner-layout-grid">
        {/* INPUTS COLUMN */}
        <div className="glass-panel planner-inputs-card">
          <div className="panel-header-row">
            <h3>{p.expenseBreakdown}</h3>
            <button
              type="button"
              className="text-cancel-btn"
              onClick={handleResetDefaults}
              title="Reset to benchmark agricultural standards"
            >
              <RotateCcw size={13} style={{ display: "inline", marginRight: 4 }} />
              {t.reset}
            </button>
          </div>

          <div className="planner-form">
            {/* ACREAGE */}
            <div className="form-field-group highlight-field">
              <label htmlFor="acres">
                {p.enterAcreage} ({t.acres}) *
              </label>
              <input
                id="acres"
                type="number"
                step="0.5"
                min="0.5"
                max={farmProfile.landArea || 50}
                value={acres}
                onChange={(e) => setAcres(Math.max(0.1, Number(e.target.value)))}
                className={exceedsFarmLand ? "input-error" : ""}
              />
              <span className="field-hint">
                {isTelugu ? "సాగు భూమి పరిమితి" : "Holding capacity"}: {farmProfile.landArea} {t.acres} ({farmProfile.village})
              </span>
              {exceedsFarmLand && (
                <span className="error-text">
                  <AlertTriangle size={13} /> {p.exceedsLimit || t.landPlanner.exceedsError}
                </span>
              )}
            </div>

            {/* EXPENSES ROW 1: SEED & FERTILIZER */}
            <div className="form-row-2col">
              <div className="form-field-group">
                <label htmlFor="seed">{p.seed} (₹/{t.acres})</label>
                <input
                  id="seed"
                  type="number"
                  step="100"
                  min="0"
                  value={seed}
                  onChange={(e) => setSeed(Math.max(0, Number(e.target.value)))}
                />
              </div>

              <div className="form-field-group">
                <label htmlFor="fertilizer">{p.fertilizer} (₹/{t.acres})</label>
                <input
                  id="fertilizer"
                  type="number"
                  step="100"
                  min="0"
                  value={fertilizer}
                  onChange={(e) => setFertilizer(Math.max(0, Number(e.target.value)))}
                />
              </div>
            </div>

            {/* EXPENSES ROW 2: LABOUR & PESTICIDES */}
            <div className="form-row-2col">
              <div className="form-field-group">
                <label htmlFor="labour">{p.labour} (₹/{t.acres})</label>
                <input
                  id="labour"
                  type="number"
                  step="500"
                  min="0"
                  value={labour}
                  onChange={(e) => setLabour(Math.max(0, Number(e.target.value)))}
                />
              </div>

              <div className="form-field-group">
                <label htmlFor="pesticides">{p.pesticides} (₹/{t.acres})</label>
                <input
                  id="pesticides"
                  type="number"
                  step="200"
                  min="0"
                  value={pesticides}
                  onChange={(e) => setPesticides(Math.max(0, Number(e.target.value)))}
                />
              </div>
            </div>

            {/* EXPENSES ROW 3: MACHINERY & IRRIGATION */}
            <div className="form-row-2col">
              <div className="form-field-group">
                <label htmlFor="machinery">{p.machinery} (₹/{t.acres})</label>
                <input
                  id="machinery"
                  type="number"
                  step="200"
                  min="0"
                  value={machinery}
                  onChange={(e) => setMachinery(Math.max(0, Number(e.target.value)))}
                />
              </div>

              <div className="form-field-group">
                <label htmlFor="irrigation">{p.irrigation} (₹/{t.acres})</label>
                <input
                  id="irrigation"
                  type="number"
                  step="200"
                  min="0"
                  value={irrigation}
                  onChange={(e) => setIrrigation(Math.max(0, Number(e.target.value)))}
                />
              </div>
            </div>

            {/* EXPENSES ROW 4: OTHER FARMING COSTS */}
            <div className="form-field-group">
              <label htmlFor="other">{p.other} (₹/{t.acres})</label>
              <input
                id="other"
                type="number"
                step="200"
                min="0"
                value={other}
                onChange={(e) => setOther(Math.max(0, Number(e.target.value)))}
              />
            </div>

            <div className="form-divider" />

            {/* PRODUCTION EXPECTATIONS */}
            <h4 style={{ color: "#d5f29e", fontSize: 13, marginBottom: 12 }}>{p.productionForecast}</h4>

            <div className="form-row-2col">
              <div className="form-field-group">
                <label htmlFor="yield">{p.expectedYield}</label>
                <input
                  id="yield"
                  type="number"
                  step="0.5"
                  min="0.1"
                  value={expectedYield}
                  onChange={(e) => setExpectedYield(Math.max(0.1, Number(e.target.value)))}
                />
              </div>

              <div className="form-field-group">
                <label htmlFor="price">{p.expectedPrice}</label>
                <input
                  id="price"
                  type="number"
                  step="50"
                  min="1"
                  value={expectedPrice}
                  onChange={(e) => setExpectedPrice(Math.max(1, Number(e.target.value)))}
                />
              </div>
            </div>
          </div>
        </div>

        {/* RESULTS & CALCULATIONS COLUMN */}
        <div className="planner-results-column">
          <div className="glass-panel planner-summary-card">
            <div className="summary-card-header">
              <h3>{p.summaryTitle}</h3>
              <span className={`status-pill ${metrics.isProfitable ? "pill-profit" : "pill-loss"}`}>
                {metrics.isProfitable ? p.profitable : p.unprofitable}
              </span>
            </div>

            {/* 4 SUMMARY METRICS */}
            <div className="planner-metrics-grid">
              <div className="metric-box">
                <span className="metric-title">{p.totalInvestment}</span>
                <span className="metric-val">{formatCurrency(metrics.totalInvestment)}</span>
                <span className="metric-sub">{acres} {t.acres} @ {formatCurrency(metrics.costPerAcre)}/ac</span>
              </div>

              <div className="metric-box">
                <span className="metric-title">{p.expectedProduction}</span>
                <span className="metric-val">{metrics.expectedProduction} {t.quintal}</span>
                <span className="metric-sub">{expectedYield} Q/ac</span>
              </div>

              <div className="metric-box highlight-rev">
                <span className="metric-title">{p.estimatedRevenue}</span>
                <span className="metric-val">{formatCurrency(metrics.estimatedRevenue)}</span>
                <span className="metric-sub">@ {formatCurrency(expectedPrice)}/{t.quintal}</span>
              </div>

              <div className={`metric-box ${metrics.isProfitable ? "highlight-net" : "highlight-loss"}`}>
                <span className="metric-title">{p.netBalance}</span>
                <span className="metric-val">{formatCurrency(metrics.netBalance)}</span>
                <span className="metric-sub">{metrics.roiPercent}% ROI</span>
              </div>
            </div>

            {/* BREAK-EVEN RECOVERY TARGET CARD */}
            <div className="break-even-banner">
              <div className="be-left">
                <Scale size={24} className="be-icon" />
                <div>
                  <strong>{p.breakEvenPrice}: {formatCurrency(metrics.breakEvenPrice)}/{t.quintal}</strong>
                  <p>
                    {isTelugu
                      ? "మీరు పెట్టిన మొత్తం పెట్టుబడి తిరిగి రావడానికి క్వింటాలుకు ఈ ధర కంటే ఎక్కువ అమ్మాలి."
                      : "Minimum selling rate per quintal to cover all production costs and prevent debt."}
                  </p>
                </div>
              </div>
            </div>

            {/* EXPENSE BREAKDOWN PIE CHART */}
            <div className="chart-wrapper-box">
              <span className="chart-label">
                <PieChartIcon size={14} style={{ display: "inline", marginRight: 5 }} />
                {isTelugu ? "ఖర్చుల విభజన (ఎకరాల మొత్తం)" : "Expense Category Distribution"}
              </span>
              <div style={{ width: "100%", height: 180 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={expenseChartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={75}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {expenseChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val) => [formatCurrency(val), ""]}
                      contentStyle={{ background: "#102f22", borderRadius: 8, border: "none", color: "#fff" }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="chart-legend-grid">
                {expenseChartData.map((entry, i) => (
                  <div key={entry.name} className="legend-item">
                    <span className="legend-dot" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                    <span className="legend-name">{entry.name}:</span>
                    <strong className="legend-val">{formatCurrency(entry.value)}</strong>
                  </div>
                ))}
              </div>
            </div>

            {/* ACTION BUTTONS */}
            <div className="planner-action-bar">
              <button type="button" className="btn-secondary" onClick={handleSavePlan}>
                <Save size={16} />
                <span>{t.save}</span>
              </button>
              <button type="button" className="btn-primary" onClick={handleSaveAndStressTest}>
                <ShieldAlert size={16} />
                <span>{p.savePlanBtn}</span>
              </button>
            </div>

            {/* DISCLAIMER */}
            <p className="small-disclaimer-text">
              <AlertTriangle size={13} style={{ display: "inline", marginRight: 4 }} />
              {p.disclaimerNotice}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
