process.env.NODE_ENV = 'test';

const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const { connectSQLite, closeSQLite } = require('../config/sqlite');
const User = require('../models/User');
const Drive = require('../models/Drive');
const Registration = require('../models/Registration');
const app = require('../app');

// Lightweight deterministic in-memory Mongoose store for CI/offline verification
// when MONGO_URI is not attached.
const createInMemoryStore = () => {
  const users = [];
  const drives = [];
  const registrations = [];

  const toId = () => new mongoose.Types.ObjectId();

  const matchesFilter = (doc, filter = {}) => {
    for (const [key, cond] of Object.entries(filter)) {
      if (key === '$and') {
        const allMatch = cond.every((sub) => matchesFilter(doc, sub));
        if (!allMatch) return false;
        continue;
      }
      if (key === '$or') {
        const anyMatch = cond.some((sub) => matchesFilter(doc, sub));
        if (!anyMatch) return false;
        continue;
      }
      const val = doc[key];
      if (cond instanceof RegExp) {
        if (!cond.test(String(val || ''))) return false;
      } else if (cond && typeof cond === 'object' && !Array.isArray(cond) && !(cond instanceof mongoose.Types.ObjectId)) {
        if ('$ne' in cond) {
          if (String(val) === String(cond.$ne)) return false;
        }
        if ('$in' in cond) {
          const allowed = cond.$in.map(String);
          if (!allowed.includes(String(val))) return false;
        }
        if ('$gte' in cond) {
          const lhs = val instanceof Date ? val.getTime() : Number(val);
          const rhs = cond.$gte instanceof Date ? cond.$gte.getTime() : Number(cond.$gte);
          if (!(lhs >= rhs)) return false;
        }
        if ('$lte' in cond) {
          const lhs = val instanceof Date ? val.getTime() : Number(val);
          const rhs = cond.$lte instanceof Date ? cond.$lte.getTime() : Number(cond.$lte);
          if (!(lhs <= rhs)) return false;
        }
        if ('$lt' in cond) {
          const lhs = val instanceof Date ? val.getTime() : Number(val);
          const rhs = cond.$lt instanceof Date ? cond.$lt.getTime() : Number(cond.$lt);
          if (!(lhs < rhs)) return false;
        }
      } else if (String(val) !== String(cond)) {
        return false;
      }
    }
    return true;
  };

  const wrapUser = (raw) => {
    if (!raw) return null;
    const obj = { ...raw };
    return {
      ...obj,
      comparePassword: (candidate) => bcrypt.compare(candidate, raw.password),
      toObject: () => {
        const copy = { ...raw };
        delete copy.password;
        return copy;
      },
      toJSON: () => {
        const copy = { ...raw };
        delete copy.password;
        return copy;
      },
    };
  };

  const wrapDrive = (raw) => {
    if (!raw) return null;
    const computeIsOpen = (d) =>
      d.status !== 'closed' && Date.now() <= new Date(d.registrationDeadline).getTime();
    const obj = {
      ...raw,
      isOpen: computeIsOpen(raw),
      toObject() {
        return {
          ...raw,
          isOpen: computeIsOpen(raw),
        };
      },
      async save() {
        const idx = drives.findIndex((d) => String(d._id) === String(this._id));
        const updated = {
          ...raw,
          companyName: this.companyName,
          jobRole: this.jobRole,
          minimumCGPA: this.minimumCGPA,
          registrationDeadline: new Date(this.registrationDeadline),
          driveDate: new Date(this.driveDate),
          location: this.location,
          description: this.description,
          status: this.status || raw.status || 'open',
          updatedAt: new Date(),
        };
        if (idx >= 0) drives[idx] = updated;
        Object.assign(raw, updated);
        return this;
      },
      async deleteOne() {
        const idx = drives.findIndex((d) => String(d._id) === String(this._id));
        if (idx >= 0) drives.splice(idx, 1);
        return { deletedCount: 1 };
      },
    };
    return obj;
  };

  const wrapRegistration = (raw) => {
    if (!raw) return null;
    const stripData = (obj) => {
      const copy = { ...obj };
      if (copy.resume) {
        copy.resume = { ...copy.resume };
        delete copy.resume.data;
      }
      copy.hasResume = Boolean(copy.resume && copy.resume.fileName);
      return copy;
    };
    const instance = {
      ...raw,
      hasResume: Boolean(raw.resume && raw.resume.fileName),
      toObject() {
        return stripData(this);
      },
      toJSON() {
        return stripData(this);
      },
      async populate(field) {
        if (field === 'driveId') {
          const d = drives.find((item) => String(item._id) === String(raw.driveId));
          this.driveId = d ? { ...d } : null;
        } else if (field === 'studentId') {
          const u = users.find((item) => String(item._id) === String(raw.studentId));
          this.studentId = u ? { _id: u._id, name: u.name, email: u.email, cgpa: u.cgpa } : null;
        }
        return this;
      },
      async save() {
        const idx = registrations.findIndex((r) => String(r._id) === String(this._id));
        raw.status = this.status;
        raw.updatedAt = new Date();
        if (idx >= 0) registrations[idx] = { ...raw };
        return this;
      },
    };
    return instance;
  };

  const buildQuery = (collection, filter, mapper, populateFn) => {
    let rows = collection.filter((item) => matchesFilter(item, filter)).map(mapper);
    let sortSpec = null;
    let skipCount = 0;
    let limitCount = null;
    const populates = [];

    const execute = async () => {
      let out = [...rows];
      for (const pop of populates) {
        out = out.map((item) => pop(item));
      }
      if (sortSpec) {
        const [[field, dir]] = Object.entries(sortSpec);
        out.sort((a, b) => {
          const av = a[field] instanceof Date ? a[field].getTime() : a[field];
          const bv = b[field] instanceof Date ? b[field].getTime() : b[field];
          if (av === bv) return 0;
          return av > bv ? dir : -dir;
        });
      }
      if (skipCount) out = out.slice(skipCount);
      if (limitCount !== null) out = out.slice(0, limitCount);
      return out;
    };

    const queryObj = {
      populate(field) {
        populates.push((item) => populateFn(item, field));
        return queryObj;
      },
      select() {
        return queryObj;
      },
      sort(spec) {
        sortSpec = spec;
        return queryObj;
      },
      skip(n) {
        skipCount = n;
        return queryObj;
      },
      limit(n) {
        limitCount = n;
        return queryObj;
      },
      lean() {
        return queryObj;
      },
      then(resolve, reject) {
        return execute().then(resolve, reject);
      },
    };
    return queryObj;
  };

  const populateDrive = (driveObj, field) => {
    if (field === 'createdBy') {
      const creator = users.find((u) => String(u._id) === String(driveObj.createdBy));
      return {
        ...driveObj,
        createdBy: creator ? { _id: creator._id, name: creator.name, email: creator.email } : null,
      };
    }
    return driveObj;
  };

  const populateReg = (regObj, field) => {
    if (field === 'driveId') {
      const d = drives.find((item) => String(item._id) === String(regObj.driveId));
      return { ...regObj, driveId: d ? { ...d } : null };
    }
    if (field === 'studentId') {
      const u = users.find((item) => String(item._id) === String(regObj.studentId));
      return {
        ...regObj,
        studentId: u
          ? { _id: u._id, name: u.name, email: u.email, cgpa: u.cgpa, createdAt: u.createdAt }
          : null,
      };
    }
    return regObj;
  };

  const originals = {
    User: {
      findOne: User.findOne,
      findById: User.findById,
      create: User.create,
      countDocuments: User.countDocuments,
    },
    Drive: {
      find: Drive.find,
      findOne: Drive.findOne,
      findById: Drive.findById,
      create: Drive.create,
      countDocuments: Drive.countDocuments,
      distinct: Drive.distinct,
      aggregate: Drive.aggregate,
    },
    Registration: {
      find: Registration.find,
      findOne: Registration.findOne,
      findById: Registration.findById,
      create: Registration.create,
      countDocuments: Registration.countDocuments,
      deleteMany: Registration.deleteMany,
      aggregate: Registration.aggregate,
    },
  };

  const install = () => {
    User.findOne = (filter) => {
      const match = users.find((u) => matchesFilter(u, filter));
      const result = wrapUser(match);
      return {
        select: () => Promise.resolve(result),
        then: (resolve, reject) => Promise.resolve(result).then(resolve, reject),
      };
    };
    User.findById = async (id) => {
      const match = users.find((u) => String(u._id) === String(id));
      return wrapUser(match);
    };
    User.create = async (payload) => {
      if (users.some((u) => u.email === payload.email)) {
        const err = new Error('Duplicate email');
        err.code = 11000;
        err.keyPattern = { email: 1 };
        throw err;
      }
      const hashedPassword = await bcrypt.hash(payload.password, 4);
      const doc = {
        _id: toId(),
        name: payload.name,
        email: payload.email.toLowerCase(),
        password: hashedPassword,
        cgpa: payload.cgpa ?? null,
        role: payload.role || 'student',
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      users.push(doc);
      return wrapUser(doc);
    };
    User.countDocuments = async (filter = {}) =>
      users.filter((u) => matchesFilter(u, filter)).length;

    Drive.find = (filter = {}) => buildQuery(drives, filter, wrapDrive, populateDrive);
    Drive.findOne = async (filter = {}) => {
      const match = drives.find((d) => matchesFilter(d, filter));
      return wrapDrive(match);
    };
    Drive.findById = (id) => {
      const match = drives.find((d) => String(d._id) === String(id));
      const wrapped = wrapDrive(match);
      return {
        populate: async (field) => (wrapped ? populateDrive(wrapped, field) : null),
        then: (resolve, reject) => Promise.resolve(wrapped).then(resolve, reject),
      };
    };
    Drive.create = async (payload) => {
      const doc = {
        _id: toId(),
        ...payload,
        status: payload.status || 'open',
        registrationDeadline: new Date(payload.registrationDeadline),
        driveDate: new Date(payload.driveDate),
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      drives.push(doc);
      return wrapDrive(doc);
    };
    Drive.countDocuments = async (filter = {}) =>
      drives.filter((d) => matchesFilter(d, filter)).length;
    Drive.distinct = async (field) => [...new Set(drives.map((d) => d[field]))];
    Drive.aggregate = async () =>
      drives.map((d) => ({
        _id: d._id,
        companyName: d.companyName,
        jobRole: d.jobRole,
        minimumCGPA: d.minimumCGPA,
        registrations: registrations.filter((r) => String(r.driveId) === String(d._id)).length,
      }));

    Registration.find = (filter = {}) =>
      buildQuery(registrations, filter, wrapRegistration, populateReg);
    Registration.findOne = (filter = {}) => {
      const match = registrations.find((r) => matchesFilter(r, filter));
      const wrapped = wrapRegistration(match);
      return {
        select: async () => wrapped,
        then: (resolve, reject) => Promise.resolve(wrapped).then(resolve, reject),
      };
    };
    Registration.findById = (id) => {
      const match = registrations.find((r) => String(r._id) === String(id));
      const wrapped = wrapRegistration(match);
      const q = {
        populate(field) {
          if (wrapped) {
            const populated = populateReg(wrapped, field);
            wrapped[field] = populated[field];
          }
          return q;
        },
        select() {
          return q;
        },
        then(resolve, reject) {
          return Promise.resolve(wrapped).then(resolve, reject);
        },
      };
      return q;
    };
    Registration.create = async (payload) => {
      const dup = registrations.some(
        (r) =>
          String(r.studentId) === String(payload.studentId) &&
          String(r.driveId) === String(payload.driveId)
      );
      if (dup) {
        const err = new Error('Duplicate registration');
        err.code = 11000;
        err.keyPattern = { studentId: 1, driveId: 1 };
        throw err;
      }
      const doc = {
        _id: toId(),
        studentId: payload.studentId,
        driveId: payload.driveId,
        status: payload.status || 'Registered',
        registeredAt: payload.registeredAt || new Date(),
        resume: payload.resume || null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      registrations.push(doc);
      return wrapRegistration(doc);
    };
    Registration.countDocuments = async (filter = {}) =>
      registrations.filter((r) => matchesFilter(r, filter)).length;
    Registration.deleteMany = async (filter = {}) => {
      const beforeCount = registrations.length;
      for (let i = registrations.length - 1; i >= 0; i -= 1) {
        if (matchesFilter(registrations[i], filter)) {
          registrations.splice(i, 1);
        }
      }
      return { deletedCount: beforeCount - registrations.length };
    };
    Registration.aggregate = async (pipeline = []) => {
      if (pipeline.some((stage) => stage.$group?._id === '$driveId')) {
        const matched = pipeline[0]?.$match?.driveId?.$in || [];
        const allowed = new Set(matched.map(String));
        const counts = new Map();
        for (const r of registrations) {
          const id = String(r.driveId);
          if (allowed.size === 0 || allowed.has(id)) {
            counts.set(id, (counts.get(id) || 0) + 1);
          }
        }
        return [...counts.entries()].map(([id, count]) => ({ _id: id, count }));
      }
      if (pipeline.some((stage) => stage.$group?._id === '$status')) {
        const counts = new Map();
        for (const r of registrations) {
          counts.set(r.status, (counts.get(r.status) || 0) + 1);
        }
        return [...counts.entries()].map(([status, count]) => ({ status, count }));
      }
      const byDate = new Map();
      for (const r of registrations) {
        const dateStr = new Date(r.registeredAt).toISOString().slice(0, 10);
        byDate.set(dateStr, (byDate.get(dateStr) || 0) + 1);
      }
      return [...byDate.entries()].map(([date, count]) => ({
        date,
        registrations: count,
      }));
    };
  };

  const reset = () => {
    users.length = 0;
    drives.length = 0;
    registrations.length = 0;
  };

  const restore = () => {
    Object.assign(User, originals.User);
    Object.assign(Drive, originals.Drive);
    Object.assign(Registration, originals.Registration);
  };

  return { install, reset, restore };
};

describe('Placement Drive API End-to-End Integration', () => {
  const store = createInMemoryStore();
  let officerToken = '';
  let highCgpaStudentToken = '';
  let lowCgpaStudentToken = '';

  before(() => {
    connectSQLite(':memory:');
    store.install();
  });

  after(() => {
    store.restore();
    closeSQLite();
  });

  beforeEach(async () => {
    store.reset();

    // Seed an officer directly via User.create
    await User.create({
      name: 'Placement Officer',
      email: 'officer@college.edu',
      password: 'OfficerPass123',
      role: 'placement_officer',
      cgpa: null,
    });

    const officerLoginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'officer@college.edu', password: 'OfficerPass123' })
      .expect(200);
    officerToken = officerLoginRes.body.data.token;

    const highRegRes = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'High Achiever',
        email: 'high@student.edu',
        password: 'StudentPass123',
        confirmPassword: 'StudentPass123',
        cgpa: 8.9,
      })
      .expect(201);
    highCgpaStudentToken = highRegRes.body.data.token;

    const lowRegRes = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Low CGPA Student',
        email: 'low@student.edu',
        password: 'StudentPass123',
        confirmPassword: 'StudentPass123',
        cgpa: 6.2,
      })
      .expect(201);
    lowCgpaStudentToken = lowRegRes.body.data.token;
  });

  it('GET /api/health returns 200 and database diagnostics', async () => {
    const res = await request(app).get('/api/health').expect(200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.status, 'ok');
    assert.equal(res.body.data.databases.sqlite.connected, true);
  });

  it('Blocks public placement officer registration & enforces unique emails', async () => {
    const escalateRes = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Attacker',
        email: 'attacker@college.edu',
        password: 'Password123',
        cgpa: 9.0,
        role: 'placement_officer',
      })
      .expect(403);
    assert.equal(escalateRes.body.success, false);

    await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Duplicate',
        email: 'high@student.edu',
        password: 'Password123',
        cgpa: 8.5,
      })
      .expect(409);
  });

  it('Allows authenticated officer provisioning and blocks student provisioning', async () => {
    await request(app)
      .post('/api/auth/officers')
      .set('Authorization', `Bearer ${highCgpaStudentToken}`)
      .send({
        name: 'Unauthorized',
        email: 'unauth@college.edu',
        password: 'Password123',
      })
      .expect(403);

    const res = await request(app)
      .post('/api/auth/officers')
      .set('Authorization', `Bearer ${officerToken}`)
      .send({
        name: 'Second Officer',
        email: 'officer2@college.edu',
        password: 'Password123',
      })
      .expect(201);

    assert.equal(res.body.data.user.role, 'placement_officer');
  });

  it('Enforces RBAC on drive CRUD, CGPA eligibility, deadlines, duplicate prevention, and CSV streaming', async () => {
    const futureDeadline = new Date(Date.now() + 7 * 86400000).toISOString();
    const futureDriveDate = new Date(Date.now() + 14 * 86400000).toISOString();

    // Student cannot create drive
    await request(app)
      .post('/api/drives')
      .set('Authorization', `Bearer ${highCgpaStudentToken}`)
      .send({
        companyName: 'Google',
        jobRole: 'SWE',
        minimumCGPA: 8.0,
        registrationDeadline: futureDeadline,
        driveDate: futureDriveDate,
        location: 'Bengaluru',
        description: 'Software Engineering campus hiring drive.',
      })
      .expect(403);

    // Officer creates open drive (minCGPA 7.5)
    const createOpen = await request(app)
      .post('/api/drives')
      .set('Authorization', `Bearer ${officerToken}`)
      .send({
        companyName: 'Microsoft',
        jobRole: 'Software Engineer',
        minimumCGPA: 7.5,
        registrationDeadline: futureDeadline,
        driveDate: futureDriveDate,
        location: 'Hyderabad',
        description: 'Campus recruitment drive for SDE-1 positions.',
      })
      .expect(201);

    const openDriveId = createOpen.body.data.drive._id;

    // Officer creates closed drive
    const pastDeadline = new Date(Date.now() - 5 * 86400000).toISOString();
    const pastDriveDate = new Date(Date.now() - 2 * 86400000).toISOString();
    const createClosed = await request(app)
      .post('/api/drives')
      .set('Authorization', `Bearer ${officerToken}`)
      .send({
        companyName: 'ExpiredCorp',
        jobRole: 'Analyst',
        minimumCGPA: 6.0,
        registrationDeadline: pastDeadline,
        driveDate: pastDriveDate,
        location: 'Pune',
        description: 'Expired drive used to verify server-side deadline blocking.',
      })
      .expect(201);

    const closedDriveId = createClosed.body.data.drive._id;

    // Public search & filter
    const listRes = await request(app)
      .get('/api/drives?search=micro&status=open')
      .expect(200);
    assert.equal(listRes.body.data.drives.length, 1);
    assert.equal(listRes.body.data.drives[0].companyName, 'Microsoft');

    const samplePdf = Buffer.from('%PDF-1.4\n% Sample Student Resume\n%%EOF\n');

    // Placement officer cannot register as student
    await request(app)
      .post(`/api/drives/${openDriveId}/register`)
      .set('Authorization', `Bearer ${officerToken}`)
      .attach('resume', samplePdf, 'officer.pdf')
      .expect(403);

    // Registration without PDF resume rejected
    const missingResumeRes = await request(app)
      .post(`/api/drives/${openDriveId}/register`)
      .set('Authorization', `Bearer ${highCgpaStudentToken}`)
      .expect(400);
    assert.match(missingResumeRes.body.message, /upload your resume/i);

    // Disguised non-PDF file rejected
    const fakePdfRes = await request(app)
      .post(`/api/drives/${openDriveId}/register`)
      .set('Authorization', `Bearer ${highCgpaStudentToken}`)
      .attach('resume', Buffer.from('not-a-pdf-content'), 'fake.pdf')
      .expect(400);
    assert.match(fakePdfRes.body.message, /Only valid PDF/i);

    // Low CGPA student rejected by backend
    const lowCgpaAttempt = await request(app)
      .post(`/api/drives/${openDriveId}/register`)
      .set('Authorization', `Bearer ${lowCgpaStudentToken}`)
      .attach('resume', samplePdf, 'low_cgpa.pdf')
      .expect(400);
    assert.match(lowCgpaAttempt.body.message, /minimum required CGPA/i);

    // Expired deadline rejected by backend
    const closedAttempt = await request(app)
      .post(`/api/drives/${closedDriveId}/register`)
      .set('Authorization', `Bearer ${highCgpaStudentToken}`)
      .attach('resume', samplePdf, 'aarav_resume.pdf')
      .expect(400);
    assert.match(closedAttempt.body.message, /closed/i);

    // Officer manually closes open drive, blocking registration, then reopens it
    const manualCloseRes = await request(app)
      .patch(`/api/drives/${openDriveId}/status`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ status: 'closed' })
      .expect(200);
    assert.equal(manualCloseRes.body.data.drive.status, 'closed');
    assert.equal(manualCloseRes.body.data.drive.isOpen, false);

    const closedSearchRes = await request(app)
      .get('/api/drives?search=micro&status=closed')
      .expect(200);
    assert.equal(closedSearchRes.body.data.drives.length, 1);

    const manualClosedAttempt = await request(app)
      .post(`/api/drives/${openDriveId}/register`)
      .set('Authorization', `Bearer ${highCgpaStudentToken}`)
      .attach('resume', samplePdf, 'aarav_resume.pdf')
      .expect(400);
    assert.match(manualClosedAttempt.body.message, /closed/i);

    // Cannot reopen an expired drive without updating deadline
    await request(app)
      .patch(`/api/drives/${closedDriveId}/status`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ status: 'open' })
      .expect(400);

    const reopenRes = await request(app)
      .patch(`/api/drives/${openDriveId}/status`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ status: 'open' })
      .expect(200);
    assert.equal(reopenRes.body.data.drive.status, 'open');
    assert.equal(reopenRes.body.data.drive.isOpen, true);

    // Eligible student succeeds with PDF upload
    const regSuccess = await request(app)
      .post(`/api/drives/${openDriveId}/register`)
      .set('Authorization', `Bearer ${highCgpaStudentToken}`)
      .attach('resume', samplePdf, 'aarav_resume.pdf')
      .expect(201);
    const registrationId = regSuccess.body.data.registration._id;
    assert.equal(regSuccess.body.data.registration.resume.fileName, 'aarav_resume.pdf');
    assert.equal(regSuccess.body.data.registration.resume.data, undefined);

    // Resume download authorized for owner & officer, blocked for another student
    const ownerResumeRes = await request(app)
      .get(`/api/registrations/${registrationId}/resume`)
      .set('Authorization', `Bearer ${highCgpaStudentToken}`)
      .expect(200);
    assert.match(ownerResumeRes.headers['content-type'], /application\/pdf/);

    await request(app)
      .get(`/api/registrations/${registrationId}/resume`)
      .set('Authorization', `Bearer ${lowCgpaStudentToken}`)
      .expect(403);

    const officerResumeRes = await request(app)
      .get(`/api/registrations/${registrationId}/resume?download=1`)
      .set('Authorization', `Bearer ${officerToken}`)
      .expect(200);
    assert.match(officerResumeRes.headers['content-disposition'], /attachment; filename="aarav_resume\.pdf"/);

    // Duplicate registration rejected with 409
    await request(app)
      .post(`/api/drives/${openDriveId}/register`)
      .set('Authorization', `Bearer ${highCgpaStudentToken}`)
      .attach('resume', samplePdf, 'aarav_resume.pdf')
      .expect(409);

    // Student views own applications
    const myApps = await request(app)
      .get('/api/registrations/my')
      .set('Authorization', `Bearer ${highCgpaStudentToken}`)
      .expect(200);
    assert.equal(myApps.body.data.registrations.length, 1);
    assert.equal(myApps.body.data.registrations[0].driveId.companyName, 'Microsoft');

    // Low CGPA student has 0 applications
    const lowApps = await request(app)
      .get('/api/registrations/my')
      .set('Authorization', `Bearer ${lowCgpaStudentToken}`)
      .expect(200);
    assert.equal(lowApps.body.data.registrations.length, 0);

    // Student cannot inspect drive applicants
    await request(app)
      .get(`/api/drives/${openDriveId}/registrations`)
      .set('Authorization', `Bearer ${highCgpaStudentToken}`)
      .expect(403);

    // Officer inspects applicants, updates status, and exports CSV stream
    const driveRegs = await request(app)
      .get(`/api/drives/${openDriveId}/registrations?sortBy=cgpa&sortOrder=desc`)
      .set('Authorization', `Bearer ${officerToken}`)
      .expect(200);
    assert.equal(driveRegs.body.data.registrations.length, 1);
    assert.equal(driveRegs.body.data.registrations[0].studentId.email, 'high@student.edu');

    const statusUpdate = await request(app)
      .patch(`/api/registrations/${registrationId}/status`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ status: 'Shortlisted' })
      .expect(200);
    assert.equal(statusUpdate.body.data.registration.status, 'Shortlisted');

    const csvExport = await request(app)
      .get(`/api/drives/${openDriveId}/registrations/export`)
      .set('Authorization', `Bearer ${officerToken}`)
      .expect(200);
    assert.match(csvExport.headers['content-type'], /text\/csv/);
    assert.match(csvExport.text, /High Achiever,high@student\.edu,8\.90,Shortlisted,aarav_resume\.pdf/);

    // Officer analytics & SQLite audit logs
    const analytics = await request(app)
      .get('/api/analytics/overview')
      .set('Authorization', `Bearer ${officerToken}`)
      .expect(200);
    assert.equal(analytics.body.data.stats.totalDrives, 2);
    assert.equal(analytics.body.data.stats.totalRegistrations, 1);

    const auditLogs = await request(app)
      .get('/api/audit/logs')
      .set('Authorization', `Bearer ${officerToken}`)
      .expect(200);
    assert.ok(auditLogs.body.data.logs.length >= 3);

    // Officer updates and deletes drive (cascading registrations)
    const updateRes = await request(app)
      .put(`/api/drives/${openDriveId}`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ location: 'Hyderabad / Remote' })
      .expect(200);
    assert.equal(updateRes.body.data.drive.location, 'Hyderabad / Remote');

    const deleteRes = await request(app)
      .delete(`/api/drives/${openDriveId}`)
      .set('Authorization', `Bearer ${officerToken}`)
      .expect(200);
    assert.equal(deleteRes.body.data.removedRegistrations, 1);
  });

  it('Rejects malformed ObjectId and unauthenticated protected requests cleanly', async () => {
    await request(app).get('/api/auth/me').expect(401);
    await request(app).get('/api/drives/not-a-valid-object-id').expect(400);
  });
});
