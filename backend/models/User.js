const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters'],
      select: false,
    },
    role: {
      type: String,
      enum: {
        values: ['student', 'organizer', 'admin'],
        message: 'Role must be student, organizer, or admin',
      },
      default: 'student',
    },
    phone: {
      type: String,
      trim: true,
      maxlength: [25, 'Phone number cannot exceed 25 characters'],
      default: '',
    },
    bio: {
      type: String,
      trim: true,
      maxlength: [1000, 'Bio cannot exceed 1000 characters'],
      default: '',
    },
    profileImage: {
      type: String,
      default: '',
    },
    // Student fields
    college: { type: String, trim: true, default: '' },
    degree: { type: String, trim: true, default: '' },
    branch: { type: String, trim: true, default: '' },
    academicYear: { type: String, trim: true, default: '' },
    skills: {
      type: [String],
      default: [],
    },
    careerInterests: {
      type: [String],
      default: [],
    },
    // Organizer fields
    organizationName: { type: String, trim: true, default: '' },
    organizationType: { type: String, trim: true, default: '' },
    organizationWebsite: { type: String, trim: true, default: '' },
    organizationDescription: { type: String, trim: true, default: '' },
    organizationLogo: { type: String, default: '' },
    // Verification & Account Status
    isVerified: {
      type: Boolean,
      default: false,
    },
    verificationStatus: {
      type: String,
      enum: ['pending', 'verified', 'rejected', 'suspended'],
      default: function () {
        return this.role === 'organizer' ? 'pending' : 'verified';
      },
    },
    verificationNote: {
      type: String,
      trim: true,
      default: '',
    },
    verificationRequestedAt: {
      type: Date,
      default: function () {
        return this.role === 'organizer' ? new Date() : null;
      },
    },
    verificationReviewedAt: {
      type: Date,
      default: null,
    },
    verificationReviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    rejectionReason: {
      type: String,
      trim: true,
      default: '',
    },
    suspensionReason: {
      type: String,
      trim: true,
      default: '',
    },
    verificationHistory: [
      {
        status: {
          type: String,
          enum: ['pending', 'verified', 'rejected', 'suspended'],
          required: true,
        },
        note: { type: String, trim: true, default: '' },
        changedAt: { type: Date, default: Date.now },
        changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      },
    ],
    isActive: {
      type: Boolean,
      default: true,
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
    resetPasswordToken: {
      type: String,
      select: false,
    },
    resetPasswordExpire: {
      type: Date,
      select: false,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.password;
        delete ret.resetPasswordToken;
        delete ret.resetPasswordExpire;
        delete ret.__v;
        return ret;
      },
    },
    toObject: {
      transform(_doc, ret) {
        delete ret.password;
        delete ret.resetPasswordToken;
        delete ret.resetPasswordExpire;
        delete ret.__v;
        return ret;
      },
    },
  }
);

userSchema.index({ role: 1, isActive: 1 });
userSchema.index({ role: 1, verificationStatus: 1 });
userSchema.index({ createdAt: -1 });

userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
});

userSchema.methods.matchPassword = async function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

userSchema.methods.calculateProfileCompletion = function () {
  if (this.role === 'student') {
    const checks = [
      Boolean(this.name),
      Boolean(this.email),
      Boolean(this.phone),
      Boolean(this.college),
      Boolean(this.degree),
      Boolean(this.branch),
      Boolean(this.academicYear),
      Array.isArray(this.skills) && this.skills.length > 0,
      Array.isArray(this.careerInterests) && this.careerInterests.length > 0,
      Boolean(this.profileImage),
      Boolean(this.bio),
    ];
    const completed = checks.filter(Boolean).length;
    return Math.round((completed / checks.length) * 100);
  }

  if (this.role === 'organizer') {
    const checks = [
      Boolean(this.name),
      Boolean(this.email),
      Boolean(this.phone),
      Boolean(this.organizationName),
      Boolean(this.organizationType),
      Boolean(this.organizationWebsite),
      Boolean(this.organizationDescription),
      Boolean(this.organizationLogo),
    ];
    const completed = checks.filter(Boolean).length;
    return Math.round((completed / checks.length) * 100);
  }

  return 100;
};

module.exports = mongoose.model('User', userSchema);
