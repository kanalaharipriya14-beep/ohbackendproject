const mongoose = require('mongoose');

const opportunitySchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Opportunity title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: [8000, 'Description cannot exceed 8000 characters'],
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Category is required'],
    },
    organization: {
      type: String,
      required: [true, 'Organization name is required'],
      trim: true,
      maxlength: [160, 'Organization name cannot exceed 160 characters'],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    requiredSkills: {
      type: [String],
      default: [],
    },
    eligibility: {
      type: String,
      trim: true,
      maxlength: [1500, 'Eligibility cannot exceed 1500 characters'],
      default: 'Refer to official opportunity details for eligibility criteria.',
    },
    location: {
      type: String,
      trim: true,
      maxlength: [160, 'Location cannot exceed 160 characters'],
      default: 'Remote / Not specified',
    },
    mode: {
      type: String,
      enum: {
        values: ['Remote', 'Hybrid', 'Onsite'],
        message: 'Mode must be Remote, Hybrid, or Onsite',
      },
      default: 'Remote',
    },
    paymentType: {
      type: String,
      enum: {
        values: ['Paid', 'Unpaid'],
        message: 'Payment type must be Paid or Unpaid',
      },
      default: 'Paid',
    },
    stipend: {
      type: String,
      trim: true,
      default: '',
    },
    prize: {
      type: String,
      trim: true,
      default: '',
    },
    duration: {
      type: String,
      trim: true,
      default: '',
    },
    openings: {
      type: Number,
      min: [1, 'Openings must be at least 1'],
      default: 1,
    },
    // Optional so external listings without a stated deadline never fabricate one
    deadline: {
      type: Date,
      default: null,
    },
    instructions: {
      type: String,
      trim: true,
      maxlength: [2000, 'Instructions cannot exceed 2000 characters'],
      default: '',
    },
    status: {
      type: String,
      enum: {
        values: ['Draft', 'Published', 'Unpublished', 'Closed', 'Rejected', 'Archived'],
        message: 'Invalid opportunity status',
      },
      default: 'Draft',
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
    viewsCount: {
      type: Number,
      default: 0,
    },
    // --- Real-World External Opportunity Fields ---
    sourceType: {
      type: String,
      enum: ['internal', 'external'],
      default: 'internal',
    },
    sourceName: {
      type: String,
      trim: true,
      default: 'OpportunityHub Recruiter',
    },
    sourceURL: {
      type: String,
      trim: true,
      default: '',
    },
    normalizedSourceURL: {
      type: String,
      trim: true,
      default: '',
    },
    externalId: {
      type: String,
      trim: true,
      default: '',
    },
    externalApplyURL: {
      type: String,
      trim: true,
      default: '',
    },
    sourceAttribution: {
      type: String,
      trim: true,
      default: '',
    },
    importedAt: {
      type: Date,
      default: null,
    },
    lastSyncedAt: {
      type: Date,
      default: null,
    },
    lastVerifiedAt: {
      type: Date,
      default: null,
    },
    importMethod: {
      type: String,
      enum: ['recruiter', 'api_sync', 'url_import', 'csv_import', 'manual', 'community_submission'],
      default: 'recruiter',
    },
    reviewStatus: {
      type: String,
      enum: ['Pending Review', 'Approved', 'Rejected'],
      default: 'Approved', // Internal recruiter listings remain Approved by default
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
    rejectionReason: {
      type: String,
      trim: true,
      default: '',
    },
    isArchived: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Indexes for search, filtering, sorting, ownership, and duplicate prevention
opportunitySchema.index(
  { title: 'text', organization: 'text', description: 'text', requiredSkills: 'text' },
  { weights: { title: 10, organization: 6, requiredSkills: 5, description: 2 } }
);
opportunitySchema.index({ category: 1, status: 1, deadline: 1 });
opportunitySchema.index({ status: 1, isFeatured: -1, createdAt: -1 });
opportunitySchema.index({ createdBy: 1, status: 1, createdAt: -1 });
opportunitySchema.index({ sourceType: 1, reviewStatus: 1, status: 1, isArchived: 1 });
opportunitySchema.index({ sourceName: 1, externalId: 1 }, { unique: true, partialFilterExpression: { externalId: { $gt: '' } } });
opportunitySchema.index({ normalizedSourceURL: 1 });
opportunitySchema.index({ organization: 1, title: 1 });
opportunitySchema.index({ mode: 1, paymentType: 1, status: 1 });
opportunitySchema.index({ location: 1 });

module.exports = mongoose.model('Opportunity', opportunitySchema);
