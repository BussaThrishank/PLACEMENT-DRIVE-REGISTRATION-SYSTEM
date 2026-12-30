const mongoose = require('mongoose');

const REGISTRATION_STATUSES = ['Registered', 'Shortlisted', 'Selected', 'Rejected'];

const registrationSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Student ID is required'],
    },
    driveId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Drive',
      required: [true, 'Drive ID is required'],
    },
    status: {
      type: String,
      enum: {
        values: REGISTRATION_STATUSES,
        message: 'Status must be Registered, Shortlisted, Selected, or Rejected',
      },
      default: 'Registered',
    },
    registeredAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        delete ret.__v;
        return ret;
      },
    },
    toObject: {
      virtuals: true,
      transform: (_doc, ret) => {
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Guarantee a student cannot register twice for the same drive
registrationSchema.index({ studentId: 1, driveId: 1 }, { unique: true });
registrationSchema.index({ driveId: 1, registeredAt: -1 });
registrationSchema.index({ studentId: 1, registeredAt: -1 });

module.exports = mongoose.model('Registration', registrationSchema);
module.exports.REGISTRATION_STATUSES = REGISTRATION_STATUSES;
