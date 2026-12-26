const mongoose = require('mongoose');

const savedOpportunitySchema = new mongoose.Schema(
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
    savedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

savedOpportunitySchema.index({ student: 1, opportunity: 1 }, { unique: true });
savedOpportunitySchema.index({ student: 1, savedAt: -1 });

module.exports = mongoose.model('SavedOpportunity', savedOpportunitySchema);
