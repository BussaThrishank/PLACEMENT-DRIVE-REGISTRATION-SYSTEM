const { env, validateEnv } = require('../config/env');
const { connectMongoDB, disconnectMongoDB } = require('../config/db');
const { connectSQLite, closeSQLite } = require('../config/sqlite');
const User = require('../models/User');
const Drive = require('../models/Drive');
const Registration = require('../models/Registration');
const { insertAuditEvent } = require('../models/sqliteAuditModel');

const daysFromNow = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);

const seedDatabase = async () => {
  validateEnv();

  if (!env.seedDefaultPassword || env.seedDefaultPassword.length < 8) {
    throw new Error(
      'SEED_DEFAULT_PASSWORD (minimum 8 chars with uppercase, lowercase, and digit) must be set in backend/.env before seeding.'
    );
  }

  connectSQLite();
  await connectMongoDB();

  console.log('Connected to MongoDB. Seeding Placement Drive Registration System...');

  // 1. Idempotent Placement Officer
  let officer = await User.findOne({ email: env.seedOfficerEmail.toLowerCase() });
  if (!officer) {
    officer = await User.create({
      name: env.seedOfficerName,
      email: env.seedOfficerEmail.toLowerCase(),
      password: env.seedDefaultPassword,
      role: 'placement_officer',
      cgpa: null,
    });
    console.log(`Created placement officer: ${officer.email}`);
  } else {
    console.log(`Placement officer already exists: ${officer.email}`);
  }

  // 2. Idempotent Sample Students
  const sampleStudents = [
    { name: 'Aarav Sharma', email: 'aarav.sharma@student.edu', cgpa: 8.85 },
    { name: 'Diya Patel', email: 'diya.patel@student.edu', cgpa: 7.45 },
    { name: 'Rohan Verma', email: 'rohan.verma@student.edu', cgpa: 6.2 },
  ];

  const seededStudents = [];
  for (const s of sampleStudents) {
    let student = await User.findOne({ email: s.email });
    if (!student) {
      student = await User.create({
        name: s.name,
        email: s.email,
        password: env.seedDefaultPassword,
        cgpa: s.cgpa,
        role: 'student',
      });
      console.log(`Created sample student: ${student.email} (CGPA ${student.cgpa})`);
    }
    seededStudents.push(student);
  }

  // 3. Idempotent Sample Placement Drives (Open and Closed)
  const sampleDrives = [
    {
      companyName: 'Microsoft',
      jobRole: 'Software Engineer',
      minimumCGPA: 8.0,
      registrationDeadline: daysFromNow(14),
      driveDate: daysFromNow(21),
      location: 'Hyderabad / Hybrid',
      description:
        'Full-time Software Engineering role across cloud and developer productivity teams. Selection includes an online coding assessment followed by two technical interviews and one hiring manager round.',
    },
    {
      companyName: 'Infosys',
      jobRole: 'Systems Engineer Specialist',
      minimumCGPA: 6.5,
      registrationDeadline: daysFromNow(10),
      driveDate: daysFromNow(17),
      location: 'Bengaluru',
      description:
        'Full-stack application engineering and enterprise modernization projects. Open to CS, IT, and ECE graduates meeting the CGPA cutoff.',
    },
    {
      companyName: 'Deloitte',
      jobRole: 'Data Analyst',
      minimumCGPA: 7.0,
      registrationDeadline: daysFromNow(7),
      driveDate: daysFromNow(15),
      location: 'Pune',
      description:
        'Work with enterprise analytics teams building SQL pipelines, BI dashboards, and predictive risk models. Includes aptitude test and case interview.',
    },
    {
      companyName: 'Atlassian',
      jobRole: 'Cloud Reliability Engineer',
      minimumCGPA: 7.5,
      registrationDeadline: daysFromNow(18),
      driveDate: daysFromNow(25),
      location: 'Remote / Bengaluru',
      description:
        'Design resilient distributed infrastructure, CI/CD automation, and observability tooling for collaboration products.',
    },
    {
      companyName: 'TCS Digital',
      jobRole: 'Backend Developer',
      minimumCGPA: 6.0,
      registrationDeadline: daysFromNow(-5),
      driveDate: daysFromNow(-1),
      location: 'Chennai',
      description:
        'Closed recruitment drive for Node.js and cloud microservices engineering roles. Kept for historical reference and closed-drive filtering.',
    },
  ];

  const seededDrives = [];
  for (const d of sampleDrives) {
    let drive = await Drive.findOne({
      companyName: d.companyName,
      jobRole: d.jobRole,
    });
    if (!drive) {
      drive = await Drive.create({
        ...d,
        createdBy: officer._id,
      });
      console.log(`Created drive: ${drive.companyName} — ${drive.jobRole}`);
    }
    seededDrives.push(drive);
  }

  // 4. Sample Registrations (only eligible combinations)
  const registrationsToEnsure = [
    { student: seededStudents[0], drive: seededDrives[0], status: 'Shortlisted' },
    { student: seededStudents[0], drive: seededDrives[1], status: 'Registered' },
    { student: seededStudents[1], drive: seededDrives[1], status: 'Registered' },
    { student: seededStudents[1], drive: seededDrives[2], status: 'Selected' },
  ];

  for (const pair of registrationsToEnsure) {
    if (!pair.student || !pair.drive) continue;
    const exists = await Registration.findOne({
      studentId: pair.student._id,
      driveId: pair.drive._id,
    });
    if (!exists) {
      const sampleResumeBuffer = Buffer.from(
        `%PDF-1.4\n% Sample CampusBridge Resume for ${pair.student.name}\n%%EOF\n`,
        'utf8'
      );
      const reg = await Registration.create({
        studentId: pair.student._id,
        driveId: pair.drive._id,
        status: pair.status,
        resume: {
          fileName: `${pair.student.name.toLowerCase().replace(/\s+/g, '_')}_resume.pdf`,
          mimeType: 'application/pdf',
          sizeBytes: sampleResumeBuffer.length,
          data: sampleResumeBuffer,
          uploadedAt: new Date(),
        },
      });
      insertAuditEvent({
        actor: pair.student,
        action: 'SEED_REGISTRATION_CREATED',
        entityType: 'Registration',
        entityId: reg._id,
        details: { companyName: pair.drive.companyName, status: pair.status },
      });
    }
  }

  insertAuditEvent({
    actor: officer,
    action: 'DATABASE_SEEDED',
    entityType: 'System',
    details: { drivesCount: seededDrives.length, studentsCount: seededStudents.length },
  });

  console.log('Database seeding completed successfully.');
};

seedDatabase()
  .catch((err) => {
    console.error('Seeding failed:', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectMongoDB();
    closeSQLite();
  });
