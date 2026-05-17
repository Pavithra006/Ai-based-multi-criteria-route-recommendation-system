const mongoose = require('mongoose');

const routeSchema = new mongoose.Schema({
  userId: { type: String, required: true, index: true }, // Firebase UID
  name: { type: String, required: true },
  description: { type: String },
  source: { type: String, required: true },
  destination: { type: String, required: true },
  distance: { type: String },
  duration: { type: String },
  safetyLevel: { type: String },
  purpose: { type: String },
  healthCondition: { type: String },
  budgetRange: { type: String },
  estimatedCost: { type: Number },
  polyline: { type: String }, // JSON stringified coordinates
  budget: {
    estimatedTotal: { type: Number },
    breakdown: { type: Map, of: Number },
  },
  waypoints: [
    {
      name: { type: String },
      lat: { type: Number },
      lon: { type: Number },
      type: { type: String },
    },
  ],
  isFavorite: { type: Boolean, default: false },
  searchedAt: { type: Date, default: Date.now },
});

// Index for efficient user queries sorted by date
routeSchema.index({ userId: 1, searchedAt: -1 });

module.exports = mongoose.model('Route', routeSchema);
