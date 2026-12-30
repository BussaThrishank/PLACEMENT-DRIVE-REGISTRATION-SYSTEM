const path = require('node:path');
const { Buffer } = require('node:buffer');
const AppError = require('../utils/AppError');

const MAX_PDF_BYTES = 2 * 1024 * 1024; // 2 MB
const MAX_MULTIPART_BYTES = MAX_PDF_BYTES + 256 * 1024; // 2 MB + multipart header allowance

const extractBoundary = (contentType = '') => {
  const match = contentType.match(/boundary=(?:"([^"]+)"|([^;\s]+))/i);
  return match ? match[1] || match[2] : null;
};

const sanitizeFileName = (rawName = 'resume.pdf') => {
  const base = path.basename(String(rawName || 'resume.pdf')).trim();
  const cleaned = base.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/^_+/, '') || 'resume.pdf';
  const withExt = cleaned.toLowerCase().endsWith('.pdf') ? cleaned : `${cleaned}.pdf`;
  return withExt.slice(0, 120);
};

const isValidPdfBuffer = (buffer) =>
  Buffer.isBuffer(buffer) &&
  buffer.length >= 5 &&
  buffer.subarray(0, 5).toString('ascii') === '%PDF-';

const collectStreamBuffer = (req, maxBytes) =>
  new Promise((resolve, reject) => {
    const chunks = [];
    let totalBytes = 0;
    let exceeded = false;

    req.on('data', (chunk) => {
      if (exceeded) return;
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      totalBytes += buf.length;
      if (totalBytes > maxBytes) {
        exceeded = true;
        chunks.length = 0;
        return;
      }
      chunks.push(buf);
    });

    req.on('end', () => {
      if (exceeded) {
        return reject(new AppError('Resume file size must not exceed 2 MB.', 413));
      }
      resolve(Buffer.concat(chunks));
    });

    req.on('error', (err) => {
      reject(new AppError(`Failed to read uploaded resume stream: ${err.message}`, 400));
    });
  });

const parseMultipartFile = (rawBuffer, boundary) => {
  const boundaryBuf = Buffer.from(`--${boundary}`, 'latin1');
  const headerDelimiter = Buffer.from('\r\n\r\n', 'latin1');
  const crlf = Buffer.from('\r\n', 'latin1');

  let searchStart = rawBuffer.indexOf(boundaryBuf);
  const candidates = [];

  while (searchStart !== -1) {
    const partStart = searchStart + boundaryBuf.length;

    // End boundary "--boundary--"
    if (rawBuffer.subarray(partStart, partStart + 2).toString('latin1') === '--') {
      break;
    }

    const contentStart = rawBuffer.subarray(partStart, partStart + 2).equals(crlf)
      ? partStart + 2
      : partStart;

    const nextBoundary = rawBuffer.indexOf(boundaryBuf, contentStart);
    if (nextBoundary === -1) break;

    const headerEnd = rawBuffer.indexOf(headerDelimiter, contentStart);
    if (headerEnd !== -1 && headerEnd < nextBoundary) {
      const headersText = rawBuffer.subarray(contentStart, headerEnd).toString('utf8');
      let bodyEnd = nextBoundary;
      if (
        bodyEnd >= 2 &&
        rawBuffer.subarray(bodyEnd - 2, bodyEnd).equals(crlf)
      ) {
        bodyEnd -= 2;
      }

      const dispositionMatch = headersText.match(
        /Content-Disposition:\s*form-data;\s*([^\r\n]+)/i
      );
      if (dispositionMatch) {
        const attrs = dispositionMatch[1];
        const fieldNameMatch = attrs.match(/name="([^"]+)"/i);
        const fileNameMatch = attrs.match(/filename="([^"]*)"/i);
        const contentTypeMatch = headersText.match(/Content-Type:\s*([^\r\n;]+)/i);

        if (fileNameMatch && fileNameMatch[1]) {
          candidates.push({
            fieldName: fieldNameMatch ? fieldNameMatch[1] : 'file',
            fileName: fileNameMatch[1],
            mimeType: contentTypeMatch ? contentTypeMatch[1].trim().toLowerCase() : '',
            buffer: rawBuffer.subarray(headerEnd + headerDelimiter.length, bodyEnd),
          });
        }
      }
    }

    searchStart = nextBoundary;
  }

  return (
    candidates.find((item) => item.fieldName === 'resume') ||
    candidates[0] ||
    null
  );
};

const parseResumeUpload = async (req, _res, next) => {
  try {
    const contentType = String(req.headers['content-type'] || '');

    // Optional JSON base64 resume support for API clients
    if (contentType.includes('application/json')) {
      const { resumeBase64, resumeFileName, resumeMimeType } = req.body || {};
      if (!resumeBase64) {
        return next(
          new AppError('Please upload your resume (PDF) to apply for this placement drive.', 400)
        );
      }

      const cleanBase64 = String(resumeBase64).replace(/^data:application\/pdf;base64,/i, '');
      const buffer = Buffer.from(cleanBase64, 'base64');

      if (buffer.length === 0) {
        return next(new AppError('Uploaded resume file is empty.', 400));
      }
      if (buffer.length > MAX_PDF_BYTES) {
        return next(new AppError('Resume file size must not exceed 2 MB.', 413));
      }
      if (
        (resumeMimeType && resumeMimeType !== 'application/pdf') ||
        !isValidPdfBuffer(buffer)
      ) {
        return next(new AppError('Only valid PDF (.pdf) resume files are allowed.', 400));
      }

      req.uploadedResume = {
        fileName: sanitizeFileName(resumeFileName || 'resume.pdf'),
        mimeType: 'application/pdf',
        sizeBytes: buffer.length,
        buffer,
      };
      return next();
    }

    if (!contentType.toLowerCase().includes('multipart/form-data')) {
      return next(
        new AppError('Please upload your resume (PDF) to apply for this placement drive.', 400)
      );
    }

    const boundary = extractBoundary(contentType);
    if (!boundary) {
      return next(new AppError('Invalid multipart form-data upload boundary.', 400));
    }

    const rawBuffer = await collectStreamBuffer(req, MAX_MULTIPART_BYTES);
    const parsedFile = parseMultipartFile(rawBuffer, boundary);

    if (!parsedFile || !parsedFile.buffer || parsedFile.buffer.length === 0) {
      return next(
        new AppError('Please upload your resume (PDF) to apply for this placement drive.', 400)
      );
    }

    if (parsedFile.buffer.length > MAX_PDF_BYTES) {
      return next(new AppError('Resume file size must not exceed 2 MB.', 413));
    }

    const looksLikePdfMime =
      !parsedFile.mimeType ||
      parsedFile.mimeType === 'application/pdf' ||
      parsedFile.mimeType === 'application/octet-stream';
    const looksLikePdfExt = parsedFile.fileName.toLowerCase().endsWith('.pdf');

    if (!looksLikePdfMime || !looksLikePdfExt || !isValidPdfBuffer(parsedFile.buffer)) {
      return next(new AppError('Only valid PDF (.pdf) resume files are allowed.', 400));
    }

    req.uploadedResume = {
      fileName: sanitizeFileName(parsedFile.fileName),
      mimeType: 'application/pdf',
      sizeBytes: parsedFile.buffer.length,
      buffer: parsedFile.buffer,
    };

    return next();
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  parseResumeUpload,
  MAX_PDF_BYTES,
  sanitizeFileName,
  isValidPdfBuffer,
};
