const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  firebaseUid: { type: String, required: true, unique: true, index: true },
  email: { type: String, required: true },
  displayName: { type: String },
  photoURL: { type: String },
  preferences: {
    defaultPurpose: { type: String, default: 'Health & Emergency' },
    defaultHealthCondition: { type: String, default: 'None' },
    defaultBudgetRange: { type: String, default: 'Medium' },
    defaultSafetyPriority: { type: String, default: 'High' },
  },
  stats: {
    totalRoutes: { type: Number, default: 0 },
    totalDistance: { type: Number, default: 0 }, // in km
  },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

userSchema.pre('save', function (next) {
  this.updatedAt = new Date();
  next();
});

module.exports = mongoose.model('User', userSchema);
