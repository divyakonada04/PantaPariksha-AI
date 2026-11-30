import { useState, useMemo } from "react";
import {
  Activity,
  PlusCircle,
  Calendar,
  DollarSign,
  FileText,
  Trash2,
  AlertCircle,
  CheckCircle,
  Tag,
  PieChart as PieIcon,
  Sprout,
  ShieldAlert,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import PageHeader from "../components/PageHeader";
import { formatCurrency } from "../utils/calculations";
import { useFarmWorkflow } from "../context/useFarmWorkflow";

export default function CropTracker({ t, language }) {
  const tr = t.tracker;
  const isTelugu = language === "te";

  // Consume shared Crop Tracker state tied directly to Crop Planner budget
  const { tracker, cropPlan } = useFarmWorkflow();

  // Form state for new entry
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [category, setCategory] = useState(tr.categories[0]);
  const [stage, setStage] = useState(tr.stages ? tr.stages[0] : "Sowing");
  const [amount, setAmount] = useState("");
  const [observation, setObservation] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  // Add new entry
  const handleAddEntry = (e) => {
    e.preventDefault();
    const numAmount = Number(amount);

    if (!amount || isNaN(numAmount) || numAmount <= 0) {
      setError(isTelugu ? "దయచేసి సరైన మొత్తాన్ని నమోదు చేయండి (₹0 కంటే ఎక్కువ)" : "Please enter a valid expense amount greater than ₹0");
      return;
    }
    if (numAmount > 1000000) {
      setError(isTelugu ? "ఖర్చు మొత్తం గరిష్ట పరిమితి ₹10,00,000" : "Expense amount exceeds maximum limit of ₹10,00,000");
      return;
    }

    const newEntry = {
      id: `entry-${Date.now()}`,
      date: date || new Date().toISOString().split("T")[0],
      category,
      stage,
      amount: Math.round(numAmount),
      observation: observation.trim() || (isTelugu ? "సాధారణ పొలం పనులు పూర్తి" : "Routine weekly farm task"),
    };

    tracker.addEntry(newEntry);

    setAmount("");
    setObservation("");
    setError("");
    setSuccess(true);
    setTimeout(() => setSuccess(false), 2000);
  };

  // Expense by category data for chart
  const categoryChartData = useMemo(() => {
    const map = {};
    tracker.entries.forEach((e) => {
      const cleanCat = (e.category || "Other").split(" ")[0];
      map[cleanCat] = (map[cleanCat] || 0) + Number(e.amount || 0);
    });
    return Object.keys(map).map((k) => ({
      category: k,
      Amount: map[k],
    }));
  }, [tracker.entries]);

  return (
    <div className="croptracker-page-wrapper">
      <PageHeader
        eyebrow={t.eyebrow}
        title={tr.title}
        subtitle={tr.subtitle}
        icon={Activity}
      />

      {success && (
        <div className="alert-success-banner">
          <CheckCircle size={18} />
          <span>{t.saved}</span>
        </div>
      )}

      {/* BUDGET PROGRESS HERO STRIP */}
      <div className="glass-panel tracker-budget-hero">
        <div className="budget-hero-row">
          <div className="budget-hero-stat">
            <span className="stat-label">{tr.totalBudget}</span>
            <strong className="stat-val highlight-lime">{formatCurrency(tracker.budget)}</strong>
            <span className="stat-hint">
              {isTelugu ? (cropPlan.cropNameTe || cropPlan.cropName) : cropPlan.cropName} ({cropPlan.acres} {t.acres})
            </span>
          </div>

          <div className="budget-hero-stat">
            <span className="stat-label">{tr.totalSpent}</span>
            <strong className={`stat-val ${tracker.isOverBudget ? "loss-text" : "profit-text"}`}>
              {formatCurrency(tracker.totalSpent)}
            </strong>
            <span className="stat-hint">{tracker.entries.length} {isTelugu ? "నమోదులు" : "logged items"}</span>
          </div>

          <div className="budget-hero-stat">
            <span className="stat-label">{tr.remainingBudget}</span>
            <strong className={`stat-val ${tracker.isOverBudget ? "loss-text" : "highlight-lime"}`}>
              {formatCurrency(tracker.remaining)}
            </strong>
            <span className="stat-hint">
              {tracker.isOverBudget
                ? (isTelugu ? "బడ్జెట్ పరిమితి దాటింది" : "Deficit / Exceeded")
                : (isTelugu ? "లభ్యమైన నిధులు" : "Available buffer")}
            </span>
          </div>

          <div className="budget-progress-gauge">
            <div className="gauge-label-row">
              <span>{tr.usagePct}</span>
              <strong className={tracker.isOverBudget ? "loss-text" : ""}>{tracker.usagePct}%</strong>
            </div>
            <div className="progress-bar-track">
              <div
                className={`progress-bar-fill ${tracker.isOverBudget ? "fill-warn" : tracker.usagePct > 80 ? "fill-warn" : "fill-normal"}`}
                style={{ width: `${Math.min(100, tracker.usagePct)}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="tracker-grid-layout">
        {/* LOG FORM */}
        <div className="glass-panel tracker-form-card">
          <div className="panel-header-row">
            <div className="panel-title-with-icon">
              <PlusCircle size={20} className="icon-lime" />
              <h3>{tr.addEntry}</h3>
            </div>
          </div>

          <form onSubmit={handleAddEntry} className="tracker-form">
            <div className="form-field-group">
              <label htmlFor="expDate">
                <Calendar size={13} style={{ display: "inline", marginRight: 4 }} />
                {tr.date} *
              </label>
              <input
                id="expDate"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>

            <div className="form-row-2col">
              <div className="form-field-group">
                <label htmlFor="expCategory">
                  <Tag size={13} style={{ display: "inline", marginRight: 4 }} />
                  {tr.category} *
                </label>
                <select
                  id="expCategory"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {tr.categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              {tr.stages && (
                <div className="form-field-group">
                  <label htmlFor="expStage">
                    <Sprout size={13} style={{ display: "inline", marginRight: 4 }} />
                    {tr.stage || "Growth Stage"}
                  </label>
                  <select
                    id="expStage"
                    value={stage}
                    onChange={(e) => setStage(e.target.value)}
                  >
                    {tr.stages.map((stg) => (
                      <option key={stg} value={stg}>
                        {stg}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="form-field-group">
              <label htmlFor="expAmount">
                <DollarSign size={13} style={{ display: "inline", marginRight: 4 }} />
                {tr.amount} *
              </label>
              <input
                id="expAmount"
                type="number"
                step="50"
                min="10"
                max="1000000"
                placeholder="e.g. 3500"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  setError("");
                }}
                className={error ? "input-error" : ""}
              />
              {error && (
                <span className="error-text">
                  <AlertCircle size={13} /> {error}
                </span>
              )}
            </div>

            <div className="form-field-group">
              <label htmlFor="expObs">
                <FileText size={13} style={{ display: "inline", marginRight: 4 }} />
                {tr.observation}
              </label>
              <textarea
                id="expObs"
                rows="3"
                placeholder={tr.observationPlaceholder}
                value={observation}
                onChange={(e) => setObservation(e.target.value)}
              />
            </div>

            <button type="submit" className="btn-primary" style={{ width: "100%", marginTop: 10 }}>
              <PlusCircle size={16} />
              <span>{tr.addBtn}</span>
            </button>
          </form>

          {/* SPENDING BY CATEGORY BAR CHART */}
          {categoryChartData.length > 0 && (
            <div className="chart-wrapper-box" style={{ marginTop: 24 }}>
              <span className="chart-label">
                <PieIcon size={14} style={{ display: "inline", marginRight: 4 }} />
                {isTelugu ? "వర్గాల వారీగా ఖర్చులు" : "Spend by Category"}
              </span>
              <div style={{ width: "100%", height: 160 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryChartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                    <XAxis dataKey="category" stroke="#b4c6b8" tick={{ fontSize: 11 }} />
                    <YAxis stroke="#b4c6b8" tick={{ fontSize: 11 }} />
                    <Tooltip
                      formatter={(val) => [formatCurrency(val), ""]}
                      contentStyle={{ background: "#102f22", borderRadius: 8, border: "none", color: "#fff" }}
                    />
                    <Bar dataKey="Amount" fill="#c5e68b" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>

        {/* EXPENSE HISTORY LIST */}
        <div className="glass-panel tracker-history-card">
          <div className="panel-header-row">
            <div>
              <h3>{tr.expenseHistory}</h3>
              <span className="panel-subtext">
                {tracker.isOverBudget ? (
                  <span className="loss-text">
                    <ShieldAlert size={12} style={{ display: "inline", marginRight: 3 }} />
                    {tr.budgetWarning || "Budget Deficit Warning"}
                  </span>
                ) : (
                  <span className="profit-text">
                    ✓ {tr.budgetSafe || "Within Planned Budget"}
                  </span>
                )}
              </span>
            </div>
            <span className="info-badge">{tracker.entries.length} {isTelugu ? "నమోదులు" : "Records"}</span>
          </div>

          {tracker.entries.length === 0 ? (
            <div className="empty-state-box">
              <Activity size={36} style={{ opacity: 0.5, marginBottom: 10 }} />
              <p>{tr.noEntries}</p>
            </div>
          ) : (
            <div className="tracker-timeline-list">
              {tracker.entries.map((item) => (
                <div key={item.id} className="timeline-item-card">
                  <div className="timeline-left-meta">
                    <span className="timeline-date">{item.date}</span>
                    <span className="timeline-category-badge">{item.category}</span>
                    {item.stage && (
                      <span style={{ fontSize: 10, color: "#c5e68b", background: "rgba(197, 230, 139, 0.15)", padding: "2px 6px", borderRadius: 4, display: "inline-block", marginTop: 4 }}>
                        {item.stage}
                      </span>
                    )}
                  </div>

                  <div className="timeline-body">
                    <p className="timeline-obs">{item.observation}</p>
                  </div>

                  <div className="timeline-right-amount">
                    <strong className="timeline-amount">{formatCurrency(item.amount)}</strong>
                    <button
                      type="button"
                      className="delete-item-btn"
                      onClick={() => tracker.deleteEntry(item.id)}
                      title={tr.delete}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
