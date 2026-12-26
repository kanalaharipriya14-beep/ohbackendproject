const mongoose = require('mongoose');

const EXTERNAL_APP_STATUSES = [
  'Interested',
  'Applied',
  'Interview Scheduled',
  'Selected',
  'Rejected',
];

const externalApplicationSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    opportunity: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Opportunity',
      required: true,
    },
    status: {
      type: String,
      enum: EXTERNAL_APP_STATUSES,
      default: 'Interested',
    },
    appliedDate: {
      type: Date,
      default: null,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: '',
    },
  },
  { timestamps: true }
);

externalApplicationSchema.index({ student: 1, opportunity: 1 }, { unique: true });
externalApplicationSchema.index({ student: 1, updatedAt: -1 });

externalApplicationSchema.statics.STATUSES = EXTERNAL_APP_STATUSES;

module.exports = mongoose.model('ExternalApplication', externalApplicationSchema);
