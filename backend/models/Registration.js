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
    resume: {
      fileName: {
        type: String,
        trim: true,
        default: null,
      },
      mimeType: {
        type: String,
        default: null,
      },
      sizeBytes: {
        type: Number,
        default: 0,
      },
      storagePath: {
        type: String,
        default: null,
      },
      data: {
        type: Buffer,
        select: false,
      },
      uploadedAt: {
        type: Date,
        default: null,
      },
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        if (ret.resume && ret.resume.data !== undefined) {
          delete ret.resume.data;
        }
        delete ret.__v;
        return ret;
      },
    },
    toObject: {
      virtuals: true,
      transform: (_doc, ret) => {
        if (ret.resume && ret.resume.data !== undefined) {
          delete ret.resume.data;
        }
        delete ret.__v;
        return ret;
      },
    },
  }
);

registrationSchema.virtual('hasResume').get(function getHasResume() {
  return Boolean(this.resume && this.resume.fileName);
});

// Guarantee a student cannot register twice for the same drive
registrationSchema.index({ studentId: 1, driveId: 1 }, { unique: true });
registrationSchema.index({ driveId: 1, registeredAt: -1 });
registrationSchema.index({ studentId: 1, registeredAt: -1 });

module.exports = mongoose.model('Registration', registrationSchema);
module.exports.REGISTRATION_STATUSES = REGISTRATION_STATUSES;
