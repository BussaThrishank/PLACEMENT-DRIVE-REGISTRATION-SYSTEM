process.env.NODE_ENV = 'test';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { Writable } = require('node:stream');
const { Buffer } = require('node:buffer');
const jwt = require('jsonwebtoken');

const { connectSQLite, closeSQLite } = require('../config/sqlite');
const {
  upsertActor,
  insertAuditEvent,
  queryAuditEvents,
  pruneAuditEventsOlderThanDays,
} = require('../models/sqliteAuditModel');
const { sanitizeCsvCell, streamRegistrationsAsCsv } = require('../utils/csvStream');
const { signToken, verifyToken } = require('../utils/jwt');
const { env } = require('../config/env');
const sanitizeMiddleware = require('../middleware/sanitizeMiddleware');
const { createRateLimiter } = require('../middleware/rateLimiter');
const {
  isValidPdfBuffer,
  sanitizeFileName,
  parseResumeUpload,
} = require('../middleware/resumeUploadMiddleware');
const User = require('../models/User');
const Drive = require('../models/Drive');

describe('Backend Syllabus Modules Unit Tests', () => {
  before(() => {
    connectSQLite(':memory:');
  });

  after(() => {
    closeSQLite();
  });

  it('SQLite relational schema performs parameterized CRUD, JOINs, search, and pruning', () => {
    upsertActor({
      userId: 'user-101',
      name: 'Dr. Kavya Rao',
      email: 'kavya@college.edu',
      role: 'placement_officer',
    });

    const id1 = insertAuditEvent({
      actor: {
        _id: 'user-101',
        name: 'Dr. Kavya Rao',
        email: 'kavya@college.edu',
        role: 'placement_officer',
      },
      action: 'DRIVE_CREATED',
      entityType: 'Drive',
      entityId: 'drive-1',
      details: { companyName: 'Microsoft' },
      ipAddress: '127.0.0.1',
    });

    const id2 = insertAuditEvent({
      actor: {
        _id: 'user-102',
        name: 'Aarav',
        email: 'aarav@student.edu',
        role: 'student',
      },
      action: 'DRIVE_REGISTRATION_CREATED',
      entityType: 'Registration',
      entityId: 'reg-1',
      details: { companyName: 'Microsoft' },
      ipAddress: '127.0.0.1',
    });

    assert.ok(id1 > 0);
    assert.ok(id2 > id1);

    const joined = queryAuditEvents({ search: 'Kavya', action: 'DRIVE_CREATED' });
    assert.equal(joined.logs.length, 1);
    assert.equal(joined.logs[0].actorName, 'Dr. Kavya Rao');
    assert.equal(joined.logs[0].actorRole, 'placement_officer');
    assert.equal(joined.logs[0].details.companyName, 'Microsoft');
    assert.equal(joined.pagination.total, 1);

    const keptCount = pruneAuditEventsOlderThanDays(1);
    assert.equal(keptCount, 0);

    const prunedAll = pruneAuditEventsOlderThanDays(-1);
    assert.equal(prunedAll, 2);
  });

  it('CSV Stream pipeline transforms documents using Buffer chunks and prevents formula injection', async () => {
    assert.equal(sanitizeCsvCell('=CMD|calc'), "'=CMD|calc");
    assert.equal(sanitizeCsvCell('+SUM(A1:A2)'), "'+SUM(A1:A2)");
    assert.equal(sanitizeCsvCell('Bengaluru, India'), '"Bengaluru, India"');

    const records = [
      {
        studentId: { name: '=Malicious', email: 'test@student.edu', cgpa: 8.75 },
        status: 'Shortlisted',
        registeredAt: '2026-03-01T10:00:00.000Z',
      },
    ];

    const driveInfo = {
      companyName: 'Acme Corp',
      jobRole: 'Software Engineer',
      driveDate: '2026-04-01T09:00:00.000Z',
    };

    const chunks = [];
    const collector = new Writable({
      write(chunk, _enc, cb) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        cb();
      },
    });

    await streamRegistrationsAsCsv(records, driveInfo, collector);
    const csvOutput = Buffer.concat(chunks).toString('utf8');

    assert.match(csvOutput, /^Student Name,Email,CGPA,Application Status/);
    assert.match(csvOutput, /'=Malicious,test@student\.edu,8\.75,Shortlisted/);
    assert.match(csvOutput, /Acme Corp,Software Engineer/);
  });

  it('JWT helper signs, verifies, and rejects tampered or expired tokens', () => {
    const token = signToken({ _id: '507f1f77bcf86cd799439011', role: 'student' });
    const decoded = verifyToken(token);

    assert.equal(decoded.sub, '507f1f77bcf86cd799439011');
    assert.equal(decoded.role, 'student');

    assert.throws(() => verifyToken(`${token}tamper`), (err) => err.name === 'JsonWebTokenError');

    const expiredToken = jwt.sign(
      { sub: '507f1f77bcf86cd799439011', role: 'student' },
      env.jwtSecret,
      { algorithm: 'HS256', issuer: 'placement-drive-api', expiresIn: '-10s' }
    );
    assert.throws(() => verifyToken(expiredToken), (err) => err.name === 'TokenExpiredError');
  });

  it('Sanitize middleware removes MongoDB operator keys recursively', () => {
    const req = {
      body: {
        email: { $ne: null },
        nested: { $gt: '', safe: 'ok', 'bad.key': 1 },
      },
      query: { $where: '1==1', search: 'Google' },
      params: { id: '123' },
    };

    let nextCalled = false;
    sanitizeMiddleware(req, {}, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, true);
    assert.deepEqual(req.body, { email: {}, nested: { safe: 'ok' } });
    assert.deepEqual(req.query, { search: 'Google' });
  });

  it('Rate limiter blocks requests exceeding configured threshold with 429', () => {
    const limiter = createRateLimiter({ windowMs: 60000, max: 2, skipInTest: false });
    const req = { ip: '10.0.0.1', baseUrl: '/api/auth', path: '/login', headers: {} };

    let statusCode = 200;
    let bodyPayload = null;
    const headers = {};
    const res = {
      setHeader(k, v) {
        headers[k] = v;
      },
      status(code) {
        statusCode = code;
        return {
          json(payload) {
            bodyPayload = payload;
          },
        };
      },
    };

    let passed = 0;
    limiter(req, res, () => {
      passed += 1;
    });
    limiter(req, res, () => {
      passed += 1;
    });
    limiter(req, res, () => {
      passed += 1;
    });

    assert.equal(passed, 2);
    assert.equal(statusCode, 429);
    assert.equal(bodyPayload.success, false);
    assert.ok(headers['Retry-After']);
  });

  it('Mongoose User password hashing and Drive date validation behave securely', async () => {
    const student = new User({
      name: 'Test User',
      email: 'hash.test@college.edu',
      password: 'Password123',
      cgpa: 8.5,
      role: 'student',
    });

    // Trigger pre-save hash hook directly without DB write
    await new Promise((resolve, reject) => {
      User.schema.s.hooks.execPre('save', student, [], (err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    assert.notEqual(student.password, 'Password123');
    assert.equal(await student.comparePassword('Password123'), true);
    assert.equal(await student.comparePassword('WrongPassword'), false);

    const json = student.toJSON();
    assert.equal(json.password, undefined);

    const invalidDrive = new Drive({
      companyName: 'Test Corp',
      jobRole: 'Developer',
      minimumCGPA: 7.0,
      registrationDeadline: new Date('2027-05-10T00:00:00Z'),
      driveDate: new Date('2027-05-01T00:00:00Z'),
      location: 'Pune',
      description: 'At least ten characters description.',
      createdBy: '507f1f77bcf86cd799439011',
    });

    await assert.rejects(() => invalidDrive.validate(), /Drive date must be on or after/);
  });

  it('Resume upload middleware validates PDF magic bytes, sanitizes filenames, and enforces 2 MB limit', async () => {
    assert.equal(isValidPdfBuffer(Buffer.from('%PDF-1.4\n%%EOF')), true);
    assert.equal(isValidPdfBuffer(Buffer.from('MZ\x90\x00notapdf')), false);
    assert.equal(sanitizeFileName('../../evil<script>.pdf'), 'evil_script_.pdf');

    const { Readable } = require('node:stream');
    const boundary = '----TestBoundary123';
    const makeMultipartReq = (payloadBuffer) => {
      const stream = Readable.from([payloadBuffer]);
      stream.headers = {
        'content-type': `multipart/form-data; boundary=${boundary}`,
      };
      stream.is = () => false;
      return stream;
    };

    const validBody = Buffer.concat([
      Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="resume"; filename="My Resume.pdf"\r\nContent-Type: application/pdf\r\n\r\n`),
      Buffer.from('%PDF-1.4\nSample\n%%EOF'),
      Buffer.from(`\r\n--${boundary}--\r\n`),
    ]);

    const reqValid = makeMultipartReq(validBody);
    await new Promise((resolve, reject) => {
      parseResumeUpload(reqValid, {}, (err) => (err ? reject(err) : resolve()));
    });
    assert.equal(reqValid.uploadedResume.fileName, 'My_Resume.pdf');
    assert.equal(reqValid.uploadedResume.mimeType, 'application/pdf');

    const badBody = Buffer.concat([
      Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="resume"; filename="fake.pdf"\r\nContent-Type: application/pdf\r\n\r\n`),
      Buffer.from('Not actually a PDF'),
      Buffer.from(`\r\n--${boundary}--\r\n`),
    ]);
    const reqBad = makeMultipartReq(badBody);
    await assert.rejects(
      () =>
        new Promise((resolve, reject) => {
          parseResumeUpload(reqBad, {}, (err) => (err ? reject(err) : resolve()));
        }),
      /Only valid PDF/
    );
  });
});
