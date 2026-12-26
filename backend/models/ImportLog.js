const mongoose = require('mongoose');

const importLogSchema = new mongoose.Schema(
  {
    source: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ExternalSource',
      default: null,
    },
    sourceName: {
      type: String,
      required: true,
      trim: true,
    },
    importMethod: {
      type: String,
      enum: ['api_sync', 'url_import', 'csv_import', 'manual', 'community_submission', 'expiry_sweep'],
      required: true,
    },
    triggeredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    startedAt: {
      type: Date,
      default: Date.now,
    },
    finishedAt: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      enum: ['success', 'partial', 'failed'],
      default: 'success',
    },
    totalRecords: { type: Number, default: 0 },
    validRecords: { type: Number, default: 0 },
    invalidRecords: { type: Number, default: 0 },
    importedCount: { type: Number, default: 0 },
    updatedCount: { type: Number, default: 0 },
    duplicateCount: { type: Number, default: 0 },
    expiredCount: { type: Number, default: 0 },
    rejectedCount: { type: Number, default: 0 },
    errorMessage: { type: String, trim: true, default: '' },
    details: { type: [String], default: [] },
  },
  { timestamps: true }
);

importLogSchema.index({ createdAt: -1 });
importLogSchema.index({ importMethod: 1, status: 1 });

module.exports = mongoose.model('ImportLog', importLogSchema);
