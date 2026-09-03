/**
 * Normalizes and validates usernames.
 * Lowercase, trimmed, spaces converted to dots, safe characters only.
 */
export function normalizeUsername(raw) {
  if (!raw) return '';
  return String(raw)
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '.')
    .replace(/[^a-z0-9._]/g, '');
}

export function isValidUsername(raw) {
  const norm = normalizeUsername(raw);
  return /^[a-z0-9._]{3,25}$/.test(norm);
}
