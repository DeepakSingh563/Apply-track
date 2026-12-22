const mongoose = require('mongoose');
const { APPLICATION_STATUSES, JOB_TYPES, SOURCE_PLATFORMS } = require('../utils/constants');

const jobApplicationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    company: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
      maxlength: 150,
    },
    jobTitle: {
      type: String,
      required: [true, 'Job title is required'],
      trim: true,
      maxlength: 200,
    },
    jobUrl: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: '',
    },
    normalizedJobUrl: {
      type: String,
      default: null,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 20000,
      default: '',
    },
    location: {
      type: String,
      trim: true,
      maxlength: 200,
      default: '',
    },
    jobType: {
      type: String,
      enum: [...JOB_TYPES, ''],
      default: 'full-time',
    },
    salary: {
      type: String,
      trim: true,
      maxlength: 120,
      default: '',
    },
    sourcePlatform: {
      type: String,
      enum: [...SOURCE_PLATFORMS, ''],
      default: 'Other',
    },
    status: {
      type: String,
      enum: APPLICATION_STATUSES,
      default: 'saved',
      required: true,
    },
    deadline: {
      type: Date,
      default: null,
    },
    appliedAt: {
      type: Date,
      default: null,
    },
    followUpDate: {
      type: Date,
      default: null,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 10000,
      default: '',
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

jobApplicationSchema.index({ userId: 1, status: 1 });
jobApplicationSchema.index({ userId: 1, createdAt: -1 });
jobApplicationSchema.index({ userId: 1, updatedAt: -1 });
jobApplicationSchema.index({ userId: 1, deadline: 1 });
jobApplicationSchema.index({ userId: 1, followUpDate: 1 });
jobApplicationSchema.index(
  { userId: 1, normalizedJobUrl: 1 },
  { partialFilterExpression: { normalizedJobUrl: { $type: 'string' } } }
);

module.exports = mongoose.model('JobApplication', jobApplicationSchema);
