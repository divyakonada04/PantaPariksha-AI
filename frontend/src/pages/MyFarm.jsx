import { useState } from "react";
import {
  Sprout,
  CheckCircle,
  Edit3,
  MapPin,
  Droplets,
  Layers,
  Globe,
  Save,
  AlertCircle,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";
import PageHeader from "../components/PageHeader";
import { useFarmWorkflow } from "../context/useFarmWorkflow";

export default function MyFarm({ t, language, setActivePage }) {
  const { farmProfile, updateFarmProfile } = useFarmWorkflow();

  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState(farmProfile);
  const [errors, setErrors] = useState({});
  const [saveSuccess, setSaveSuccess] = useState(false);

  const m = t.myFarm;
  const isTelugu = language === "te";

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === "landArea" ? (value === "" ? "" : Number(value)) : value,
    }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: null }));
    }
  };

  const validate = () => {
    const newErrors = {};
    const trimmedName = (formData.name || "").trim();
    const trimmedVillage = (formData.village || "").trim();
    const trimmedDistrict = (formData.district || "").trim();
    const numLand = Number(formData.landArea);

    if (!trimmedName || trimmedName.length < 2) {
      newErrors.name = isTelugu
        ? "దయచేసి సరైన రైతు పేరును నమోదు చేయండి (కనీసం 2 అక్షరాలు)"
        : "Farmer name is required (minimum 2 characters)";
    }
    if (!trimmedVillage || trimmedVillage.length < 2) {
      newErrors.village = isTelugu
        ? "గ్రామం పేరు తప్పనిసరి"
        : "Village is required";
    }
    if (!trimmedDistrict || trimmedDistrict.length < 2) {
      newErrors.district = isTelugu
        ? "జిల్లా పేరు తప్పనిసరి"
        : "District is required";
    }
    if (!formData.landArea || isNaN(numLand) || numLand <= 0) {
      newErrors.landArea = isTelugu
        ? "సాగు భూమి 0 కంటే ఎక్కువ ఉండాలి"
        : "Land area must be greater than 0 acres";
    } else if (numLand > 5000) {
      newErrors.landArea = isTelugu
        ? "సాగు భూమి గరిష్ట పరిమితి 5000 ఎకరాలు"
        : "Land area exceeds reasonable limit (5,000 acres)";
    }
    if (!formData.soilType) {
      newErrors.soilType = isTelugu
        ? "దయచేసి నేల రకాన్ని ఎంచుకోండి"
        : "Please select a soil type";
    }
    if (!formData.irrigationSource) {
      newErrors.irrigationSource = isTelugu
        ? "దయచేసి నీటి వనరును ఎంచుకోండి"
        : "Please select an irrigation source";
    }
    if (!formData.waterAvailability) {
      newErrors.waterAvailability = isTelugu
        ? "దయచేసి నీటి లభ్యతను ఎంచుకోండి"
        : "Please select water availability";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!validate()) return;

    // Clean data payload
    const sanitizedProfile = {
      ...formData,
      name: formData.name.trim(),
      village: formData.village.trim(),
      district: formData.district.trim(),
      landArea: Number(formData.landArea),
      previousCrops: (formData.previousCrops || "").trim(),
    };

    // Save profile data into workflow context and localStorage.
    // CRITICAL: Must NEVER alter the application's active UI language!
    updateFarmProfile(sanitizedProfile);

    setIsEditing(false);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  const handleCancel = () => {
    setFormData(farmProfile);
    setErrors({});
    setIsEditing(false);
  };

  return (
    <div className="farm-page-wrapper">
      <PageHeader
        eyebrow={t.eyebrow}
        title={m.title}
        subtitle={m.subtitle}
        icon={Sprout}
      />

      {saveSuccess && (
        <div className="alert-success-banner">
          <CheckCircle size={18} />
          <span>{t.saved}</span>
        </div>
      )}

      <div className="farm-grid-layout">
        {/* VERIFIED REGISTRY SUMMARY VIEW */}
        <div className="glass-panel farm-overview-card">
          <div className="panel-header-row">
            <div className="panel-title-with-icon">
              <div className="panel-badge-icon">
                <ShieldCheck size={20} />
              </div>
              <div>
                <h3>{m.savedCardTitle}</h3>
                <span className="panel-subtext">
                  {farmProfile.name} • {farmProfile.village}, {farmProfile.district}
                </span>
              </div>
            </div>

            {!isEditing && (
              <button
                type="button"
                className="action-pill-button"
                onClick={() => {
                  setFormData(farmProfile);
                  setErrors({});
                  setIsEditing(true);
                }}
              >
                <Edit3 size={15} />
                <span>{m.editBtn}</span>
              </button>
            )}
          </div>

          <div className="farm-info-grid">
            <div className="info-stat-pill">
              <span className="stat-label">{m.landArea}</span>
              <strong className="stat-value highlight-lime">
                {farmProfile.landArea} {t.acres}
              </strong>
            </div>

            <div className="info-stat-pill">
              <span className="stat-label">
                <MapPin size={13} style={{ display: "inline", marginRight: 4 }} />
                {m.village} & {m.district}
              </span>
              <strong className="stat-value">
                {farmProfile.village}, {farmProfile.district}
              </strong>
            </div>

            <div className="info-stat-pill">
              <span className="stat-label">
                <Layers size={13} style={{ display: "inline", marginRight: 4 }} />
                {m.soilType}
              </span>
              <strong className="stat-value">{farmProfile.soilType}</strong>
            </div>

            <div className="info-stat-pill">
              <span className="stat-label">
                <Droplets size={13} style={{ display: "inline", marginRight: 4 }} />
                {m.irrigation}
              </span>
              <strong className="stat-value">{farmProfile.irrigationSource}</strong>
            </div>

            <div className="info-stat-pill">
              <span className="stat-label">{m.waterAvailability}</span>
              <strong className="stat-value">{farmProfile.waterAvailability}</strong>
            </div>

            <div className="info-stat-pill">
              <span className="stat-label">{m.previousCrops}</span>
              <strong className="stat-value">{farmProfile.previousCrops || (isTelugu ? "ఏమీ లేవు" : "None")}</strong>
            </div>

            <div className="info-stat-pill">
              <span className="stat-label">
                <Globe size={13} style={{ display: "inline", marginRight: 4 }} />
                {m.preferredLang}
              </span>
              <strong className="stat-value">
                {farmProfile.preferredLanguage === "te" ? "తెలుగు (Telugu)" : "English"}
              </strong>
            </div>
          </div>

          <div className="farm-card-footer-cta">
            <p>
              {isTelugu
                ? "నమోదు చేసిన భూమి మరియు నీటి వివరాలు క్రాప్ ప్లానర్ మరియు రిస్క్ పరీక్షలో స్వయంచాలకంగా ఉపయోగించబడతాయి."
                : "These farm attributes are automatically piped into your Crop Planner, Land Planner, and Stress Test calculations."}
            </p>
            <button
              type="button"
              className="secondary-forward-button"
              onClick={() => setActivePage("Crop Planner")}
            >
              <span>{t.pages["Crop Planner"]}</span>
              <ArrowRight size={16} />
            </button>
          </div>
        </div>

        {/* EDIT PROFILE FORM (MODAL/CARD) */}
        {isEditing && (
          <div className="glass-panel farm-form-panel">
            <div className="panel-header-row">
              <h3>{isTelugu ? "రైతు వివరాలను సవరించండి" : "Update Farm Profile"}</h3>
              <button
                type="button"
                className="text-cancel-btn"
                onClick={handleCancel}
              >
                {t.cancel}
              </button>
            </div>

            <form onSubmit={handleSave} className="farm-form">
              <div className="form-row-2col">
                <div className="form-field-group">
                  <label htmlFor="name">{m.name} *</label>
                  <input
                    id="name"
                    name="name"
                    type="text"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder={m.namePlaceholder}
                    className={errors.name ? "input-error" : ""}
                  />
                  {errors.name && (
                    <span className="error-text">
                      <AlertCircle size={13} /> {errors.name}
                    </span>
                  )}
                </div>

                <div className="form-field-group">
                  <label htmlFor="landArea">{m.landArea} *</label>
                  <input
                    id="landArea"
                    name="landArea"
                    type="number"
                    step="0.5"
                    min="0.5"
                    max="5000"
                    value={formData.landArea}
                    onChange={handleChange}
                    className={errors.landArea ? "input-error" : ""}
                  />
                  {errors.landArea && (
                    <span className="error-text">
                      <AlertCircle size={13} /> {errors.landArea}
                    </span>
                  )}
                </div>
              </div>

              <div className="form-row-2col">
                <div className="form-field-group">
                  <label htmlFor="village">{m.village} *</label>
                  <input
                    id="village"
                    name="village"
                    type="text"
                    value={formData.village}
                    onChange={handleChange}
                    placeholder={m.villagePlaceholder}
                    className={errors.village ? "input-error" : ""}
                  />
                  {errors.village && (
                    <span className="error-text">
                      <AlertCircle size={13} /> {errors.village}
                    </span>
                  )}
                </div>

                <div className="form-field-group">
                  <label htmlFor="district">{m.district} *</label>
                  <input
                    id="district"
                    name="district"
                    type="text"
                    value={formData.district}
                    onChange={handleChange}
                    placeholder={m.districtPlaceholder}
                    className={errors.district ? "input-error" : ""}
                  />
                  {errors.district && (
                    <span className="error-text">
                      <AlertCircle size={13} /> {errors.district}
                    </span>
                  )}
                </div>
              </div>

              <div className="form-row-2col">
                <div className="form-field-group">
                  <label htmlFor="soilType">{m.soilType}</label>
                  <select
                    id="soilType"
                    name="soilType"
                    value={formData.soilType}
                    onChange={handleChange}
                  >
                    {m.soilOptions.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                  {errors.soilType && (
                    <span className="error-text">
                      <AlertCircle size={13} /> {errors.soilType}
                    </span>
                  )}
                </div>

                <div className="form-field-group">
                  <label htmlFor="irrigationSource">{m.irrigation}</label>
                  <select
                    id="irrigationSource"
                    name="irrigationSource"
                    value={formData.irrigationSource}
                    onChange={handleChange}
                  >
                    {m.irrigationOptions.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                  {errors.irrigationSource && (
                    <span className="error-text">
                      <AlertCircle size={13} /> {errors.irrigationSource}
                    </span>
                  )}
                </div>
              </div>

              <div className="form-row-2col">
                <div className="form-field-group">
                  <label htmlFor="waterAvailability">{m.waterAvailability}</label>
                  <select
                    id="waterAvailability"
                    name="waterAvailability"
                    value={formData.waterAvailability}
                    onChange={handleChange}
                  >
                    {m.waterOptions.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                  {errors.waterAvailability && (
                    <span className="error-text">
                      <AlertCircle size={13} /> {errors.waterAvailability}
                    </span>
                  )}
                </div>

                <div className="form-field-group">
                  <label htmlFor="preferredLanguage">{m.preferredLang}</label>
                  <select
                    id="preferredLanguage"
                    name="preferredLanguage"
                    value={formData.preferredLanguage}
                    onChange={handleChange}
                  >
                    <option value="te">తెలుగు (Telugu)</option>
                    <option value="en">English</option>
                  </select>
                </div>
              </div>

              <div className="form-field-group">
                <label htmlFor="previousCrops">{m.previousCrops}</label>
                <input
                  id="previousCrops"
                  name="previousCrops"
                  type="text"
                  value={formData.previousCrops}
                  onChange={handleChange}
                  placeholder={m.previousCropsPlaceholder}
                />
              </div>

              <div className="form-actions-row">
                <button type="button" className="btn-secondary" onClick={handleCancel}>
                  {t.cancel}
                </button>
                <button type="submit" className="btn-primary">
                  <Save size={16} />
                  <span>{m.saveBtn}</span>
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
