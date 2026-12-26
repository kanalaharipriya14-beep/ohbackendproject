const { Transform, Duplex, Readable } = require('stream');
const fs = require('fs');
const path = require('path');
const { UPLOADS_ROOT } = require('./fileHelper');

/**
 * Escapes a single value for safe RFC 4180 CSV output.
 * Also guards against CSV formula injection in spreadsheet tools.
 */
const escapeCsvCell = (value) => {
  if (value === null || value === undefined) return '';
  let str = value instanceof Date ? value.toISOString() : String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (str.includes('"') || str.includes(',') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

/**
 * Transform stream that converts Mongoose document objects into CSV Buffer chunks.
 */
class CsvTransformStream extends Transform {
  constructor(columns) {
    super({ objectMode: true, writableObjectMode: true, readableObjectMode: false });
    this.columns = columns;
    this.headerSent = false;
  }

  _transform(record, _encoding, callback) {
    try {
      let chunk = '';
      if (!this.headerSent) {
        // Prepend UTF-8 BOM Buffer for clean Excel compatibility
        const bom = Buffer.from([0xef, 0xbb, 0xbf]);
        const headerLine = this.columns.map((c) => escapeCsvCell(c.header)).join(',') + '\n';
        this.push(Buffer.concat([bom, Buffer.from(headerLine, 'utf8')]));
        this.headerSent = true;
      }

      const row = this.columns
        .map((c) => {
          const val = typeof c.accessor === 'function' ? c.accessor(record) : record[c.accessor];
          return escapeCsvCell(val);
        })
        .join(',');

      chunk = row + '\n';
      this.push(Buffer.from(chunk, 'utf8'));
      callback();
    } catch (err) {
      callback(err);
    }
  }

  _flush(callback) {
    // Emit header-only CSV if dataset is empty
    if (!this.headerSent) {
      const bom = Buffer.from([0xef, 0xbb, 0xbf]);
      const headerLine = this.columns.map((c) => escapeCsvCell(c.header)).join(',') + '\n';
      this.push(Buffer.concat([bom, Buffer.from(headerLine, 'utf8')]));
    }
    callback();
  }
}

/**
 * Small Duplex stream utility that counts bytes flowing through it
 * while passing Buffers unchanged (demonstrates Duplex + Buffer handling).
 */
class ByteCounterDuplex extends Duplex {
  constructor() {
    super();
    this.totalBytes = 0;
  }

  _write(chunk, _encoding, callback) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    this.totalBytes += buf.length;
    this.push(buf);
    callback();
  }

  _final(callback) {
    this.push(null);
    callback();
  }

  _read() {
    // Data is pushed in _write
  }
}

/**
 * Streams a Mongoose cursor (or array) directly to an Express HTTP response
 * using Readable -> Transform -> Duplex -> Writable (res) pipeline with pipe().
 * Also supports optional archival write to uploads/exports when saveSnapshot=true.
 */
const streamCsvResponse = ({ res, filename, columns, sourceStream, saveSnapshot = false }) => {
  return new Promise((resolve, reject) => {
    const safeFile = path.basename(filename).replace(/[^a-zA-Z0-9._-]/g, '_');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${safeFile}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');

    const readable =
      typeof sourceStream.pipe === 'function'
        ? sourceStream
        : Readable.from(sourceStream, { objectMode: true });
    const csvTransform = new CsvTransformStream(columns);
    const byteCounter = new ByteCounterDuplex();

    let settled = false;
    const fail = (err) => {
      if (settled) return;
      settled = true;
      if (typeof readable.destroy === 'function') readable.destroy();
      csvTransform.destroy();
      byteCounter.destroy();
      reject(err);
    };

    readable.on('error', fail);
    csvTransform.on('error', fail);
    byteCounter.on('error', fail);
    res.on('error', fail);
    res.on('close', () => {
      if (!settled) {
        settled = true;
        resolve({ bytesWritten: byteCounter.totalBytes, aborted: !res.writableEnded });
      }
    });
    res.on('finish', () => {
      if (!settled) {
        settled = true;
        resolve({ bytesWritten: byteCounter.totalBytes, aborted: false });
      }
    });

    if (saveSnapshot) {
      const exportDir = path.join(UPLOADS_ROOT, 'exports');
      fs.mkdir(exportDir, { recursive: true }, (mkdirErr) => {
        if (mkdirErr) {
          return fail(mkdirErr);
        }
        const writableFile = fs.createWriteStream(path.join(exportDir, safeFile));
        writableFile.on('error', (wErr) => {
          console.warn('CSV snapshot write warning:', wErr.message);
        });
        byteCounter.pipe(writableFile);
      });
    }

    readable.pipe(csvTransform).pipe(byteCounter).pipe(res);
  });
};

module.exports = {
  escapeCsvCell,
  CsvTransformStream,
  ByteCounterDuplex,
  streamCsvResponse,
};
