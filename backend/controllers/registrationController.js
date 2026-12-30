const Drive = require('../models/Drive');
const Registration = require('../models/Registration');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { escapeRegex } = require('../utils/regex');
const { sendCreated, sendSuccess } = require('../utils/apiResponse');
const { streamRegistrationsAsCsv } = require('../utils/csvStream');
const { saveResumeToDisk, streamResumeResponse } = require('../utils/fileStorage');
const { insertAuditEvent } = require('../models/sqliteAuditModel');

const registerForDrive = asyncHandler(async (req, res, next) => {
  const drive = await Drive.findById(req.params.id);
  if (!drive) {
    return next(new AppError('Placement drive not found.', 404));
  }

  // Rule 2a: Verify placement officer has not closed the drive manually
  if (drive.status === 'closed') {
    return next(
      new AppError(
        'Registration for this placement drive has been closed by the Placement Cell.',
        400
      )
    );
  }

  // Rule 2b: Verify registration deadline has not passed
  if (Date.now() > new Date(drive.registrationDeadline).getTime()) {
    return next(
      new AppError(
        `Registration closed on ${new Date(drive.registrationDeadline).toLocaleDateString()}.`,
        400
      )
    );
  }

  // Rule 1: Verify student CGPA meets minimum requirement
  if (
    typeof req.user.cgpa !== 'number' ||
    Number.isNaN(req.user.cgpa) ||
    req.user.cgpa < drive.minimumCGPA
  ) {
    return next(
      new AppError(
        `Eligibility check failed: minimum required CGPA is ${drive.minimumCGPA.toFixed(
          2
        )}, while your CGPA is ${
          typeof req.user.cgpa === 'number' ? req.user.cgpa.toFixed(2) : 'not set'
        }.`,
        400
      )
    );
  }

  // Rule 3: Prevent duplicate registrations
  const existingRegistration = await Registration.findOne({
    studentId: req.user._id,
    driveId: drive._id,
  });
  if (existingRegistration) {
    return next(new AppError('You have already registered for this placement drive.', 409));
  }

  // Rule 4: Require uploaded PDF resume
  if (!req.uploadedResume || !req.uploadedResume.buffer) {
    return next(
      new AppError('Please upload your resume (PDF) to apply for this placement drive.', 400)
    );
  }

  const storagePath = await saveResumeToDisk({
    studentId: req.user._id,
    driveId: drive._id,
    fileName: req.uploadedResume.fileName,
    buffer: req.uploadedResume.buffer,
  });

  const registration = await Registration.create({
    studentId: req.user._id,
    driveId: drive._id,
    status: 'Registered',
    registeredAt: new Date(),
    resume: {
      fileName: req.uploadedResume.fileName,
      mimeType: req.uploadedResume.mimeType,
      sizeBytes: req.uploadedResume.sizeBytes,
      storagePath,
      data: req.uploadedResume.buffer,
      uploadedAt: new Date(),
    },
  });

  await registration.populate(
    'driveId',
    'companyName jobRole minimumCGPA registrationDeadline driveDate location description'
  );

  insertAuditEvent({
    actor: req.user,
    action: 'DRIVE_REGISTRATION_CREATED',
    entityType: 'Registration',
    entityId: registration._id,
    details: {
      driveId: String(drive._id),
      companyName: drive.companyName,
      jobRole: drive.jobRole,
      resumeFileName: req.uploadedResume.fileName,
    },
    ipAddress: req.ip,
  });

  const safeRegistration = registration.toObject
    ? registration.toObject()
    : { ...registration, resume: { ...registration.resume, data: undefined } };

  return sendCreated(res, `Successfully registered for ${drive.companyName} (${drive.jobRole}).`, {
    registration: safeRegistration,
  });
});

const getMyRegistrations = asyncHandler(async (req, res) => {
  const { status = 'all', search = '', page = '1', limit = '20' } = req.query;

  const filter = { studentId: req.user._id };
  if (status && status !== 'all') {
    filter.status = status;
  }

  const registrations = await Registration.find(filter)
    .populate(
      'driveId',
      'companyName jobRole minimumCGPA registrationDeadline driveDate location description'
    )
    .sort({ registeredAt: -1 });

  let filtered = registrations.filter((reg) => Boolean(reg.driveId));

  if (search && String(search).trim()) {
    const term = String(search).trim().toLowerCase();
    filtered = filtered.filter((reg) => {
      const d = reg.driveId;
      return (
        d.companyName.toLowerCase().includes(term) ||
        d.jobRole.toLowerCase().includes(term) ||
        d.location.toLowerCase().includes(term)
      );
    });
  }

  const total = filtered.length;
  const safePage = Math.max(Number.parseInt(page, 10) || 1, 1);
  const safeLimit = Math.min(Math.max(Number.parseInt(limit, 10) || 20, 1), 100);
  const totalPages = Math.max(Math.ceil(total / safeLimit), 1);
  const paginated = filtered.slice((safePage - 1) * safeLimit, safePage * safeLimit);

  return sendSuccess(
    res,
    200,
    'Student registrations retrieved successfully.',
    {
      registrations: paginated,
    },
    {
      pagination: {
        total,
        page: safePage,
        limit: safeLimit,
        totalPages,
        hasNextPage: safePage < totalPages,
        hasPrevPage: safePage > 1,
      },
    }
  );
});

const getDriveRegistrations = asyncHandler(async (req, res, next) => {
  const drive = await Drive.findById(req.params.id);
  if (!drive) {
    return next(new AppError('Placement drive not found.', 404));
  }

  const {
    search = '',
    status = 'all',
    minCgpa,
    sortBy = 'registeredAt',
    sortOrder = 'desc',
    page = '1',
    limit = '10',
  } = req.query;

  const regFilter = { driveId: drive._id };
  if (status && status !== 'all') {
    regFilter.status = status;
  }

  const allRegistrations = await Registration.find(regFilter)
    .populate('studentId', 'name email cgpa role createdAt')
    .sort({ registeredAt: -1 });

  let rows = allRegistrations.filter((item) => Boolean(item.studentId));

  if (search && String(search).trim()) {
    const safeRegex = new RegExp(escapeRegex(String(search).trim()), 'i');
    rows = rows.filter(
      (item) =>
        safeRegex.test(item.studentId.name) || safeRegex.test(item.studentId.email)
    );
  }

  if (minCgpa !== undefined && minCgpa !== '') {
    const minVal = Number(minCgpa);
    if (!Number.isNaN(minVal)) {
      rows = rows.filter(
        (item) => typeof item.studentId.cgpa === 'number' && item.studentId.cgpa >= minVal
      );
    }
  }

  const dir = sortOrder === 'asc' ? 1 : -1;
  rows.sort((a, b) => {
    if (sortBy === 'cgpa') {
      return dir * ((a.studentId.cgpa || 0) - (b.studentId.cgpa || 0));
    }
    if (sortBy === 'name') {
      return dir * a.studentId.name.localeCompare(b.studentId.name);
    }
    return dir * (new Date(a.registeredAt).getTime() - new Date(b.registeredAt).getTime());
  });

  const total = rows.length;
  const safePage = Math.max(Number.parseInt(page, 10) || 1, 1);
  const safeLimit = Math.min(Math.max(Number.parseInt(limit, 10) || 10, 1), 100);
  const totalPages = Math.max(Math.ceil(total / safeLimit), 1);
  const paginated = rows.slice((safePage - 1) * safeLimit, safePage * safeLimit);

  return sendSuccess(
    res,
    200,
    'Drive registrations retrieved successfully.',
    {
      drive,
      registrations: paginated,
    },
    {
      pagination: {
        total,
        page: safePage,
        limit: safeLimit,
        totalPages,
        hasNextPage: safePage < totalPages,
        hasPrevPage: safePage > 1,
      },
    }
  );
});

const updateRegistrationStatus = asyncHandler(async (req, res, next) => {
  const registration = await Registration.findById(req.params.id)
    .populate('studentId', 'name email cgpa')
    .populate('driveId', 'companyName jobRole');

  if (!registration) {
    return next(new AppError('Registration record not found.', 404));
  }

  const previousStatus = registration.status;
  registration.status = req.body.status;
  await registration.save();

  insertAuditEvent({
    actor: req.user,
    action: 'REGISTRATION_STATUS_UPDATED',
    entityType: 'Registration',
    entityId: registration._id,
    details: {
      previousStatus,
      newStatus: registration.status,
      studentEmail: registration.studentId?.email,
      companyName: registration.driveId?.companyName,
    },
    ipAddress: req.ip,
  });

  return sendSuccess(res, 200, 'Application status updated successfully.', {
    registration,
  });
});

const exportDriveRegistrationsCsv = asyncHandler(async (req, res, next) => {
  const drive = await Drive.findById(req.params.id);
  if (!drive) {
    return next(new AppError('Placement drive not found.', 404));
  }

  const registrations = await Registration.find({ driveId: drive._id })
    .populate('studentId', 'name email cgpa')
    .sort({ registeredAt: -1 })
    .lean();

  const slug = drive.companyName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'drive';

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${slug}-registrations.csv"`
  );

  insertAuditEvent({
    actor: req.user,
    action: 'REGISTRATIONS_EXPORTED_CSV',
    entityType: 'Drive',
    entityId: drive._id,
    details: { companyName: drive.companyName, recordCount: registrations.length },
    ipAddress: req.ip,
  });

  await streamRegistrationsAsCsv(registrations, drive, res);
});

const downloadRegistrationResume = asyncHandler(async (req, res, next) => {
  const registration = await Registration.findById(req.params.id).select('+resume.data');
  if (!registration) {
    return next(new AppError('Registration record not found.', 404));
  }

  const isOwner = String(registration.studentId) === String(req.user._id);
  const isOfficer = req.user.role === 'placement_officer';
  if (!isOwner && !isOfficer) {
    return next(
      new AppError('Access denied. You do not have permission to view this resume.', 403)
    );
  }

  if (!registration.resume?.fileName) {
    return next(new AppError('No resume file is attached to this registration.', 404));
  }

  const download = req.query.download === '1' || req.query.download === 'true';
  await streamResumeResponse({ registration, res, download });
});

module.exports = {
  registerForDrive,
  getMyRegistrations,
  getDriveRegistrations,
  updateRegistrationStatus,
  exportDriveRegistrationsCsv,
  downloadRegistrationResume,
};
