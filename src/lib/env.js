const DEFAULT_API_BASE_URL = 'http://localhost:5000/api/v1';
const DEFAULT_REQUEST_TIMEOUT_MS = 15000;

/**
 * Normalizes a configured base URL by removing trailing slashes.
 *
 * @param {string|undefined} rawUrl
 * @returns {string}
 */
export const normalizeApiBaseUrl = (rawUrl) => {
  const trimmed = String(rawUrl || DEFAULT_API_BASE_URL).trim();
  return (trimmed || DEFAULT_API_BASE_URL).replace(/\/+$/, '');
};

/**
 * Parses a positive millisecond timeout value safely.
 *
 * @param {string|number|undefined} rawTimeout
 * @returns {number}
 */
export const parseTimeoutMs = (rawTimeout) => {
  const parsed = Number.parseInt(String(rawTimeout ?? DEFAULT_REQUEST_TIMEOUT_MS), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_REQUEST_TIMEOUT_MS;
};

export const API_BASE_URL = normalizeApiBaseUrl(process.env.NEXT_PUBLIC_API_BASE_URL);
export const REQUEST_TIMEOUT_MS = parseTimeoutMs(process.env.NEXT_PUBLIC_API_TIMEOUT_MS);

/**
 * Derives backend origin (e.g. http://localhost:5000) from API_BASE_URL for relative upload paths.
 */
export const API_ORIGIN = (() => {
  try {
    return new URL(API_BASE_URL).origin;
  } catch {
    return '';
  }
})();

/**
 * Resolves a relative API route path against the configured versioned API base URL.
 *
 * @param {string} path
 * @returns {string}
 */
export const resolveApiUrl = (path) => {
  if (/^https?:\/\//i.test(path)) {
    return path;
  }
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE_URL}${normalizedPath}`;
};

/**
 * Resolves stored media URLs safely (absolute Cloudinary URLs or local /uploads/* fallback paths).
 *
 * @param {string|null|undefined} mediaUrl
 * @returns {string}
 */
export const resolveMediaUrl = (mediaUrl) => {
  if (!mediaUrl || typeof mediaUrl !== 'string') {
    return '';
  }
  if (/^https?:\/\//i.test(mediaUrl)) {
    return mediaUrl;
  }
  if (mediaUrl.startsWith('/') && API_ORIGIN) {
    return `${API_ORIGIN}${mediaUrl}`;
  }
  return mediaUrl;
};
