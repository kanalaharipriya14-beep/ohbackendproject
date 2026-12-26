const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    originalName: {
      type: String,
      required: true,
      trim: true,
    },
    storedName: {
      type: String,
      required: true,
      unique: true,
    },
    fileType: {
      type: String,
      required: true,
    },
    fileSize: {
      type: Number,
      required: true,
      min: 0,
    },
    filePath: {
      type: String,
      required: true,
    },
    documentType: {
      type: String,
      enum: ['resume', 'certificate', 'profile', 'logo'],
      required: true,
    },
    uploadedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    toJSON: {
      transform(_doc, ret) {
        delete ret.filePath; // Do not expose raw filesystem paths
        delete ret.__v;
        return ret;
      },
    },
  }
);

documentSchema.index({ user: 1, documentType: 1, uploadedAt: -1 });

module.exports = mongoose.model('Document', documentSchema);
