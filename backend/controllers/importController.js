const path = require('path');
const ExcelJS = require('exceljs');
const { parse: parseCsv } = require('csv-parse/sync');
const Opportunity = require('../models/Opportunity');
const ExternalSource = require('../models/ExternalSource');
const ImportLog = require('../models/ImportLog');
const Category = require('../models/Category');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const {
  ensureDefaultSources,
  findDuplicateOpportunity,
  sweepExpiredOpportunities,
  syncSingleSource,
  syncAllEnabledSources,
  getSyncRunningState,
} = require('../services/externalSyncService');
const {
  assertSafePublicUrl,
  normalizeUrl,
  safeFetchHtml,
  extractMetadataFromHtml,
} = require('../utils/urlSecurity');
const { streamCsvResponse } = require('../utils/csvExporter');

const parseSkills = (raw) => {
  if (Array.isArray(raw)) return [...new Set(raw.map((s) => String(s).trim()).filter(Boolean))];
  if (typeof raw === 'string') return [...new Set(raw.split(/[,;]/).map((s) => s.trim()).filter(Boolean))];
  return [];
};

const resolveCategoryByInput = async (val, catDocs) => {
  if (!val) return null;
  const s = String(val).trim().toLowerCase();
  const found = catDocs.find(
    (c) => String(c._id) === String(val) || c.name.toLowerCase() === s || c.slug.toLowerCase() === s
  );
  return found || null;
};

/**
 * GET /api/import/stats
 * Real MongoDB statistics for the Admin Opportunity Import Centre.
 */
const getImportStats = asyncHandler(async (_req, res) => {
  await ensureDefaultSources();

  const [
    totalImported,
    publishedExternal,
    pendingReview,
    rejectedExternal,
    expiredExternal,
    logsAgg,
    lastSyncLog,
    failedImports,
    sourcesCount,
  ] = await Promise.all([
    Opportunity.countDocuments({ sourceType: 'external' }),
    Opportunity.countDocuments({ sourceType: 'external', reviewStatus: 'Approved', status: 'Published', isArchived: { $ne: true } }),
    Opportunity.countDocuments({ sourceType: 'external', reviewStatus: 'Pending Review', isArchived: { $ne: true } }),
    Opportunity.countDocuments({ sourceType: 'external', reviewStatus: 'Rejected' }),
    Opportunity.countDocuments({
      sourceType: 'external',
      $or: [{ status: 'Closed' }, { deadline: { $ne: null, $lt: new Date() } }],
    }),
    ImportLog.aggregate([
      {
        $group: {
          _id: null,
          duplicatesPrevented: { $sum: '$duplicateCount' },
        },
      },
    ]),
    ImportLog.findOne({ importMethod: 'api_sync' }).sort({ createdAt: -1 }),
    ImportLog.countDocuments({ status: 'failed' }),
    ExternalSource.countDocuments({}),
  ]);

  res.status(200).json({
    success: true,
    message: 'Import centre statistics retrieved successfully.',
    data: {
      stats: {
        totalImported,
        publishedOpportunities: publishedExternal,
        pendingReview,
        rejectedOpportunities: rejectedExternal,
        expiredOpportunities: expiredExternal,
        duplicatesPrevented: logsAgg[0]?.duplicatesPrevented || 0,
        lastSyncTime: lastSyncLog?.finishedAt || lastSyncLog?.createdAt || null,
        failedImports,
        configuredSources: sourcesCount,
        isSyncRunning: getSyncRunningState(),
      },
    },
  });
});

/**
 * GET /api/import/sources
 */
const getSources = asyncHandler(async (_req, res) => {
  await ensureDefaultSources();
  const sources = await ExternalSource.find({}).sort({ name: 1 });
  const enriched = sources.map((src) => ({
    ...src.toObject(),
    credentialsConfigured: !src.requiresApiKey || src.envKeys.every((k) => Boolean(process.env[k])),
  }));
  res.status(200).json({
    success: true,
    message: 'External sources retrieved successfully.',
    data: { sources: enriched },
  });
});

/**
 * PATCH /api/import/sources/:id
 */
const updateSource = asyncHandler(async (req, res) => {
  const source = await ExternalSource.findById(req.params.id);
  if (!source) throw new ApiError(404, 'External source not found.');

  if (req.body.isEnabled !== undefined) source.isEnabled = Boolean(req.body.isEnabled);
  if (req.body.syncIntervalHours !== undefined) {
    source.syncIntervalHours = Math.min(Math.max(Number(req.body.syncIntervalHours) || 12, 6), 168);
  }
  if (req.body.searchKeyword !== undefined) source.searchKeyword = String(req.body.searchKeyword).trim();
  if (req.body.locationFilter !== undefined) source.locationFilter = String(req.body.locationFilter).trim();
  if (req.body.maxResultsPerSync !== undefined) {
    source.maxResultsPerSync = Math.min(Math.max(Number(req.body.maxResultsPerSync) || 15, 5), 50);
  }
  if (req.body.defaultCategorySlug !== undefined) {
    source.defaultCategorySlug = String(req.body.defaultCategorySlug).trim();
  }

  await source.save();

  res.status(200).json({
    success: true,
    message: `Source "${source.name}" updated successfully.`,
    data: { source },
  });
});

/**
 * POST /api/import/cron-sync (Authenticated by SYNC_CRON_SECRET — for external schedulers)
 */
const cronSyncAllSources = asyncHandler(async (_req, res) => {
  const outcome = await syncAllEnabledSources(null);
  if (outcome.skipped) {
    throw new ApiError(409, outcome.message);
  }
  res.status(200).json({
    success: true,
    message: 'Scheduled synchronization completed.',
    data: outcome,
  });
});

/**
 * POST /api/import/sync (sync all enabled sources)
 */
const syncAllSources = asyncHandler(async (req, res) => {
  const outcome = await syncAllEnabledSources(req.user._id);
  if (outcome.skipped) {
    throw new ApiError(409, outcome.message);
  }
  res.status(200).json({
    success: true,
    message: 'Synchronization completed.',
    data: outcome,
  });
});

/**
 * POST /api/import/sources/:id/sync (sync single source)
 */
const syncOneSource = asyncHandler(async (req, res) => {
  const source = await ExternalSource.findById(req.params.id);
  if (!source) throw new ApiError(404, 'External source not found.');

  const result = await syncSingleSource(source, req.user._id);
  const expired = await sweepExpiredOpportunities();

  res.status(result.status === 'failed' ? 502 : 200).json({
    success: result.status !== 'failed',
    message:
      result.status === 'failed'
        ? `Sync failed for ${source.name}: ${result.error}`
        : `Synced ${source.name}: ${result.stats.imported} new pending review, ${result.stats.updated} updated, ${result.stats.duplicates} duplicates skipped.`,
    data: { result, expiredSwept: expired },
  });
});

/**
 * GET /api/import/logs
 */
const getImportLogs = asyncHandler(async (req, res) => {
  const limit = Math.min(Math.max(Number(req.query.limit) || 30, 5), 100);
  const logs = await ImportLog.find({})
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate('triggeredBy', 'name email');

  res.status(200).json({
    success: true,
    message: 'Import history retrieved successfully.',
    data: { logs },
  });
});

/**
 * POST /api/import/url-preview
 * SSRF-protected Smart URL metadata extractor returning editable preview without inventing missing fields.
 */
const previewUrlImport = asyncHandler(async (req, res) => {
  const { url } = req.body;
  await assertSafePublicUrl(url);

  let preview;
  let extractionNote = 'Metadata extracted from the official webpage. Review and complete any missing fields before saving.';
  let autoExtracted = true;

  try {
    const fetched = await safeFetchHtml(url);
    preview = extractMetadataFromHtml(fetched.body, fetched.url);
    if (!preview.title && !preview.description) {
      autoExtracted = false;
      extractionNote =
        'The website responded but did not expose structured opportunity metadata. Please complete the fields manually below.';
    }
  } catch (err) {
    autoExtracted = false;
    extractionNote = `Automatic extraction unavailable (${err.message}). Your URL is preserved — please enter the details manually.`;
    preview = {
      title: '',
      organization: '',
      description: '',
      location: '',
      mode: 'Remote',
      deadline: '',
      requiredSkills: [],
      officialApplyURL: String(url).trim(),
      sourceURL: String(url).trim(),
      extractedFields: { hasTitle: false, hasDescription: false, hasDeadline: false, hasStructuredData: false },
    };
  }

  const normalized = normalizeUrl(preview.sourceURL || url);
  const duplicate = await findDuplicateOpportunity({
    normalizedSourceURL: normalized,
    organization: preview.organization,
    title: preview.title,
  });

  res.status(200).json({
    success: true,
    message: extractionNote,
    data: {
      autoExtracted,
      preview,
      isDuplicate: Boolean(duplicate),
      duplicateId: duplicate ? duplicate._id : null,
    },
  });
});

/**
 * POST /api/import/manual
 * Creates a Manual or Smart URL-imported external listing in Pending Review state.
 */
const createManualExternalListing = asyncHandler(async (req, res) => {
  const {
    title,
    organization,
    category,
    description,
    eligibility = 'Refer to the official application website for full eligibility criteria.',
    requiredSkills,
    location = 'Online / Not specified',
    mode = 'Remote',
    paymentType = 'Paid',
    stipend = '',
    prize = '',
    duration = '',
    deadline,
    instructions = '',
    sourceName = 'Official Career Portal',
    sourceURL,
    externalApplyURL,
    importMethod = 'manual',
    publishImmediately = false,
  } = req.body;

  const applyUrl = String(externalApplyURL || sourceURL || '').trim();
  await assertSafePublicUrl(applyUrl);

  const catDoc = await Category.findById(category);
  if (!catDoc) throw new ApiError(400, 'Selected category does not exist.');

  const normUrl = normalizeUrl(sourceURL || applyUrl);
  const dup = await findDuplicateOpportunity({
    normalizedSourceURL: normUrl,
    organization,
    title,
  });
  if (dup) {
    throw new ApiError(409, `Duplicate opportunity detected: "${dup.title}" already exists.`);
  }

  let deadlineDate = null;
  if (deadline) {
    const dt = new Date(deadline);
    if (Number.isNaN(dt.getTime())) throw new ApiError(422, 'Deadline must be a valid date.');
    deadlineDate = dt;
  }

  const now = new Date();
  const approvedNow = Boolean(publishImmediately) && req.user.role === 'admin';
  const opp = await Opportunity.create({
    title: title.trim(),
    organization: organization.trim(),
    category: catDoc._id,
    description: description.trim(),
    eligibility: String(eligibility || '').trim(),
    requiredSkills: parseSkills(requiredSkills),
    location: String(location || '').trim(),
    mode,
    paymentType,
    stipend: String(stipend || '').trim(),
    prize: String(prize || '').trim(),
    duration: String(duration || '').trim(),
    deadline: deadlineDate,
    instructions: String(instructions || '').trim(),
    createdBy: req.user._id,
    sourceType: 'external',
    sourceName: String(sourceName || 'Official Career Portal').trim(),
    sourceURL: String(sourceURL || applyUrl).trim(),
    normalizedSourceURL: normUrl,
    externalApplyURL: applyUrl,
    sourceAttribution: `Source: ${String(sourceName || 'Official Career Portal').trim()}`,
    importedAt: now,
    lastVerifiedAt: approvedNow ? now : null,
    importMethod: ['url_import', 'manual', 'csv_import'].includes(importMethod) ? importMethod : 'manual',
    reviewStatus: approvedNow ? 'Approved' : 'Pending Review',
    status: approvedNow ? 'Published' : 'Draft',
    reviewedBy: approvedNow ? req.user._id : null,
    reviewedAt: approvedNow ? now : null,
  });

  await ImportLog.create({
    sourceName: opp.sourceName,
    importMethod: opp.importMethod,
    triggeredBy: req.user._id,
    startedAt: now,
    finishedAt: new Date(),
    status: 'success',
    totalRecords: 1,
    validRecords: 1,
    importedCount: 1,
  });

  res.status(201).json({
    success: true,
    message: approvedNow
      ? 'External opportunity created and published.'
      : 'External opportunity saved and queued for admin review.',
    data: { opportunity: opp },
  });
});

/**
 * GET /api/import/template
 * Streams a downloadable CSV template using Node.js streams.
 */
const downloadCsvTemplate = asyncHandler(async (_req, res) => {
  const sampleRows = [
    {
      Title: 'Example Software Engineering Intern',
      Organization: 'Example Tech Corp',
      Category: 'Internships',
      Description: 'Replace this sample row with real opportunity details from an official source.',
      'Official Application URL': 'https://careers.example.com/jobs/intern',
      Location: 'Bengaluru / Remote',
      Mode: 'Hybrid',
      Skills: 'JavaScript, React, Node.js',
      Stipend: '₹25,000 / month',
      Duration: '3 Months',
      Deadline: '2027-06-30',
      'Payment Type': 'Paid',
      'Source Name': 'Official Career Portal',
    },
  ];
  const columns = Object.keys(sampleRows[0]).map((header) => ({ header, accessor: header }));
  await streamCsvResponse({
    res,
    filename: 'opportunityhub-import-template.csv',
    columns,
    sourceStream: sampleRows,
  });
});

/**
 * Safely extracts primitive text/date values from an ExcelJS cell without evaluating formulas.
 */
const unwrapExcelCellValue = (val) => {
  if (val === null || val === undefined) return '';
  if (val instanceof Date) return val;
  if (typeof val === 'object') {
    if (Array.isArray(val.richText)) return val.richText.map((r) => r.text || '').join('');
    if (val.text !== undefined) return String(val.text);
    if (val.result !== undefined && typeof val.result !== 'object') return val.result;
    return '';
  }
  return val;
};

/**
 * Strips dangerous spreadsheet formula prefixes on imported text values.
 */
const safeCellText = (val) => {
  const str = String(val ?? '').trim();
  return /^[=+\-@\t\r]/.test(str) ? str.replace(/^[=+\-@\t\r]+/, '').trim() : str;
};

/**
 * Parses uploaded CSV or XLSX buffer securely into normalized row objects (max 200 rows).
 * Uses `csv-parse` for CSV and `exceljs` in-memory parsing for XLSX (no legacy SheetJS/BIFF `.xls`).
 */
const parseSpreadsheetBuffer = async (buffer, originalName = '') => {
  const ext = path.extname(String(originalName)).toLowerCase();

  if (ext === '.csv') {
    const csvText = buffer.toString('utf8').replace(/^\uFEFF/, '');
    const records = parseCsv(csvText, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
      relax_column_count: true,
      to: 200,
    });
    return records.map((row) => {
      const clean = {};
      for (const [k, v] of Object.entries(row)) {
        const key = String(k || '').trim();
        if (!key || key === '__proto__' || key === 'constructor' || key === 'prototype') continue;
        clean[key] = safeCellText(v);
      }
      return clean;
    });
  }

  if (ext === '.xlsx') {
    // Verify ZIP magic bytes (PK\x03\x04) before passing to ExcelJS
    if (buffer.length < 4 || !buffer.slice(0, 4).equals(Buffer.from([0x50, 0x4b, 0x03, 0x04]))) {
      throw new ApiError(400, 'Invalid .xlsx file content (expected valid OpenXML archive).');
    }

    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer);
    const worksheet = workbook.worksheets[0];
    if (!worksheet) {
      throw new ApiError(400, 'Uploaded Excel workbook contains no sheets.');
    }

    const headerMap = [];
    const headerRow = worksheet.getRow(1);
    headerRow.eachCell({ includeEmpty: false }, (cell, colNumber) => {
      const h = safeCellText(unwrapExcelCellValue(cell.value));
      if (h && h !== '__proto__' && h !== 'constructor' && h !== 'prototype') {
        headerMap[colNumber] = h;
      }
    });

    if (headerMap.filter(Boolean).length === 0) {
      throw new ApiError(400, 'Uploaded Excel sheet is missing a header row.');
    }

    const rows = [];
    const maxRow = Math.min(worksheet.rowCount, 201); // 1 header + max 200 data rows
    for (let r = 2; r <= maxRow; r += 1) {
      const row = worksheet.getRow(r);
      const obj = {};
      let hasData = false;
      headerMap.forEach((header, colNumber) => {
        if (!header) return;
        const rawVal = unwrapExcelCellValue(row.getCell(colNumber).value);
        const val = rawVal instanceof Date ? rawVal.toISOString().slice(0, 10) : safeCellText(rawVal);
        obj[header] = val;
        if (val) hasData = true;
      });
      if (hasData) rows.push(obj);
    }
    return rows;
  }

  throw new ApiError(400, 'Unsupported file type. Please upload a .csv or .xlsx file.');
};

const pickCol = (row, keys) => {
  const map = {};
  for (const [k, v] of Object.entries(row)) {
    map[k.trim().toLowerCase()] = v;
  }
  for (const k of keys) {
    const val = map[k.toLowerCase()];
    if (val !== undefined && val !== null && String(val).trim() !== '') return val;
  }
  return '';
};

/**
 * POST /api/import/bulk-preview
 */
const previewBulkImport = asyncHandler(async (req, res) => {
  if (!req.file || !req.file.buffer) {
    throw new ApiError(400, 'Please upload a CSV or Excel (.xlsx/.xls) file under field name "file".');
  }

  const rawRows = await parseSpreadsheetBuffer(req.file.buffer, req.file.originalname);
  const categories = await Category.find({});

  const previewRows = [];
  let validCount = 0;
  let invalidCount = 0;
  let duplicateCount = 0;

  for (let i = 0; i < rawRows.length; i += 1) {
    const r = rawRows[i];
    const title = String(pickCol(r, ['title', 'opportunity title'])).trim();
    const organization = String(pickCol(r, ['organization', 'company', 'org'])).trim();
    const catRaw = String(pickCol(r, ['category'])).trim();
    const description = String(pickCol(r, ['description'])).trim();
    const officialApplyURL = String(
      pickCol(r, ['official application url', 'apply url', 'url', 'source url', 'official url'])
    ).trim();
    const location = String(pickCol(r, ['location'])).trim() || 'Online / Not specified';
    const rawMode = String(pickCol(r, ['mode', 'work mode'])).trim();
    const mode = ['Remote', 'Hybrid', 'Onsite'].find((m) => m.toLowerCase() === rawMode.toLowerCase()) || 'Remote';
    const skills = parseSkills(pickCol(r, ['skills', 'required skills']));
    const stipend = String(pickCol(r, ['stipend', 'prize', 'reward'])).trim();
    const duration = String(pickCol(r, ['duration'])).trim();
    const rawDeadline = pickCol(r, ['deadline', 'application deadline']);
    const paymentType = String(pickCol(r, ['payment type'])).toLowerCase() === 'unpaid' ? 'Unpaid' : 'Paid';
    const sourceName = String(pickCol(r, ['source name', 'source'])).trim() || 'CSV/Excel Import';

    const errors = [];
    if (!title) errors.push('Missing Title');
    if (!organization) errors.push('Missing Organization');
    const matchedCat = await resolveCategoryByInput(catRaw, categories);
    if (!matchedCat) errors.push(`Invalid Category (${catRaw || 'empty'})`);
    if (!description) errors.push('Missing Description');
    if (!officialApplyURL || !/^https?:\/\//i.test(officialApplyURL)) {
      errors.push('Invalid/Missing Official URL');
    }

    let deadline = '';
    if (rawDeadline) {
      const dt = new Date(rawDeadline);
      if (Number.isNaN(dt.getTime())) errors.push('Invalid Deadline Date');
      else deadline = dt.toISOString().slice(0, 10);
    }

    let isDuplicate = false;
    if (errors.length === 0) {
      const dup = await findDuplicateOpportunity({
        normalizedSourceURL: normalizeUrl(officialApplyURL),
        organization,
        title,
      });
      if (dup) isDuplicate = true;
    }

    const rowState = errors.length > 0 ? 'invalid' : isDuplicate ? 'duplicate' : 'valid';
    if (rowState === 'valid') validCount += 1;
    else if (rowState === 'duplicate') duplicateCount += 1;
    else invalidCount += 1;

    previewRows.push({
      rowNumber: i + 2,
      state: rowState,
      errors,
      title,
      organization,
      category: matchedCat ? matchedCat._id : '',
      categoryName: matchedCat ? matchedCat.name : catRaw,
      description,
      externalApplyURL: officialApplyURL,
      sourceURL: officialApplyURL,
      sourceName,
      location,
      mode,
      requiredSkills: skills,
      stipend,
      duration,
      deadline,
      paymentType,
    });
  }

  res.status(200).json({
    success: true,
    message: 'Spreadsheet parsed and validated successfully.',
    data: {
      summary: {
        totalRecords: previewRows.length,
        validRecords: validCount,
        invalidRecords: invalidCount,
        duplicateRecords: duplicateCount,
      },
      rows: previewRows,
    },
  });
});

/**
 * POST /api/import/bulk-commit
 * Saves validated rows from bulk preview into MongoDB as Pending Review.
 */
const commitBulkImport = asyncHandler(async (req, res) => {
  const { rows = [] } = req.body;
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new ApiError(400, 'No rows provided for import.');
  }

  const now = new Date();
  let importedCount = 0;
  let duplicateCount = 0;
  let rejectedCount = 0;
  const details = [];

  for (const r of rows.slice(0, 200)) {
    if (!r.title || !r.organization || !r.category || !r.description || !r.externalApplyURL) {
      rejectedCount += 1;
      details.push(`Skipped invalid row: ${r.title || 'Untitled'}`);
      continue;
    }

    try {
      await assertSafePublicUrl(r.externalApplyURL);
    } catch (err) {
      rejectedCount += 1;
      details.push(`Blocked unsafe URL for "${r.title}": ${err.message}`);
      continue;
    }

    const normUrl = normalizeUrl(r.sourceURL || r.externalApplyURL);
    const dup = await findDuplicateOpportunity({
      normalizedSourceURL: normUrl,
      organization: r.organization,
      title: r.title,
    });
    if (dup) {
      duplicateCount += 1;
      continue;
    }

    const dt = r.deadline ? new Date(r.deadline) : null;
    await Opportunity.create({
      title: String(r.title).trim().slice(0, 200),
      organization: String(r.organization).trim().slice(0, 160),
      category: r.category,
      description: String(r.description).trim().slice(0, 8000),
      eligibility: 'Refer to the official external listing for full eligibility details.',
      requiredSkills: parseSkills(r.requiredSkills),
      location: String(r.location || 'Online / Not specified').trim(),
      mode: ['Remote', 'Hybrid', 'Onsite'].includes(r.mode) ? r.mode : 'Remote',
      paymentType: r.paymentType === 'Unpaid' ? 'Unpaid' : 'Paid',
      stipend: String(r.stipend || '').trim(),
      duration: String(r.duration || '').trim(),
      deadline: dt && !Number.isNaN(dt.getTime()) ? dt : null,
      createdBy: req.user._id,
      sourceType: 'external',
      sourceName: String(r.sourceName || 'CSV/Excel Import').trim(),
      sourceURL: String(r.sourceURL || r.externalApplyURL).trim(),
      normalizedSourceURL: normUrl,
      externalApplyURL: String(r.externalApplyURL).trim(),
      sourceAttribution: `Source: ${String(r.sourceName || 'CSV/Excel Import').trim()}`,
      importedAt: now,
      importMethod: 'csv_import',
      reviewStatus: 'Pending Review',
      status: 'Draft',
    });
    importedCount += 1;
  }

  await ImportLog.create({
    sourceName: 'CSV/Excel Bulk Import',
    importMethod: 'csv_import',
    triggeredBy: req.user._id,
    startedAt: now,
    finishedAt: new Date(),
    status: rejectedCount > 0 && importedCount > 0 ? 'partial' : importedCount > 0 ? 'success' : 'failed',
    totalRecords: rows.length,
    validRecords: importedCount + duplicateCount,
    invalidRecords: rejectedCount,
    importedCount,
    duplicateCount,
    rejectedCount,
    details: details.slice(0, 20),
  });

  res.status(201).json({
    success: true,
    message: `Bulk import finished: ${importedCount} imported for review, ${duplicateCount} duplicates skipped, ${rejectedCount} rejected.`,
    data: { importedCount, duplicateCount, rejectedCount, details },
  });
});

/**
 * GET /api/import/review
 * Admin review queue for external opportunities.
 */
const getExternalReviewQueue = asyncHandler(async (req, res) => {
  const filter = { sourceType: 'external' };
  if (req.query.reviewStatus && req.query.reviewStatus !== 'All') {
    filter.reviewStatus = req.query.reviewStatus;
  }
  if (req.query.sourceName && req.query.sourceName !== 'All') {
    filter.sourceName = req.query.sourceName;
  }
  if (req.query.archived !== 'true') {
    filter.isArchived = { $ne: true };
  }
  if (req.query.search && req.query.search.trim()) {
    const safe = req.query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const r = new RegExp(safe, 'i');
    filter.$or = [{ title: r }, { organization: r }, { sourceName: r }];
  }

  const opportunities = await Opportunity.find(filter)
    .sort({ createdAt: -1 })
    .limit(100)
    .populate('category', 'name slug color')
    .populate('reviewedBy', 'name email');

  res.status(200).json({
    success: true,
    message: 'External opportunity review queue retrieved.',
    data: { opportunities },
  });
});

/**
 * PATCH /api/import/review/:id
 * Actions: approve | reject | unpublish | archive | edit
 */
const reviewExternalOpportunity = asyncHandler(async (req, res) => {
  const opp = await Opportunity.findOne({ _id: req.params.id, sourceType: 'external' });
  if (!opp) throw new ApiError(404, 'External opportunity not found.');

  const { action, rejectionReason = '', title, organization, description, location, mode, stipend, deadline, category } = req.body;
  const now = new Date();

  if (title !== undefined) opp.title = String(title).trim();
  if (organization !== undefined) opp.organization = String(organization).trim();
  if (description !== undefined) opp.description = String(description).trim();
  if (location !== undefined) opp.location = String(location).trim();
  if (mode !== undefined && ['Remote', 'Hybrid', 'Onsite'].includes(mode)) opp.mode = mode;
  if (stipend !== undefined) opp.stipend = String(stipend).trim();
  if (category !== undefined) opp.category = category;
  if (deadline !== undefined) {
    opp.deadline = deadline ? new Date(deadline) : null;
  }

  if (action === 'approve') {
    opp.reviewStatus = 'Approved';
    opp.status = opp.deadline && opp.deadline < now ? 'Closed' : 'Published';
    opp.reviewedBy = req.user._id;
    opp.reviewedAt = now;
    opp.lastVerifiedAt = now;
    opp.rejectionReason = '';
    opp.isArchived = false;
  } else if (action === 'reject') {
    opp.reviewStatus = 'Rejected';
    opp.status = 'Rejected';
    opp.reviewedBy = req.user._id;
    opp.reviewedAt = now;
    opp.rejectionReason = String(rejectionReason || 'Did not meet verification criteria.').trim();
  } else if (action === 'unpublish') {
    opp.status = 'Unpublished';
  } else if (action === 'archive') {
    opp.status = 'Archived';
    opp.isArchived = true;
  }

  await opp.save();

  res.status(200).json({
    success: true,
    message: `External opportunity updated (${action || 'edited'}).`,
    data: { opportunity: opp },
  });
});

module.exports = {
  getImportStats,
  getSources,
  updateSource,
  syncAllSources,
  cronSyncAllSources,
  syncOneSource,
  getImportLogs,
  previewUrlImport,
  createManualExternalListing,
  downloadCsvTemplate,
  previewBulkImport,
  commitBulkImport,
  getExternalReviewQueue,
  reviewExternalOpportunity,
};
