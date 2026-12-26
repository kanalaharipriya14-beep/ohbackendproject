const cron = require('node-cron');
const ExternalSource = require('../models/ExternalSource');
const ImportLog = require('../models/ImportLog');
const Opportunity = require('../models/Opportunity');
const Category = require('../models/Category');
const User = require('../models/User');
const { normalizeUrl, stripHtml } = require('../utils/urlSecurity');

let isSyncRunning = false;
let scheduledTask = null;

const DEFAULT_SOURCES = [
  {
    key: 'remotive',
    name: 'Remotive',
    providerType: 'api',
    description: 'Official free public API for remote software, product, design, and engineering roles. Requires zero API key. Remotive requests attribution and link-back.',
    baseUrl: 'https://remotive.com/api/remote-jobs',
    docsUrl: 'https://remotive.com/api-documentation',
    isEnabled: true,
    requiresApiKey: false,
    envKeys: [],
    geographicCoverage: 'Global / Remote (includes India-eligible remote roles)',
    syncIntervalHours: 12,
    defaultCategorySlug: 'internships',
    searchKeyword: '',
    locationFilter: '',
    maxResultsPerSync: 15,
    attributionText: 'Source: Remotive (https://remotive.com). Always apply on the official link.',
    rateLimitNote: 'Remotive recommends polling no more than 4 times/day (default: every 12h).',
  },
  {
    key: 'arbeitnow',
    name: 'Arbeitnow',
    providerType: 'api',
    description: 'Free public JSON job board API aggregating ATS listings (Greenhouse, SmartRecruiters, Teamtailor, Recruitee). No API key required.',
    baseUrl: 'https://www.arbeitnow.com/api/job-board-api',
    docsUrl: 'https://www.arbeitnow.com/api/job-board-api',
    isEnabled: true,
    requiresApiKey: false,
    envKeys: [],
    geographicCoverage: 'Europe & Remote',
    syncIntervalHours: 12,
    defaultCategorySlug: 'internships',
    searchKeyword: 'intern',
    locationFilter: '',
    maxResultsPerSync: 15,
    attributionText: 'Source: Arbeitnow Job Board API (https://www.arbeitnow.com).',
    rateLimitNote: 'No auth required; keep polling respectful (default: every 12h).',
  },
  {
    key: 'adzuna_in',
    name: 'Adzuna India',
    providerType: 'api',
    description: 'Official Adzuna Jobs API for the India market (`in`). Requires free ADZUNA_APP_ID and ADZUNA_APP_KEY in backend/.env.',
    baseUrl: 'https://api.adzuna.com/v1/api/jobs/in/search/1',
    docsUrl: 'https://developer.adzuna.com/',
    isEnabled: false,
    requiresApiKey: true,
    envKeys: ['ADZUNA_APP_ID', 'ADZUNA_APP_KEY'],
    geographicCoverage: 'India',
    syncIntervalHours: 12,
    defaultCategorySlug: 'internships',
    searchKeyword: 'internship',
    locationFilter: 'India',
    maxResultsPerSync: 15,
    attributionText: 'Source: Adzuna India API (https://www.adzuna.in).',
    rateLimitNote: 'Requires free developer app_id & app_key from developer.adzuna.com.',
  },
];

const ensureDefaultSources = async () => {
  for (const src of DEFAULT_SOURCES) {
    await ExternalSource.updateOne({ key: src.key }, { $setOnInsert: src }, { upsert: true });
  }
};

const getSystemAdminId = async () => {
  const admin = await User.findOne({ role: 'admin' }).select('_id');
  return admin ? admin._id : null;
};

const resolveCategoryMap = async () => {
  const categories = await Category.find({});
  return Object.fromEntries(categories.map((c) => [c.slug, c._id]));
};

const guessCategoryId = (text, fallbackId, catMap) => {
  const lower = String(text || '').toLowerCase();
  if (lower.includes('hackathon')) return catMap['hackathons'] || fallbackId;
  if (lower.includes('scholarship') || lower.includes('fellowship')) return catMap['scholarships'] || fallbackId;
  if (lower.includes('workshop') || lower.includes('bootcamp')) return catMap['workshops'] || fallbackId;
  if (lower.includes('webinar') || lower.includes('seminar')) return catMap['seminars-and-webinars'] || fallbackId;
  if (lower.includes('competition') || lower.includes('challenge') || lower.includes('contest')) {
    return catMap['competitions'] || fallbackId;
  }
  if (lower.includes('startup') || lower.includes('founding')) return catMap['startup-opportunities'] || fallbackId;
  return catMap['internships'] || fallbackId;
};

const fetchWithTimeout = async (url, timeoutMs = 10000) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'OpportunityHub/1.0 (+authorized-api-sync)',
        Accept: 'application/json',
      },
    });
    if (!res.ok) {
      throw new Error(`Provider returned HTTP ${res.status}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
};

const fetchFromProvider = async (source) => {
  const limit = Math.min(Math.max(Number(source.maxResultsPerSync) || 15, 5), 50);

  if (source.key === 'remotive') {
    const params = new URLSearchParams({ limit: String(limit) });
    if (source.searchKeyword) params.set('search', source.searchKeyword);
    const data = await fetchWithTimeout(`${source.baseUrl}?${params.toString()}`);
    const jobs = Array.isArray(data?.jobs) ? data.jobs.slice(0, limit) : [];
    return jobs.map((job) => ({
      externalId: String(job.id || ''),
      title: String(job.title || '').trim(),
      organization: String(job.company_name || 'Unknown Organization').trim(),
      description: stripHtml(job.description, 6000) || 'Refer to the official listing for full details.',
      requiredSkills: Array.isArray(job.tags) ? job.tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 12) : [],
      location: String(job.candidate_required_location || 'Remote').trim(),
      mode: 'Remote',
      paymentType: 'Paid',
      stipend: String(job.salary || '').trim(),
      deadline: null, // Remotive does not publish an explicit application deadline
      sourceURL: String(job.url || '').trim(),
      externalApplyURL: String(job.url || '').trim(),
      sourceName: 'Remotive',
      sourceAttribution: 'Source: Remotive — Apply directly on the official Remotive listing.',
    }));
  }

  if (source.key === 'arbeitnow') {
    const data = await fetchWithTimeout(`${source.baseUrl}?page=1`);
    let jobs = Array.isArray(data?.data) ? data.data : [];
    if (source.searchKeyword) {
      const kw = source.searchKeyword.toLowerCase();
      const filtered = jobs.filter(
        (j) =>
          String(j.title || '').toLowerCase().includes(kw) ||
          String(j.description || '').toLowerCase().includes(kw) ||
          (Array.isArray(j.tags) && j.tags.some((t) => String(t).toLowerCase().includes(kw)))
      );
      if (filtered.length > 0) jobs = filtered;
    }
    return jobs.slice(0, limit).map((job) => ({
      externalId: String(job.slug || ''),
      title: String(job.title || '').trim(),
      organization: String(job.company_name || 'Unknown Organization').trim(),
      description: stripHtml(job.description, 6000) || 'Refer to the official listing for full details.',
      requiredSkills: Array.isArray(job.tags) ? job.tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 12) : [],
      location: String(job.location || (job.remote ? 'Remote' : 'Not specified')).trim(),
      mode: job.remote ? 'Remote' : 'Onsite',
      paymentType: 'Paid',
      stipend: '',
      deadline: null,
      sourceURL: String(job.url || '').trim(),
      externalApplyURL: String(job.url || '').trim(),
      sourceName: 'Arbeitnow',
      sourceAttribution: 'Source: Arbeitnow Job Board API — Apply directly on the official listing.',
    }));
  }

  if (source.key === 'adzuna_in') {
    const appId = process.env.ADZUNA_APP_ID;
    const appKey = process.env.ADZUNA_APP_KEY;
    if (!appId || !appKey) {
      throw new Error(
        'Adzuna India API credentials are not configured. Add ADZUNA_APP_ID and ADZUNA_APP_KEY to backend/.env (free at https://developer.adzuna.com/).'
      );
    }
    const params = new URLSearchParams({
      app_id: appId,
      app_key: appKey,
      results_per_page: String(limit),
      'content-type': 'application/json',
    });
    if (source.searchKeyword) params.set('what', source.searchKeyword);
    if (source.locationFilter) params.set('where', source.locationFilter);

    const data = await fetchWithTimeout(`${source.baseUrl}?${params.toString()}`);
    const results = Array.isArray(data?.results) ? data.results.slice(0, limit) : [];
    return results.map((job) => ({
      externalId: String(job.id || ''),
      title: String(job.title || '').trim(),
      organization: String(job.company?.display_name || 'Unknown Organization').trim(),
      description: stripHtml(job.description, 6000) || 'Refer to the official listing for full details.',
      requiredSkills: [],
      location: String(job.location?.display_name || 'India').trim(),
      mode: /remote/i.test(`${job.title} ${job.location?.display_name}`) ? 'Remote' : 'Onsite',
      paymentType: 'Paid',
      stipend:
        job.salary_min || job.salary_max
          ? `₹${Math.round(job.salary_min || job.salary_max).toLocaleString('en-IN')}`
          : '',
      deadline: null,
      sourceURL: String(job.redirect_url || '').trim(),
      externalApplyURL: String(job.redirect_url || '').trim(),
      sourceName: 'Adzuna India',
      sourceAttribution: 'Source: Adzuna India API — Apply directly on the official Adzuna link.',
    }));
  }

  throw new Error(`Unsupported external provider key: ${source.key}`);
};

/**
 * Checks whether an opportunity already exists using:
 * 1) sourceName + externalId
 * 2) normalizedSourceURL
 * 3) organization + title (case-insensitive)
 */
const findDuplicateOpportunity = async ({ sourceName, externalId, normalizedSourceURL, organization, title }) => {
  const orConditions = [];
  if (externalId && sourceName) {
    orConditions.push({ sourceName, externalId });
  }
  if (normalizedSourceURL) {
    orConditions.push({ normalizedSourceURL });
  }
  if (organization && title) {
    const safeOrg = String(organization).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const safeTitle = String(title).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    orConditions.push({
      organization: new RegExp(`^${safeOrg}$`, 'i'),
      title: new RegExp(`^${safeTitle}$`, 'i'),
    });
  }
  if (!orConditions.length) return null;
  return Opportunity.findOne({ $or: orConditions });
};

/**
 * Marks opportunities past their stated deadline as Closed (never deletes them).
 */
const sweepExpiredOpportunities = async () => {
  const now = new Date();
  const result = await Opportunity.updateMany(
    {
      deadline: { $ne: null, $lt: now },
      status: { $in: ['Published', 'Draft', 'Unpublished'] },
    },
    { $set: { status: 'Closed' } }
  );
  return result.modifiedCount || 0;
};

/**
 * Syncs a single ExternalSource cleanly, updating existing items, preventing duplicates,
 * and inserting new items strictly as `reviewStatus: 'Pending Review'`, `status: 'Draft'`.
 */
const syncSingleSource = async (source, triggeredBy = null) => {
  const startedAt = new Date();
  const log = await ImportLog.create({
    source: source._id,
    sourceName: source.name,
    importMethod: 'api_sync',
    triggeredBy,
    startedAt,
    status: 'success',
  });

  source.lastSyncStatus = 'running';
  source.lastError = '';
  await source.save();

  const stats = { fetched: 0, imported: 0, updated: 0, duplicates: 0, expired: 0 };

  try {
    const [adminId, catMap, items] = await Promise.all([
      getSystemAdminId(),
      resolveCategoryMap(),
      fetchFromProvider(source),
    ]);

    if (!adminId) {
      throw new Error('No admin account found in MongoDB. Run `npm run seed:admin` first.');
    }

    const fallbackCatId = catMap[source.defaultCategorySlug] || catMap['internships'] || Object.values(catMap)[0];
    stats.fetched = items.length;
    const now = new Date();

    for (const item of items) {
      if (!item.title || !item.externalApplyURL) continue;
      const normUrl = normalizeUrl(item.sourceURL || item.externalApplyURL);

      const existing = await findDuplicateOpportunity({
        sourceName: item.sourceName,
        externalId: item.externalId,
        normalizedSourceURL: normUrl,
        organization: item.organization,
        title: item.title,
      });

      if (existing) {
        if (existing.sourceType === 'external' && existing.externalId && existing.externalId === item.externalId) {
          existing.lastSyncedAt = now;
          if (item.stipend && !existing.stipend) existing.stipend = item.stipend;
          await existing.save();
          stats.updated += 1;
        } else {
          stats.duplicates += 1;
        }
        continue;
      }

      await Opportunity.create({
        title: item.title.slice(0, 200),
        description: item.description.slice(0, 8000),
        category: guessCategoryId(`${item.title} ${item.description}`, fallbackCatId, catMap),
        organization: item.organization.slice(0, 160),
        createdBy: adminId,
        requiredSkills: item.requiredSkills,
        eligibility: 'Refer to the official external listing for complete eligibility requirements.',
        location: item.location.slice(0, 160),
        mode: item.mode,
        paymentType: item.paymentType,
        stipend: item.stipend,
        deadline: item.deadline,
        status: 'Draft', // Never auto-publish external imports
        reviewStatus: 'Pending Review',
        sourceType: 'external',
        sourceName: item.sourceName,
        sourceURL: item.sourceURL,
        normalizedSourceURL: normUrl,
        externalId: item.externalId,
        externalApplyURL: item.externalApplyURL,
        sourceAttribution: item.sourceAttribution,
        importedAt: now,
        lastSyncedAt: now,
        importMethod: 'api_sync',
      });
      stats.imported += 1;
    }

    stats.expired = await sweepExpiredOpportunities();

    source.lastSyncedAt = now;
    source.lastSyncStatus = 'success';
    source.lastError = '';
    source.lastStats = stats;
    await source.save();

    log.finishedAt = new Date();
    log.status = 'success';
    log.totalRecords = stats.fetched;
    log.validRecords = stats.fetched;
    log.importedCount = stats.imported;
    log.updatedCount = stats.updated;
    log.duplicateCount = stats.duplicates;
    log.expiredCount = stats.expired;
    await log.save();

    return { source: source.name, status: 'success', stats, logId: log._id };
  } catch (err) {
    source.lastSyncStatus = 'failed';
    source.lastError = err.message;
    await source.save();

    log.finishedAt = new Date();
    log.status = 'failed';
    log.errorMessage = err.message;
    await log.save();

    return { source: source.name, status: 'failed', error: err.message, stats, logId: log._id };
  }
};

const syncAllEnabledSources = async (triggeredBy = null) => {
  if (isSyncRunning) {
    return { skipped: true, message: 'A synchronization job is already running. Please wait.' };
  }
  isSyncRunning = true;
  try {
    await ensureDefaultSources();
    const sources = await ExternalSource.find({ isEnabled: true });
    const results = [];
    for (const source of sources) {
      results.push(await syncSingleSource(source, triggeredBy));
    }
    return { skipped: false, results };
  } finally {
    isSyncRunning = false;
  }
};

const startSyncScheduler = () => {
  if (scheduledTask) scheduledTask.stop();
  const hours = Math.min(Math.max(Number(process.env.EXTERNAL_SYNC_INTERVAL_HOURS) || 12, 6), 24);
  const expr = `0 */${hours} * * *`;
  scheduledTask = cron.schedule(expr, () => {
    console.log(`[SYNC] Scheduled external opportunity sync started (every ${hours}h)...`);
    syncAllEnabledSources(null)
      .then((res) => console.log('[SYNC] Completed:', JSON.stringify(res)))
      .catch((err) => console.error('[SYNC] Error:', err.message));
  });
  console.log(`External sync scheduler active (${expr} — every ${hours} hours).`);
};

module.exports = {
  DEFAULT_SOURCES,
  ensureDefaultSources,
  findDuplicateOpportunity,
  sweepExpiredOpportunities,
  syncSingleSource,
  syncAllEnabledSources,
  startSyncScheduler,
  getSyncRunningState: () => isSyncRunning,
};
