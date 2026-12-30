const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { signToken } = require('../utils/jwt');
const { sendCreated, sendSuccess } = require('../utils/apiResponse');
const { insertAuditEvent } = require('../models/sqliteAuditModel');

const formatUserPayload = (user) => ({
  id: String(user._id),
  _id: String(user._id),
  name: user.name,
  email: user.email,
  cgpa: user.cgpa,
  role: user.role,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

const registerStudent = asyncHandler(async (req, res, next) => {
  const { name, email, password, cgpa, role } = req.body;

  // Prevent privilege escalation on public registration endpoint
  if (role && role !== 'student') {
    return next(
      new AppError(
        'Public registration is restricted to students. Placement officers must be provisioned by an administrator.',
        403
      )
    );
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    return next(new AppError('An account with this email address already exists.', 409));
  }

  const student = await User.create({
    name,
    email: normalizedEmail,
    password,
    cgpa: Number(Number(cgpa).toFixed(2)),
    role: 'student',
  });

  const token = signToken(student);

  insertAuditEvent({
    actor: student,
    action: 'STUDENT_REGISTERED',
    entityType: 'User',
    entityId: student._id,
    details: { email: student.email, cgpa: student.cgpa },
    ipAddress: req.ip,
  });

  return sendCreated(res, 'Student account registered successfully.', {
    token,
    user: formatUserPayload(student),
  });
});

const login = asyncHandler(async (req, res, next) => {
  const { email, password } = req.body;
  const normalizedEmail = String(email).trim().toLowerCase();

  const user = await User.findOne({ email: normalizedEmail }).select('+password');
  if (!user) {
    return next(new AppError('Invalid email or password.', 401));
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    return next(new AppError('Invalid email or password.', 401));
  }

  const token = signToken(user);

  insertAuditEvent({
    actor: user,
    action: 'USER_LOGGED_IN',
    entityType: 'User',
    entityId: user._id,
    details: { role: user.role },
    ipAddress: req.ip,
  });

  return sendSuccess(res, 200, 'Logged in successfully.', {
    token,
    user: formatUserPayload(user),
  });
});

const getCurrentUser = asyncHandler(async (req, res) => {
  return sendSuccess(res, 200, 'User profile retrieved.', {
    user: formatUserPayload(req.user),
  });
});

const provisionPlacementOfficer = asyncHandler(async (req, res, next) => {
  const { name, email, password } = req.body;
  const normalizedEmail = String(email).trim().toLowerCase();

  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    return next(new AppError('An account with this email address already exists.', 409));
  }

  const officer = await User.create({
    name,
    email: normalizedEmail,
    password,
    cgpa: null,
    role: 'placement_officer',
  });

  insertAuditEvent({
    actor: req.user,
    action: 'OFFICER_PROVISIONED',
    entityType: 'User',
    entityId: officer._id,
    details: { officerEmail: officer.email, officerName: officer.name },
    ipAddress: req.ip,
  });

  return sendCreated(res, 'Placement officer account provisioned successfully.', {
    user: formatUserPayload(officer),
  });
});

module.exports = {
  registerStudent,
  login,
  getCurrentUser,
  provisionPlacementOfficer,
};
