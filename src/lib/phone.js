/**
 * Normalizes Indian phone numbers.
 * Handles formats: +919876543210, 9876543210, 09876543210, +91 98765 43210
 */
export function normalizePhone(raw) {
  if (!raw) return '';
  const digits = String(raw).replace(/\D/g, '');
  
  if (digits.length === 10) {
    return `+91${digits}`;
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return `+91${digits.slice(1)}`;
  }
  if (digits.length === 12 && digits.startsWith('91')) {
    return `+${digits}`;
  }
  return digits ? `+${digits}` : '';
}

export function formatPhoneDisplay(raw) {
  const norm = normalizePhone(raw);
  if (!norm) return '';
  const d = norm.replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('91')) {
    return `+91 ${d.slice(2, 7)} ${d.slice(7)}`;
  }
  return norm;
}

export function cleanPhoneForWhatsApp(raw) {
  const norm = normalizePhone(raw);
  return norm.replace(/\D/g, '');
}

/**
 * Standard E.164 phone string for tel: links (e.g. +919876543210)
 */
export function cleanPhoneForTel(raw) {
  const norm = normalizePhone(raw);
  return norm ? norm.replace(/\s+/g, '') : '';
}

export function isValidPhone(raw) {
  const norm = normalizePhone(raw);
  const digits = norm.replace(/\D/g, '');
  return digits.length === 12 && digits.startsWith('91');
}
