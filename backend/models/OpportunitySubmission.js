const mongoose = require('mongoose');

const opportunitySubmissionSchema = new mongoose.Schema(
  {
    submittedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Opportunity title is required'],
      trim: true,
      maxlength: 180,
    },
    organization: {
      type: String,
      required: [true, 'Organization name is required'],
      trim: true,
      maxlength: 140,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Category is required'],
    },
    officialURL: {
      type: String,
      required: [true, 'Official URL is required'],
      trim: true,
      maxlength: 500,
    },
    normalizedURL: {
      type: String,
      trim: true,
      default: '',
    },
    deadline: {
      type: Date,
      default: null,
    },
    location: {
      type: String,
      trim: true,
      default: 'Online / Not specified',
    },
    mode: {
      type: String,
      enum: ['Remote', 'Hybrid', 'Onsite'],
      default: 'Remote',
    },
    additionalInfo: {
      type: String,
      trim: true,
      maxlength: 2500,
      default: '',
    },
    status: {
      type: String,
      enum: ['Pending Review', 'Approved', 'Rejected'],
      default: 'Pending Review',
    },
    adminNote: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    publishedOpportunity: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Opportunity',
      default: null,
    },
  },
  { timestamps: true }
);

opportunitySubmissionSchema.index({ normalizedURL: 1, status: 1 });
opportunitySubmissionSchema.index({ submittedBy: 1, createdAt: -1 });
opportunitySubmissionSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('OpportunitySubmission', opportunitySubmissionSchema);
