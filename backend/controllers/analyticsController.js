const User = require('../models/User');
const Drive = require('../models/Drive');
const Registration = require('../models/Registration');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');

const getOfficerOverview = asyncHandler(async (_req, res) => {
  const now = new Date();

  const [
    totalStudents,
    totalDrives,
    openDrives,
    closedDrives,
    totalRegistrations,
    registrationsPerCompany,
    registrationTrends,
    statusBreakdown,
  ] = await Promise.all([
    User.countDocuments({ role: 'student' }),
    Drive.countDocuments({}),
    Drive.countDocuments({
      status: { $ne: 'closed' },
      registrationDeadline: { $gte: now },
    }),
    Drive.countDocuments({
      $or: [{ status: 'closed' }, { registrationDeadline: { $lt: now } }],
    }),
    Registration.countDocuments({}),
    Drive.aggregate([
      {
        $lookup: {
          from: 'registrations',
          localField: '_id',
          foreignField: 'driveId',
          as: 'regs',
        },
      },
      {
        $project: {
          companyName: 1,
          jobRole: 1,
          minimumCGPA: 1,
          registrations: { $size: '$regs' },
        },
      },
      { $sort: { registrations: -1, companyName: 1 } },
      { $limit: 10 },
    ]),
    Registration.aggregate([
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$registeredAt' },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      { $limit: 30 },
      {
        $project: {
          _id: 0,
          date: '$_id',
          registrations: '$count',
        },
      },
    ]),
    Registration.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
      {
        $project: {
          _id: 0,
          status: '$_id',
          count: 1,
        },
      },
    ]),
  ]);

  const driveDistribution = [
    { name: 'Open Drives', value: openDrives },
    { name: 'Closed Drives', value: closedDrives },
  ];

  return sendSuccess(res, 200, 'Placement cell analytics retrieved successfully.', {
    stats: {
      totalStudents,
      totalDrives,
      openDrives,
      closedDrives,
      totalRegistrations,
    },
    charts: {
      registrationsPerCompany,
      driveDistribution,
      registrationTrends,
      statusBreakdown,
    },
  });
});

const getStudentOverview = asyncHandler(async (req, res) => {
  const now = new Date();
  const studentCgpa = typeof req.user.cgpa === 'number' ? req.user.cgpa : 0;

  const [
    totalAvailableDrives,
    openDrivesCount,
    eligibleDrivesCount,
    totalRegisteredDrives,
    upcomingDrives,
    myRegistrations,
  ] = await Promise.all([
    Drive.countDocuments({}),
    Drive.countDocuments({
      status: { $ne: 'closed' },
      registrationDeadline: { $gte: now },
    }),
    Drive.countDocuments({
      status: { $ne: 'closed' },
      registrationDeadline: { $gte: now },
      minimumCGPA: { $lte: studentCgpa },
    }),
    Registration.countDocuments({ studentId: req.user._id }),
    Drive.find({ driveDate: { $gte: now } })
      .sort({ driveDate: 1 })
      .limit(5)
      .lean(),
    Registration.find({ studentId: req.user._id })
      .select('driveId status')
      .lean(),
  ]);

  const regMap = new Map(myRegistrations.map((r) => [String(r.driveId), r.status]));

  const upcomingWithEligibility = upcomingDrives.map((drive) => ({
    ...drive,
    isOpen:
      drive.status !== 'closed' &&
      new Date(drive.registrationDeadline).getTime() >= now.getTime(),
    isEligible: studentCgpa >= drive.minimumCGPA,
    hasRegistered: regMap.has(String(drive._id)),
    registrationStatus: regMap.get(String(drive._id)) || null,
  }));

  return sendSuccess(res, 200, 'Student dashboard overview retrieved successfully.', {
    stats: {
      studentName: req.user.name,
      currentCgpa: req.user.cgpa,
      totalAvailableDrives,
      openDrivesCount,
      eligibleDrivesCount,
      totalRegisteredDrives,
    },
    upcomingDrives: upcomingWithEligibility,
  });
});

module.exports = {
  getOfficerOverview,
  getStudentOverview,
};
