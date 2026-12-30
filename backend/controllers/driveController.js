const Drive = require('../models/Drive');
const Registration = require('../models/Registration');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { escapeRegex } = require('../utils/regex');
const { sendCreated, sendSuccess } = require('../utils/apiResponse');
const { removeResumeFromDisk } = require('../utils/fileStorage');
const { insertAuditEvent } = require('../models/sqliteAuditModel');

const ALLOWED_SORT_FIELDS = new Set([
  'driveDate',
  'registrationDeadline',
  'minimumCGPA',
  'companyName',
  'createdAt',
]);

const createDrive = asyncHandler(async (req, res) => {
  const {
    companyName,
    jobRole,
    minimumCGPA,
    registrationDeadline,
    driveDate,
    location,
    description,
    status = 'open',
  } = req.body;

  const drive = await Drive.create({
    companyName,
    jobRole,
    minimumCGPA: Number(Number(minimumCGPA).toFixed(2)),
    registrationDeadline,
    driveDate,
    location,
    description,
    status,
    createdBy: req.user._id,
  });

  insertAuditEvent({
    actor: req.user,
    action: 'DRIVE_CREATED',
    entityType: 'Drive',
    entityId: drive._id,
    details: { companyName: drive.companyName, jobRole: drive.jobRole, status: drive.status },
    ipAddress: req.ip,
  });

  return sendCreated(res, 'Placement drive created successfully.', {
    drive: {
      ...drive.toObject(),
      registrationCount: 0,
    },
  });
});

const getAllDrives = asyncHandler(async (req, res) => {
  const {
    search = '',
    role = '',
    minCgpa,
    maxCgpa,
    status = 'all',
    eligibleOnly,
    sortBy = 'createdAt',
    sortOrder = 'desc',
    page = '1',
    limit = '9',
  } = req.query;

  const andConditions = [];
  const now = new Date();

  if (search && String(search).trim()) {
    const safeSearch = escapeRegex(String(search).trim());
    const regex = new RegExp(safeSearch, 'i');
    andConditions.push({
      $or: [{ companyName: regex }, { jobRole: regex }, { location: regex }],
    });
  }

  if (role && String(role).trim() && String(role).trim().toLowerCase() !== 'all') {
    const safeRole = escapeRegex(String(role).trim());
    andConditions.push({ jobRole: new RegExp(safeRole, 'i') });
  }

  const cgpaConstraints = {};
  if (minCgpa !== undefined && minCgpa !== '') {
    cgpaConstraints.$gte = Number(minCgpa);
  }
  if (maxCgpa !== undefined && maxCgpa !== '') {
    cgpaConstraints.$lte = Number(maxCgpa);
  }
  if (
    eligibleOnly === 'true' &&
    req.user &&
    req.user.role === 'student' &&
    typeof req.user.cgpa === 'number'
  ) {
    cgpaConstraints.$lte =
      cgpaConstraints.$lte !== undefined
        ? Math.min(cgpaConstraints.$lte, req.user.cgpa)
        : req.user.cgpa;
  }
  if (Object.keys(cgpaConstraints).length > 0) {
    andConditions.push({ minimumCGPA: cgpaConstraints });
  }

  if (status === 'open') {
    andConditions.push({
      status: { $ne: 'closed' },
      registrationDeadline: { $gte: now },
    });
  } else if (status === 'closed') {
    andConditions.push({
      $or: [{ status: 'closed' }, { registrationDeadline: { $lt: now } }],
    });
  }

  const filter = andConditions.length > 0 ? { $and: andConditions } : {};

  const safePage = Math.max(Number.parseInt(page, 10) || 1, 1);
  const safeLimit = Math.min(Math.max(Number.parseInt(limit, 10) || 9, 1), 100);
  const skip = (safePage - 1) * safeLimit;

  const safeSortField = ALLOWED_SORT_FIELDS.has(sortBy) ? sortBy : 'createdAt';
  const safeSortDir = sortOrder === 'asc' ? 1 : -1;

  const [drives, total, totalDrives, openDrives, distinctRoles] = await Promise.all([
    Drive.find(filter)
      .populate('createdBy', 'name email')
      .sort({ [safeSortField]: safeSortDir, _id: -1 })
      .skip(skip)
      .limit(safeLimit),
    Drive.countDocuments(filter),
    Drive.countDocuments({}),
    Drive.countDocuments({
      status: { $ne: 'closed' },
      registrationDeadline: { $gte: now },
    }),
    Drive.distinct('jobRole'),
  ]);

  const driveIds = drives.map((d) => d._id);

  // Aggregate registration counts per drive in one query
  const countsAgg =
    driveIds.length > 0
      ? await Registration.aggregate([
          { $match: { driveId: { $in: driveIds } } },
          { $group: { _id: '$driveId', count: { $sum: 1 } } },
        ])
      : [];

  const countMap = new Map(countsAgg.map((item) => [String(item._id), item.count]));

  // Attach student-specific eligibility and registration flags if logged in as a student
  let studentRegMap = new Map();
  if (req.user && req.user.role === 'student' && driveIds.length > 0) {
    const studentRegs = await Registration.find({
      studentId: req.user._id,
      driveId: { $in: driveIds },
    }).select('driveId status registeredAt');
    studentRegMap = new Map(studentRegs.map((reg) => [String(reg.driveId), reg]));
  }

  const enrichedDrives = drives.map((driveDoc) => {
    const drive = driveDoc.toObject();
    const idStr = String(drive._id);
    const registrationCount = countMap.get(idStr) || 0;
    const studentReg = studentRegMap.get(idStr) || null;
    const isEligible =
      req.user && req.user.role === 'student' && typeof req.user.cgpa === 'number'
        ? req.user.cgpa >= drive.minimumCGPA
        : null;

    return {
      ...drive,
      registrationCount,
      hasRegistered: Boolean(studentReg),
      registrationStatus: studentReg ? studentReg.status : null,
      isEligible,
    };
  });

  const totalPages = Math.max(Math.ceil(total / safeLimit), 1);

  return sendSuccess(
    res,
    200,
    'Placement drives retrieved successfully.',
    {
      drives: enrichedDrives,
      roles: distinctRoles.sort((a, b) => a.localeCompare(b)),
      summary: {
        totalDrives,
        openDrives,
        closedDrives: Math.max(totalDrives - openDrives, 0),
      },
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

const getDriveById = asyncHandler(async (req, res, next) => {
  const driveDoc = await Drive.findById(req.params.id).populate('createdBy', 'name email');
  if (!driveDoc) {
    return next(new AppError('Placement drive not found.', 404));
  }

  const registrationCount = await Registration.countDocuments({ driveId: driveDoc._id });
  const drive = driveDoc.toObject();

  let hasRegistered = false;
  let registrationStatus = null;
  let isEligible = null;

  if (req.user && req.user.role === 'student') {
    isEligible = typeof req.user.cgpa === 'number' ? req.user.cgpa >= drive.minimumCGPA : false;
    const existingReg = await Registration.findOne({
      studentId: req.user._id,
      driveId: drive._id,
    }).select('status registeredAt');

    if (existingReg) {
      hasRegistered = true;
      registrationStatus = existingReg.status;
    }
  }

  return sendSuccess(res, 200, 'Placement drive details retrieved.', {
    drive: {
      ...drive,
      registrationCount,
      hasRegistered,
      registrationStatus,
      isEligible,
    },
  });
});

const updateDrive = asyncHandler(async (req, res, next) => {
  const drive = await Drive.findById(req.params.id);
  if (!drive) {
    return next(new AppError('Placement drive not found.', 404));
  }

  const updatableFields = [
    'companyName',
    'jobRole',
    'minimumCGPA',
    'registrationDeadline',
    'driveDate',
    'location',
    'description',
    'status',
  ];

  const hasAnyUpdate = updatableFields.some((field) => req.body[field] !== undefined);
  if (!hasAnyUpdate) {
    return next(new AppError('Please provide at least one field to update.', 400));
  }

  for (const field of updatableFields) {
    if (req.body[field] !== undefined) {
      drive[field] =
        field === 'minimumCGPA'
          ? Number(Number(req.body[field]).toFixed(2))
          : req.body[field];
    }
  }

  if (new Date(drive.driveDate).getTime() < new Date(drive.registrationDeadline).getTime()) {
    return next(new AppError('Drive date must be on or after the registration deadline.', 400));
  }

  if (
    drive.status === 'open' &&
    new Date(drive.registrationDeadline).getTime() < Date.now()
  ) {
    return next(
      new AppError(
        'Cannot mark drive as open while registration deadline is in the past. Please set a future registration deadline.',
        400
      )
    );
  }

  await drive.save();
  const registrationCount = await Registration.countDocuments({ driveId: drive._id });

  insertAuditEvent({
    actor: req.user,
    action: 'DRIVE_UPDATED',
    entityType: 'Drive',
    entityId: drive._id,
    details: { companyName: drive.companyName, jobRole: drive.jobRole, status: drive.status },
    ipAddress: req.ip,
  });

  return sendSuccess(res, 200, 'Placement drive updated successfully.', {
    drive: {
      ...drive.toObject(),
      registrationCount,
    },
  });
});

const updateDriveStatus = asyncHandler(async (req, res, next) => {
  const drive = await Drive.findById(req.params.id);
  if (!drive) {
    return next(new AppError('Placement drive not found.', 404));
  }

  const { status, registrationDeadline, driveDate } = req.body;

  if (registrationDeadline !== undefined) {
    drive.registrationDeadline = registrationDeadline;
  }
  if (driveDate !== undefined) {
    drive.driveDate = driveDate;
  }

  if (new Date(drive.driveDate).getTime() < new Date(drive.registrationDeadline).getTime()) {
    return next(new AppError('Drive date must be on or after the registration deadline.', 400));
  }

  if (status === 'open' && new Date(drive.registrationDeadline).getTime() < Date.now()) {
    return next(
      new AppError(
        'Registration deadline has passed. Please provide a future registration deadline to reopen this drive.',
        400
      )
    );
  }

  const previousStatus = drive.status || 'open';
  drive.status = status;
  await drive.save();

  const registrationCount = await Registration.countDocuments({ driveId: drive._id });

  insertAuditEvent({
    actor: req.user,
    action: 'DRIVE_STATUS_UPDATED',
    entityType: 'Drive',
    entityId: drive._id,
    details: {
      companyName: drive.companyName,
      previousStatus,
      newStatus: drive.status,
    },
    ipAddress: req.ip,
  });

  return sendSuccess(
    res,
    200,
    `Placement drive ${drive.companyName} marked as ${drive.status}.`,
    {
      drive: {
        ...drive.toObject(),
        registrationCount,
      },
    }
  );
});

const deleteDrive = asyncHandler(async (req, res, next) => {
  const drive = await Drive.findById(req.params.id);
  if (!drive) {
    return next(new AppError('Placement drive not found.', 404));
  }

  const regsWithResumes = await Registration.find({ driveId: drive._id }).select('resume.storagePath');
  await Promise.all(
    regsWithResumes.map((reg) => removeResumeFromDisk(reg.resume?.storagePath))
  );

  const deletedRegistrations = await Registration.deleteMany({ driveId: drive._id });
  await drive.deleteOne();

  insertAuditEvent({
    actor: req.user,
    action: 'DRIVE_DELETED',
    entityType: 'Drive',
    entityId: req.params.id,
    details: {
      companyName: drive.companyName,
      removedRegistrations: deletedRegistrations.deletedCount || 0,
    },
    ipAddress: req.ip,
  });

  return sendSuccess(res, 200, 'Placement drive deleted successfully.', {
    deletedDriveId: String(drive._id),
    removedRegistrations: deletedRegistrations.deletedCount || 0,
  });
});

module.exports = {
  createDrive,
  getAllDrives,
  getDriveById,
  updateDrive,
  updateDriveStatus,
  deleteDrive,
};
