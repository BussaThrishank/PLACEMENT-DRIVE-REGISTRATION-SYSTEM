const { Readable, Transform, pipeline } = require('node:stream');
const { Buffer } = require('node:buffer');

const CSV_FORMULA_PREFIX = /^[=+\-@\t\r]/;

const sanitizeCsvCell = (value) => {
  if (value === null || value === undefined) return '';
  let str = String(value);

  // Neutralize spreadsheet formula injection payloads
  if (CSV_FORMULA_PREFIX.test(str)) {
    str = `'${str}`;
  }

  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }

  return str;
};

class CsvTransformStream extends Transform {
  constructor(driveInfo) {
    super({ writableObjectMode: true });
    this.driveInfo = driveInfo;
    this.headerWritten = false;
  }

  _transform(registration, _encoding, callback) {
    try {
      if (!this.headerWritten) {
        const headerRow =
          [
            'Student Name',
            'Email',
            'CGPA',
            'Application Status',
            'Resume File',
            'Registered At',
            'Company',
            'Job Role',
            'Drive Date',
          ].join(',') + '\n';
        this.push(Buffer.from(headerRow, 'utf8'));
        this.headerWritten = true;
      }

      const student = registration.studentId || {};
      const row = [
        sanitizeCsvCell(student.name || 'N/A'),
        sanitizeCsvCell(student.email || 'N/A'),
        sanitizeCsvCell(
          typeof student.cgpa === 'number' ? student.cgpa.toFixed(2) : 'N/A'
        ),
        sanitizeCsvCell(registration.status || 'Registered'),
        sanitizeCsvCell(registration.resume?.fileName || 'Not attached'),
        sanitizeCsvCell(
          registration.registeredAt
            ? new Date(registration.registeredAt).toISOString()
            : ''
        ),
        sanitizeCsvCell(this.driveInfo.companyName),
        sanitizeCsvCell(this.driveInfo.jobRole),
        sanitizeCsvCell(
          this.driveInfo.driveDate
            ? new Date(this.driveInfo.driveDate).toISOString()
            : ''
        ),
      ].join(',') + '\n';

      this.push(Buffer.from(row, 'utf8'));
      callback();
    } catch (error) {
      callback(error);
    }
  }

  _flush(callback) {
    if (!this.headerWritten) {
      const headerRow =
        [
          'Student Name',
          'Email',
          'CGPA',
          'Application Status',
          'Resume File',
          'Registered At',
          'Company',
          'Job Role',
          'Drive Date',
        ].join(',') + '\n';
      this.push(Buffer.from(headerRow, 'utf8'));
    }
    callback();
  }
}

const streamRegistrationsAsCsv = (records, driveInfo, writableResponse) =>
  new Promise((resolve, reject) => {
    const readable = Readable.from(records, { objectMode: true });
    const transformer = new CsvTransformStream(driveInfo);

    pipeline(readable, transformer, writableResponse, (err) => {
      if (err) return reject(err);
      resolve();
    });
  });

module.exports = {
  sanitizeCsvCell,
  CsvTransformStream,
  streamRegistrationsAsCsv,
};
