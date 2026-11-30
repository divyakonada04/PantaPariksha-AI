import { useState, useMemo, useCallback } from "react";
import {
  LandPlot,
  AlertTriangle,
  CheckCircle,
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
import { CROPS } from "../utils/cropData";
import { calculateCropMetrics, formatCurrency } from "../utils/calculations";
import { useFarmWorkflow } from "../context/useFarmWorkflow";

export default function LandPlanner({ t, language }) {
  const lp = t.landPlanner;
  const isTelugu = language === "te";

  const { farmProfile, cropPlan } = useFarmWorkflow();
  const totalLand = farmProfile.landArea || 5;

  // Plan A: Single crop taking full available land (defaults to currently planned crop)
  const [cropA, setCropA] = useState(cropPlan.cropId || "cotton");

  // Plan B: Dual crop (50% / 50%)
  const [cropB1, setCropB1] = useState(cropPlan.cropId || "cotton");
  const [acresB1, setAcresB1] = useState(Math.round((totalLand / 2) * 10) / 10);
  const [cropB2, setCropB2] = useState("maize");
  const [acresB2, setAcresB2] = useState(Math.round((totalLand - totalLand / 2) * 10) / 10);

  // Plan C: Custom tailored dual crop
  const [cropC1, setCropC1] = useState("groundnut");
  const [acresC1, setAcresC1] = useState(Math.round(totalLand * 0.7 * 10) / 10);
  const [cropC2, setCropC2] = useState("chilli");
  const [acresC2, setAcresC2] = useState(Math.round(totalLand * 0.3 * 10) / 10);

  // Crop lookup helper
  const getCrop = (id) => CROPS.find((c) => c.id === id) || CROPS[0];

  // Shared deterministic evaluator for any multi-crop allocation
  const evalPlan = useCallback(
    (allocations) => {
      let totalInv = 0;
      let totalRev = 0;
      let totalAcres = 0;

      allocations.forEach(({ cropId, acres }) => {
        const safeAcres = Math.max(0, Number(acres) || 0);
        const c = getCrop(cropId);
        const m = calculateCropMetrics({
          acres: safeAcres,
          seed: c.defaultSeed,
          fertilizer: c.defaultFertilizer,
          labour: c.defaultLabour,
          pesticides: c.defaultPesticides || 2500,
          machinery: c.defaultMachinery || 3500,
          irrigation: c.defaultIrrigation,
          other: c.defaultOther,
          expectedYield: c.defaultYield,
          expectedPrice: c.defaultPrice,
        });
        totalInv += m.totalInvestment;
        totalRev += m.estimatedRevenue;
        totalAcres += safeAcres;
      });

      const netBal = totalRev - totalInv;
      const roi = totalInv > 0 ? (netBal / totalInv) * 100 : 0;
      const roundedTotalAcres = Number(totalAcres.toFixed(1));
      const exceeds = roundedTotalAcres > Number(totalLand.toFixed(1));
      const remaining = Number((totalLand - roundedTotalAcres).toFixed(1));

      return {
        totalInvestment: totalInv,
        estimatedRevenue: totalRev,
        netBalance: netBal,
        totalAcres: roundedTotalAcres,
        remaining,
        roi: Math.round(roi),
        exceeds,
      };
    },
    [totalLand]
  );

  const planAMetrics = useMemo(() => {
    return evalPlan([{ cropId: cropA, acres: totalLand }]);
  }, [cropA, totalLand, evalPlan]);

  const planBMetrics = useMemo(() => {
    return evalPlan([
      { cropId: cropB1, acres: Math.max(0, Number(acresB1) || 0) },
      { cropId: cropB2, acres: Math.max(0, Number(acresB2) || 0) },
    ]);
  }, [cropB1, acresB1, cropB2, acresB2, evalPlan]);

  const planCMetrics = useMemo(() => {
    return evalPlan([
      { cropId: cropC1, acres: Math.max(0, Number(acresC1) || 0) },
      { cropId: cropC2, acres: Math.max(0, Number(acresC2) || 0) },
    ]);
  }, [cropC1, acresC1, cropC2, acresC2, evalPlan]);

  // Comparison chart data
  const comparisonData = useMemo(() => {
    return [
      {
        plan: isTelugu ? "ప్లాన్ A (ఒకే పంట)" : "Plan A (Mono)",
        Investment: planAMetrics.totalInvestment,
        Revenue: planAMetrics.estimatedRevenue,
        Net: planAMetrics.netBalance,
      },
      {
        plan: isTelugu ? "ప్లాన్ B (సగం/సగం)" : "Plan B (50/50)",
        Investment: planBMetrics.totalInvestment,
        Revenue: planBMetrics.estimatedRevenue,
        Net: planBMetrics.netBalance,
      },
      {
        plan: isTelugu ? "ప్లాన్ C (ప్రత్యేక)" : "Plan C (Mix)",
        Investment: planCMetrics.totalInvestment,
        Revenue: planCMetrics.estimatedRevenue,
        Net: planCMetrics.netBalance,
      },
    ];
  }, [planAMetrics, planBMetrics, planCMetrics, isTelugu]);

  return (
    <div className="landplanner-page-wrapper">
      <PageHeader
        eyebrow={t.eyebrow}
        title={lp.title}
        subtitle={lp.subtitle}
        icon={LandPlot}
      />

      {/* LAND OVERVIEW BANNER */}
      <div className="glass-panel land-summary-bar">
        <div className="land-summary-item">
          <span>{farmProfile.name} • {farmProfile.village}</span>
          <strong>{lp.totalLandAvailable} <span className="highlight-lime">{totalLand} {t.acres}</span></strong>
        </div>
        <p className="land-summary-hint">
          {lp.recommendation}
        </p>
      </div>

      {/* PLANS GRID */}
      <div className="plans-grid">
        {/* PLAN A */}
        <div className="glass-panel plan-card">
          <div className="plan-card-header">
            <h3>{lp.planA}</h3>
            <span className="plan-tag tag-mono">{isTelugu ? "ఒకే పంట" : "Single Crop"}</span>
          </div>

          <div className="plan-form-body">
            <div className="form-field-group">
              <label>{lp.crop1}</label>
              <select value={cropA} onChange={(e) => setCropA(e.target.value)}>
                {CROPS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {isTelugu ? c.nameTe : c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="plan-acreage-display">
              <span>{lp.totalAllocated}</span>
              <strong>{totalLand} / {totalLand} {t.acres}</strong>
            </div>

            <div className="plan-metrics-stack">
              <div className="p-metric-row">
                <span>{t.cropPlanner.totalInvestment}:</span>
                <strong>{formatCurrency(planAMetrics.totalInvestment)}</strong>
              </div>
              <div className="p-metric-row">
                <span>{t.cropPlanner.estimatedRevenue}:</span>
                <strong className="profit-text">{formatCurrency(planAMetrics.estimatedRevenue)}</strong>
              </div>
              <div className="p-metric-row highlight-net-row">
                <span>{t.cropPlanner.netBalance}:</span>
                <strong className={planAMetrics.netBalance >= 0 ? "highlight-lime" : "loss-text"}>
                  {formatCurrency(planAMetrics.netBalance)} ({planAMetrics.roi}%)
                </strong>
              </div>
            </div>
          </div>
        </div>

        {/* PLAN B */}
        <div className={`glass-panel plan-card ${planBMetrics.exceeds ? "plan-card-exceeded" : ""}`}>
          <div className="plan-card-header">
            <h3>{lp.planB}</h3>
            <span className="plan-tag tag-dual">{isTelugu ? "రెండు పంటలు" : "Diversified"}</span>
          </div>

          <div className="plan-form-body">
            <div className="form-row-2col">
              <div className="form-field-group">
                <label>{lp.crop1}</label>
                <select value={cropB1} onChange={(e) => setCropB1(e.target.value)}>
                  {CROPS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {isTelugu ? c.nameTe : c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-field-group">
                <label>{lp.acresCrop1}</label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  max={totalLand}
                  value={acresB1}
                  onChange={(e) => setAcresB1(Math.max(0, Number(e.target.value)))}
                />
              </div>
            </div>

            <div className="form-row-2col">
              <div className="form-field-group">
                <label>{lp.crop2}</label>
                <select value={cropB2} onChange={(e) => setCropB2(e.target.value)}>
                  {CROPS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {isTelugu ? c.nameTe : c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-field-group">
                <label>{lp.acresCrop2}</label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  max={totalLand}
                  value={acresB2}
                  onChange={(e) => setAcresB2(Math.max(0, Number(e.target.value)))}
                />
              </div>
            </div>

            <div className="plan-acreage-display">
              <span>{lp.totalAllocated}</span>
              <strong className={planBMetrics.exceeds ? "loss-text" : "highlight-lime"}>
                {planBMetrics.totalAcres} / {totalLand} {t.acres}
              </strong>
            </div>

            {planBMetrics.exceeds ? (
              <span className="error-text">
                <AlertTriangle size={13} /> {lp.exceedsError} (+{Math.abs(planBMetrics.remaining)} {t.acres})
              </span>
            ) : planBMetrics.remaining > 0 ? (
              <span style={{ fontSize: 11, color: "#a4bea9" }}>
                ✓ {lp.unallocatedBuffer || "Unallocated buffer"}: {planBMetrics.remaining} {t.acres}
              </span>
            ) : (
              <span style={{ fontSize: 11, color: "#c5e68b" }}>
                <CheckCircle size={12} style={{ display: "inline", marginRight: 3 }} />
                {isTelugu ? "భూమి 100% సమతుల్యంగా కేటాయించబడింది" : "100% Land Fully Allocated"}
              </span>
            )}

            <div className="plan-metrics-stack">
              <div className="p-metric-row">
                <span>{t.cropPlanner.totalInvestment}:</span>
                <strong>{formatCurrency(planBMetrics.totalInvestment)}</strong>
              </div>
              <div className="p-metric-row">
                <span>{t.cropPlanner.estimatedRevenue}:</span>
                <strong className="profit-text">{formatCurrency(planBMetrics.estimatedRevenue)}</strong>
              </div>
              <div className="p-metric-row highlight-net-row">
                <span>{t.cropPlanner.netBalance}:</span>
                <strong className={planBMetrics.netBalance >= 0 ? "highlight-lime" : "loss-text"}>
                  {formatCurrency(planBMetrics.netBalance)} ({planBMetrics.roi}%)
                </strong>
              </div>
            </div>
          </div>
        </div>

        {/* PLAN C */}
        <div className={`glass-panel plan-card ${planCMetrics.exceeds ? "plan-card-exceeded" : ""}`}>
          <div className="plan-card-header">
            <h3>{lp.planC}</h3>
            <span className="plan-tag tag-custom">{isTelugu ? "ప్రత్యేక నిష్పత్తి" : "Tailored Mix"}</span>
          </div>

          <div className="plan-form-body">
            <div className="form-row-2col">
              <div className="form-field-group">
                <label>{lp.crop1}</label>
                <select value={cropC1} onChange={(e) => setCropC1(e.target.value)}>
                  {CROPS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {isTelugu ? c.nameTe : c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-field-group">
                <label>{lp.acresCrop1}</label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  max={totalLand}
                  value={acresC1}
                  onChange={(e) => setAcresC1(Math.max(0, Number(e.target.value)))}
                />
              </div>
            </div>

            <div className="form-row-2col">
              <div className="form-field-group">
                <label>{lp.crop2}</label>
                <select value={cropC2} onChange={(e) => setCropC2(e.target.value)}>
                  {CROPS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {isTelugu ? c.nameTe : c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-field-group">
                <label>{lp.acresCrop2}</label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  max={totalLand}
                  value={acresC2}
                  onChange={(e) => setAcresC2(Math.max(0, Number(e.target.value)))}
                />
              </div>
            </div>

            <div className="plan-acreage-display">
              <span>{lp.totalAllocated}</span>
              <strong className={planCMetrics.exceeds ? "loss-text" : "highlight-lime"}>
                {planCMetrics.totalAcres} / {totalLand} {t.acres}
              </strong>
            </div>

            {planCMetrics.exceeds ? (
              <span className="error-text">
                <AlertTriangle size={13} /> {lp.exceedsError} (+{Math.abs(planCMetrics.remaining)} {t.acres})
              </span>
            ) : planCMetrics.remaining > 0 ? (
              <span style={{ fontSize: 11, color: "#a4bea9" }}>
                ✓ {lp.unallocatedBuffer || "Unallocated buffer"}: {planCMetrics.remaining} {t.acres}
              </span>
            ) : (
              <span style={{ fontSize: 11, color: "#c5e68b" }}>
                <CheckCircle size={12} style={{ display: "inline", marginRight: 3 }} />
                {isTelugu ? "భూమి 100% సమతుల్యంగా కేటాయించబడింది" : "100% Land Fully Allocated"}
              </span>
            )}

            <div className="plan-metrics-stack">
              <div className="p-metric-row">
                <span>{t.cropPlanner.totalInvestment}:</span>
                <strong>{formatCurrency(planCMetrics.totalInvestment)}</strong>
              </div>
              <div className="p-metric-row">
                <span>{t.cropPlanner.estimatedRevenue}:</span>
                <strong className="profit-text">{formatCurrency(planCMetrics.estimatedRevenue)}</strong>
              </div>
              <div className="p-metric-row highlight-net-row">
                <span>{t.cropPlanner.netBalance}:</span>
                <strong className={planCMetrics.netBalance >= 0 ? "highlight-lime" : "loss-text"}>
                  {formatCurrency(planCMetrics.netBalance)} ({planCMetrics.roi}%)
                </strong>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* COMPARATIVE VISUALIZATION */}
      <div className="glass-panel land-chart-panel" style={{ marginTop: 24 }}>
        <div className="panel-header-row">
          <h3>{lp.comparisonTitle}</h3>
          <span className="panel-subtext">{lp.chartTitle}</span>
        </div>

        <div style={{ width: "100%", height: 260 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={comparisonData} margin={{ top: 20, right: 30, left: 10, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
              <XAxis dataKey="plan" stroke="#b4c6b8" />
              <YAxis
                stroke="#b4c6b8"
                tickFormatter={(val) => `₹${Math.round(val / 1000)}k`}
              />
              <Tooltip
                formatter={(val) => [formatCurrency(val), ""]}
                contentStyle={{ background: "#102f22", borderRadius: 8, border: "none", color: "#fff" }}
              />
              <Legend />
              <Bar dataKey="Investment" fill="#e5a34f" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Revenue" fill="#6cb8cf" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Net" fill="#c5e68b" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
