// eslint-disable-next-line no-control-regex
const SINGLE_LINE_CTRL = /[\x00-\x1F\x7F]/;
// eslint-disable-next-line no-control-regex
const MULTILINE_CTRL = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const PHONE_REGEX = /^[+\d\s().-]{5,30}$/;

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/svg+xml',
]);

export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

export function hasControlChars(value, allowNewlines = false) {
  return (allowNewlines ? MULTILINE_CTRL : SINGLE_LINE_CTRL).test(String(value || ''));
}

export function validateEmail(value, { required = false } = {}) {
  const trimmed = String(value || '').trim();
  if (!trimmed) {
    return required ? 'Email address is required.' : '';
  }
  if (hasControlChars(trimmed)) {
    return 'Email address contains invalid characters.';
  }
  if (trimmed.length > 254) {
    return 'Email address cannot exceed 254 characters.';
  }
  if (!EMAIL_REGEX.test(trimmed)) {
    return 'Please enter a valid email address.';
  }
  return '';
}

export function validatePassword(value, { required = false, min = 8, max = 128, label = 'Password' } = {}) {
  const str = String(value || '');
  if (!str) {
    return required ? `${label} is required.` : '';
  }
  if (str.length < min) {
    return `${label} must be at least ${min} characters.`;
  }
  if (str.length > max) {
    return `${label} cannot exceed ${max} characters.`;
  }
  return '';
}

export function validateText(
  value,
  { label = 'Field', required = false, min = 1, max = 200, allowNewlines = false } = {}
) {
  const trimmed = String(value || '').trim();
  if (!trimmed) {
    return required ? `${label} is required.` : '';
  }
  if (hasControlChars(trimmed, allowNewlines)) {
    return `${label} contains invalid control characters.`;
  }
  if (trimmed.length < min) {
    return `${label} must be at least ${min} characters.`;
  }
  if (trimmed.length > max) {
    return `${label} cannot exceed ${max} characters.`;
  }
  return '';
}

export function validateSlug(value, { required = false, max = 200 } = {}) {
  const trimmed = String(value || '').trim();
  if (!trimmed) {
    return required ? 'URL slug is required.' : '';
  }
  if (trimmed.length > max) {
    return `URL slug cannot exceed ${max} characters.`;
  }
  if (!SLUG_REGEX.test(trimmed)) {
    return 'URL slug may only contain lowercase letters, numbers, and hyphens.';
  }
  return '';
}

export function isValidHttpUrl(value) {
  try {
    const u = new URL(value);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isValidNavOrAssetUrl(value) {
  if (value.startsWith('/') && !value.startsWith('//')) {
    return !/\s/.test(value);
  }
  return isValidHttpUrl(value);
}

export function validateHttpUrl(value, { label = 'URL', required = false, max = 500 } = {}) {
  const trimmed = String(value || '').trim();
  if (!trimmed) {
    return required ? `${label} is required.` : '';
  }
  if (trimmed.length > max) {
    return `${label} cannot exceed ${max} characters.`;
  }
  if (!isValidHttpUrl(trimmed)) {
    return `${label} must be a valid http:// or https:// URL.`;
  }
  return '';
}

export function validateNavOrAssetUrl(value, { label = 'URL', required = false, max = 500 } = {}) {
  const trimmed = String(value || '').trim();
  if (!trimmed) {
    return required ? `${label} is required.` : '';
  }
  if (trimmed.length > max) {
    return `${label} cannot exceed ${max} characters.`;
  }
  if (!isValidNavOrAssetUrl(trimmed)) {
    return `${label} must be an internal path (e.g. /about) or valid http(s):// URL.`;
  }
  return '';
}

export function validatePhone(value) {
  const trimmed = String(value || '').trim();
  if (!trimmed) return '';
  if (trimmed.length > 30 || !PHONE_REGEX.test(trimmed)) {
    return 'Please enter a valid phone number (5–30 characters: digits, +, spaces, hyphens).';
  }
  return '';
}

export function validateIntRange(value, { label = 'Value', min = 1, max = 50, required = true } = {}) {
  if (value === '' || value === null || value === undefined) {
    return required ? `${label} is required.` : '';
  }
  const num = Number(value);
  if (!Number.isInteger(num)) {
    return `${label} must be a whole number.`;
  }
  if (num < min || num > max) {
    return `${label} must be between ${min} and ${max}.`;
  }
  return '';
}

export function validateImageFile(file) {
  if (!file) return 'Please select an image file.';
  if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type)) {
    return 'Unsupported file type. Allowed formats: JPG, PNG, WebP, GIF, SVG.';
  }
  if (file.size === 0) {
    return 'Selected file is empty.';
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return 'File size exceeds the 8MB upload limit.';
  }
  return '';
}
