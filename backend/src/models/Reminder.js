const mongoose = require('mongoose');
const { REMINDER_TYPES } = require('../utils/constants');

const reminderSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    applicationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'JobApplication',
      default: null,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Reminder title is required'],
      trim: true,
      maxlength: 200,
    },
    type: {
      type: String,
      enum: REMINDER_TYPES,
      default: 'custom',
    },
    sourceField: {
      type: String,
      enum: ['deadline', 'followUpDate', 'manual'],
      default: 'manual',
    },
    dueAt: {
      type: Date,
      required: [true, 'Due date is required'],
    },
    completed: {
      type: Boolean,
      default: false,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    notifiedAt: {
      type: Date,
      default: null,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 1000,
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

reminderSchema.index({ userId: 1, completed: 1, dueAt: 1 });
reminderSchema.index({ userId: 1, applicationId: 1, sourceField: 1 });

module.exports = mongoose.model('Reminder', reminderSchema);
