const TRACKING_PARAMS = new Set([
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'utm_id',
  'ref',
  'refid',
  'reference',
  'trk',
  'trkinfo',
  'trackingid',
  'fbclid',
  'gclid',
  'msclkid',
  'igshid',
  'mc_cid',
  'mc_eid',
  'originalSubdomain',
  'eBP',
  'recommendedFlavor',
  'lipi',
]);

/**
 * Normalizes a job URL for reliable duplicate detection across tracking links.
 * Returns null if the input is empty or not a valid http(s) URL.
 */
function normalizeJobUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return null;
  }

  parsed.hostname = parsed.hostname.toLowerCase();
  parsed.hash = '';

  // Remove default ports
  if (
    (parsed.protocol === 'https:' && parsed.port === '443') ||
    (parsed.protocol === 'http:' && parsed.port === '80')
  ) {
    parsed.port = '';
  }

  // Canonicalize LinkedIn job search/collection URLs when currentJobId is present
  if (
    parsed.hostname.includes('linkedin.com') &&
    parsed.searchParams.has('currentJobId') &&
    !parsed.pathname.includes('/jobs/view/')
  ) {
    const jobId = parsed.searchParams.get('currentJobId').replace(/\D/g, '');
    if (jobId) {
      return `https://www.linkedin.com/jobs/view/${jobId}`;
    }
  }

  // Canonicalize LinkedIn /jobs/view/<id>/...
  const liMatch = parsed.pathname.match(/\/jobs\/view\/(\d+)/);
  if (parsed.hostname.includes('linkedin.com') && liMatch) {
    return `https://www.linkedin.com/jobs/view/${liMatch[1]}`;
  }

  // Strip known tracking params and sort remaining params
  const kept = [];
  for (const [key, value] of parsed.searchParams.entries()) {
    const lowerKey = key.toLowerCase();
    if (lowerKey.startsWith('utm_') || TRACKING_PARAMS.has(lowerKey) || TRACKING_PARAMS.has(key)) {
      continue;
    }
    kept.push([key, value]);
  }
  kept.sort((a, b) => a[0].localeCompare(b[0]) || a[1].localeCompare(b[1]));

  parsed.search = '';
  for (const [key, value] of kept) {
    parsed.searchParams.append(key, value);
  }

  // Strip trailing slash (except root path)
  if (parsed.pathname.length > 1 && parsed.pathname.endsWith('/')) {
    parsed.pathname = parsed.pathname.replace(/\/+$/, '');
  }

  return parsed.toString();
}

function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = { normalizeJobUrl, escapeRegex };
