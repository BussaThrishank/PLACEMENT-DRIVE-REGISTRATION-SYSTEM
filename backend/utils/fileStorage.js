const fs = require('node:fs');
const fsPromises = require('node:fs/promises');
const path = require('node:path');
const { Readable, pipeline } = require('node:stream');
const { env } = require('../config/env');

const RESUME_DIR = path.resolve(__dirname, '..', 'uploads', 'resumes');

const saveResumeToDisk = async ({ studentId, driveId, fileName, buffer }) => {
  if (env.nodeEnv === 'test') return null;

  try {
    await fsPromises.mkdir(RESUME_DIR, { recursive: true });
    const safeFileName = `${String(driveId)}_${String(studentId)}_${Date.now()}_${path.basename(
      fileName
    )}`;
    const fullPath = path.join(RESUME_DIR, safeFileName);
    await fsPromises.writeFile(fullPath, buffer);
    return path.relative(path.resolve(__dirname, '..'), fullPath);
  } catch {
    // Non-fatal if host disk is read-only; resume Buffer is persisted in MongoDB
    return null;
  }
};

const removeResumeFromDisk = async (relativePath) => {
  if (!relativePath) return;
  try {
    const fullPath = path.resolve(__dirname, '..', relativePath);
    if (!fullPath.startsWith(RESUME_DIR)) return;
    await fsPromises.unlink(fullPath);
  } catch {
    // Ignore missing or already-removed files
  }
};

const streamResumeResponse = async ({ registration, res, download = false }) => {
  const fileName = registration.resume?.fileName || 'resume.pdf';
  const dispositionType = download ? 'attachment' : 'inline';

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader(
    'Content-Disposition',
    `${dispositionType}; filename="${fileName.replace(/"/g, '')}"`
  );

  const storagePath = registration.resume?.storagePath;
  if (storagePath) {
    const fullPath = path.resolve(__dirname, '..', storagePath);
    if (fullPath.startsWith(RESUME_DIR)) {
      try {
        await fsPromises.access(fullPath);
        return new Promise((resolve, reject) => {
          const readStream = fs.createReadStream(fullPath);
          pipeline(readStream, res, (err) => {
            if (err) return reject(err);
            resolve();
          });
        });
      } catch {
        // Disk file absent (e.g. after ephemeral container restart) -> fall back to MongoDB Buffer stream
      }
    }
  }

  const buffer = registration.resume?.data;
  if (!buffer || buffer.length === 0) {
    throw new Error('Resume file payload is unavailable.');
  }

  return new Promise((resolve, reject) => {
    const bufferStream = Readable.from(buffer);
    pipeline(bufferStream, res, (err) => {
      if (err) return reject(err);
      resolve();
    });
  });
};

module.exports = {
  saveResumeToDisk,
  removeResumeFromDisk,
  streamResumeResponse,
};
