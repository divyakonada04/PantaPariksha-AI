const mongoose = require('mongoose');

const FarmSchema = new mongoose.Schema(
  {
    // Singleton pattern — only one active farm profile per deployment
    _singleton: { type: Boolean, default: true, index: true },

    farmerName: { type: String, default: 'My Farm' },
    location: { type: String, default: '' },
    village: { type: String, default: '' },
    district: { type: String, default: '' },
    state: { type: String, default: 'Telangana' },

    totalAcres: { type: Number, default: 5, min: 0.1, max: 10000 },
    soilType: {
      type: String,
      enum: ['Black Cotton', 'Red Loamy', 'Sandy Loam', 'Clay Loam', 'Alluvial', 'Laterite', 'Other'],
      default: 'Black Cotton',
    },
    irrigationType: {
      type: String,
      enum: ['Borewell', 'Canal', 'Rainfed', 'Drip', 'Sprinkler', 'Mixed'],
      default: 'Borewell',
    },
    waterAvailability: {
      type: String,
      enum: ['Abundant', 'Moderate', 'Scarce', 'Rainfed Only'],
      default: 'Moderate',
    },
    primaryCrops: [{ type: String }],
    farmingExperience: { type: Number, default: 0, min: 0, max: 80 },
    phone: { type: String, default: '' },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

// Always find or upsert the singleton
FarmSchema.statics.getSingleton = async function () {
  let farm = await this.findOne({ _singleton: true });
  if (!farm) {
    farm = await this.create({ _singleton: true });
  }
  return farm;
};

module.exports = mongoose.model('Farm', FarmSchema);
