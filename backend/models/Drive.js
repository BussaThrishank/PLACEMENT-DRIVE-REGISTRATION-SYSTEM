const mongoose = require('mongoose');

const driveSchema = new mongoose.Schema(
  {
    companyName: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
      minlength: [2, 'Company name must be at least 2 characters'],
      maxlength: [120, 'Company name cannot exceed 120 characters'],
    },
    jobRole: {
      type: String,
      required: [true, 'Job role is required'],
      trim: true,
      minlength: [2, 'Job role must be at least 2 characters'],
      maxlength: [120, 'Job role cannot exceed 120 characters'],
    },
    minimumCGPA: {
      type: Number,
      required: [true, 'Minimum CGPA is required'],
      min: [0, 'Minimum CGPA cannot be less than 0'],
      max: [10, 'Minimum CGPA cannot exceed 10'],
    },
    registrationDeadline: {
      type: Date,
      required: [true, 'Registration deadline is required'],
    },
    driveDate: {
      type: Date,
      required: [true, 'Drive date is required'],
      validate: {
        validator: function validateDriveDate(value) {
          if (!this.registrationDeadline || !value) return true;
          return new Date(value).getTime() >= new Date(this.registrationDeadline).getTime();
        },
        message: 'Drive date must be on or after the registration deadline',
      },
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
      minlength: [2, 'Location must be at least 2 characters'],
      maxlength: [120, 'Location cannot exceed 120 characters'],
    },
    description: {
      type: String,
      required: [true, 'Job description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [3000, 'Description cannot exceed 3000 characters'],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Creator placement officer is required'],
    },
    status: {
      type: String,
      enum: {
        values: ['open', 'closed'],
        message: 'Drive status must be either open or closed',
      },
      default: 'open',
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

driveSchema.virtual('isOpen').get(function getIsOpen() {
  if (this.status === 'closed') return false;
  if (!this.registrationDeadline) return false;
  return Date.now() <= new Date(this.registrationDeadline).getTime();
});

driveSchema.index({ status: 1 });

driveSchema.index({ companyName: 1 });
driveSchema.index({ jobRole: 1 });
driveSchema.index({ minimumCGPA: 1 });
driveSchema.index({ registrationDeadline: 1 });
driveSchema.index({ driveDate: 1 });
driveSchema.index({ createdBy: 1 });

module.exports = mongoose.model('Drive', driveSchema);
