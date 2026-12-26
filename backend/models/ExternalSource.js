const mongoose = require('mongoose');

const externalSourceSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    providerType: {
      type: String,
      enum: ['api', 'feed'],
      default: 'api',
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    baseUrl: {
      type: String,
      required: true,
      trim: true,
    },
    docsUrl: {
      type: String,
      trim: true,
      default: '',
    },
    isEnabled: {
      type: Boolean,
      default: true,
    },
    requiresApiKey: {
      type: Boolean,
      default: false,
    },
    envKeys: {
      type: [String],
      default: [],
    },
    geographicCoverage: {
      type: String,
      trim: true,
      default: 'Global / Remote',
    },
    syncIntervalHours: {
      type: Number,
      min: 6,
      max: 168,
      default: 12,
    },
    defaultCategorySlug: {
      type: String,
      trim: true,
      default: 'internships',
    },
    searchKeyword: {
      type: String,
      trim: true,
      default: '',
    },
    locationFilter: {
      type: String,
      trim: true,
      default: '',
    },
    maxResultsPerSync: {
      type: Number,
      min: 5,
      max: 50,
      default: 20,
    },
    attributionText: {
      type: String,
      trim: true,
      default: '',
    },
    rateLimitNote: {
      type: String,
      trim: true,
      default: '',
    },
    lastSyncedAt: {
      type: Date,
      default: null,
    },
    lastSyncStatus: {
      type: String,
      enum: ['idle', 'running', 'success', 'failed'],
      default: 'idle',
    },
    lastError: {
      type: String,
      trim: true,
      default: '',
    },
    lastStats: {
      fetched: { type: Number, default: 0 },
      imported: { type: Number, default: 0 },
      updated: { type: Number, default: 0 },
      duplicates: { type: Number, default: 0 },
      expired: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('ExternalSource', externalSourceSchema);
