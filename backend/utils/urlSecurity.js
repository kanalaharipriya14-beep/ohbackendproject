const dns = require('dns').promises;
const net = require('net');
const ApiError = require('./ApiError');

const TRACKING_PARAMS = new Set([
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'fbclid',
  'gclid',
  'mc_cid',
  'mc_eid',
  'ref',
  'source',
]);

/**
 * Checks whether an IPv4 or IPv6 address belongs to a private, loopback,
 * link-local, multicast, or cloud-metadata network range.
 */
const isPrivateIp = (ip) => {
  if (!ip) return true;
  if (ip === '::1' || ip === '::' || ip.startsWith('fc') || ip.startsWith('fd') || ip.startsWith('fe80')) {
    return true;
  }
  const normalized = ip.startsWith('::ffff:') ? ip.slice(7) : ip;
  if (net.isIPv4(normalized)) {
    const parts = normalized.split('.').map(Number);
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true; // Link-local / cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
    if (a >= 224) return true; // Multicast / reserved
  }
  return false;
};

/**
 * Validates that a URL is strictly http/https and does not target
 * internal/private hosts (SSRF guard).
 */
const assertSafePublicUrl = async (rawUrl) => {
  let parsed;
  try {
    parsed = new URL(String(rawUrl || '').trim());
  } catch {
    throw new ApiError(422, 'Please provide a valid URL starting with http:// or https://.');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new ApiError(422, 'Only http:// and https:// URLs are permitted.');
  }

  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.localhost')
  ) {
    throw new ApiError(403, 'URLs pointing to local or private networks are not allowed.');
  }

  if (net.isIP(host) && isPrivateIp(host)) {
    throw new ApiError(403, 'URLs pointing to private IP addresses are not allowed.');
  }

  try {
    const records = await dns.lookup(host, { all: true });
    for (const rec of records) {
      if (isPrivateIp(rec.address)) {
        throw new ApiError(403, 'Target host resolves to a private/internal IP address.');
      }
    }
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(422, `Could not resolve hostname "${host}". Check the URL and try again.`);
  }

  return parsed;
};

/**
 * Normalizes a URL for duplicate detection (strips tracking query params, hash, trailing slash).
 */
const normalizeUrl = (rawUrl) => {
  if (!rawUrl) return '';
  try {
    const parsed = new URL(String(rawUrl).trim());
    parsed.hash = '';
    parsed.hostname = parsed.hostname.toLowerCase().replace(/^www\./, '');
    for (const key of [...parsed.searchParams.keys()]) {
      if (TRACKING_PARAMS.has(key.toLowerCase())) {
        parsed.searchParams.delete(key);
      }
    }
    parsed.searchParams.sort();
    let result = parsed.toString();
    if (result.endsWith('/') && parsed.pathname !== '/') {
      result = result.slice(0, -1);
    }
    return result.toLowerCase();
  } catch {
    return String(rawUrl).trim().toLowerCase();
  }
};

/**
 * Fetches a public web page safely:
 * - SSRF DNS validation on initial URL AND every redirect hop
 * - Max 3 redirects
 * - 8s timeout
 * - 2 MB response byte limit
 */
const safeFetchHtml = async (rawUrl, { maxBytes = 2 * 1024 * 1024, timeoutMs = 8000, maxRedirects = 3 } = {}) => {
  let currentUrl = String(rawUrl || '').trim();

  for (let hop = 0; hop <= maxRedirects; hop += 1) {
    const parsed = await assertSafePublicUrl(currentUrl);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    let res;
    try {
      res = await fetch(parsed.toString(), {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent': 'OpportunityHub-Bot/1.0 (+public-url-metadata-preview)',
          Accept: 'text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.5',
        },
      });
    } catch (err) {
      clearTimeout(timer);
      if (err.name === 'AbortError') {
        throw new ApiError(504, 'The external website timed out while fetching metadata.');
      }
      throw new ApiError(502, `Could not fetch URL: ${err.message}`);
    }

    clearTimeout(timer);

    if (res.status >= 300 && res.status < 400 && res.headers.get('location')) {
      if (hop === maxRedirects) {
        throw new ApiError(400, 'Too many redirects while fetching the URL.');
      }
      currentUrl = new URL(res.headers.get('location'), parsed).toString();
      continue;
    }

    if (!res.ok) {
      throw new ApiError(502, `External website responded with HTTP ${res.status}.`);
    }

    const contentLength = Number(res.headers.get('content-length') || 0);
    if (contentLength > maxBytes) {
      throw new ApiError(413, 'Response exceeds maximum allowed preview size (2 MB).');
    }

    const reader = res.body?.getReader?.();
    if (!reader) {
      const text = await res.text();
      return { url: currentUrl, body: text.slice(0, maxBytes), contentType: res.headers.get('content-type') || '' };
    }

    const chunks = [];
    let total = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        throw new ApiError(413, 'Response exceeded maximum allowed size (2 MB).');
      }
      chunks.push(Buffer.from(value));
    }

    return {
      url: currentUrl,
      body: Buffer.concat(chunks).toString('utf8'),
      contentType: res.headers.get('content-type') || '',
    };
  }

  throw new ApiError(400, 'Failed to fetch URL safely.');
};

/**
 * Strips HTML tags and decodes common entities into clean plain text.
 */
const stripHtml = (input, maxLen = 5000) => {
  if (!input) return '';
  const text = String(input)
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<\/(p|div|li|h[1-6]|br)>/gi, '\n')
    .replace(/<li[^>]*>/gi, '• ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&apos;/gi, "'")
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return text.slice(0, maxLen);
};

/**
 * Extracts only verifiable OpenGraph, meta, title, and JSON-LD fields from HTML.
 * Never fabricates missing information.
 */
const extractMetadataFromHtml = (html, finalUrl) => {
  const getMeta = (attrName, attrVal) => {
    const regex = new RegExp(
      `<meta[^>]*${attrName}\\s*=\\s*["']${attrVal}["'][^>]*content\\s*=\\s*["']([^"']+)["'][^>]*>`,
      'i'
    );
    const rev = new RegExp(
      `<meta[^>]*content\\s*=\\s*["']([^"']+)["'][^>]*${attrName}\\s*=\\s*["']${attrVal}["'][^>]*>`,
      'i'
    );
    const m = html.match(regex) || html.match(rev);
    return m ? stripHtml(m[1], 1000) : '';
  };

  const titleTagMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const ogTitle = getMeta('property', 'og:title') || getMeta('name', 'twitter:title');
  const ogDesc = getMeta('property', 'og:description') || getMeta('name', 'description');
  const ogSite = getMeta('property', 'og:site_name');

  let jsonLd = null;
  const ldRegex = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let ldMatch;
  while ((ldMatch = ldRegex.exec(html)) !== null) {
    try {
      const parsed = JSON.parse(ldMatch[1].trim());
      const items = Array.isArray(parsed) ? parsed : [parsed];
      const found = items.find((i) =>
        ['JobPosting', 'Event', 'EducationalOccupationalProgram'].includes(i?.['@type'])
      );
      if (found) {
        jsonLd = found;
        break;
      }
    } catch {
      // Ignore malformed JSON-LD blocks
    }
  }

  let hostname = '';
  try {
    hostname = new URL(finalUrl).hostname.replace(/^www\./, '');
  } catch {
    hostname = '';
  }

  const title = stripHtml(jsonLd?.title || jsonLd?.name || ogTitle || (titleTagMatch ? titleTagMatch[1] : ''), 180);
  const organization = stripHtml(
    jsonLd?.hiringOrganization?.name || jsonLd?.organizer?.name || ogSite || hostname,
    140
  );
  const description = stripHtml(jsonLd?.description || ogDesc || '', 4500);
  const rawLocation =
    jsonLd?.jobLocation?.address?.addressLocality ||
    jsonLd?.jobLocation?.address?.addressCountry ||
    jsonLd?.location?.name ||
    '';
  const location = stripHtml(rawLocation, 120);
  const rawDeadline = jsonLd?.validThrough || jsonLd?.endDate || '';
  const deadline = rawDeadline && !Number.isNaN(new Date(rawDeadline).getTime())
    ? new Date(rawDeadline).toISOString().slice(0, 10)
    : '';
  const skillsRaw = jsonLd?.skills || '';
  const requiredSkills = Array.isArray(skillsRaw)
    ? skillsRaw.map((s) => stripHtml(s, 40)).filter(Boolean)
    : typeof skillsRaw === 'string'
    ? skillsRaw.split(',').map((s) => stripHtml(s, 40)).filter(Boolean)
    : [];

  return {
    title,
    organization,
    description,
    location,
    mode: /remote/i.test(jsonLd?.jobLocationType || location || title) ? 'Remote' : 'Onsite',
    deadline,
    requiredSkills: requiredSkills.slice(0, 12),
    officialApplyURL: finalUrl,
    sourceURL: finalUrl,
    extractedFields: {
      hasTitle: Boolean(title),
      hasDescription: Boolean(description),
      hasDeadline: Boolean(deadline),
      hasStructuredData: Boolean(jsonLd),
    },
  };
};

module.exports = {
  isPrivateIp,
  assertSafePublicUrl,
  normalizeUrl,
  safeFetchHtml,
  stripHtml,
  extractMetadataFromHtml,
};
