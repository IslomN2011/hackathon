export function normalizePhone(raw) {
  if (!raw) return '';
  const digits = String(raw).replace(/\D/g, '');
  if (digits.length === 9) return `+998${digits}`;
  if (digits.length === 12 && digits.startsWith('998')) return `+${digits}`;
  if (String(raw).startsWith('+998') && digits.length === 12) return `+${digits}`;
  return String(raw).trim();
}

export function isValidUzPhone(phone) {
  return /^\+998\d{9}$/.test(phone);
}

export function maskName(fullName) {
  const parts = String(fullName || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'Foydalanuvchi';
  return parts
    .map((p) => (p.length <= 1 ? `${p[0]}***` : `${p[0]}***`))
    .join(' ');
}

export function maskCard(cardNumber) {
  const clean = String(cardNumber || '').replace(/\D/g, '');
  if (clean.length !== 16) return '**** **** **** ****';
  return `${clean.slice(0, 4)} **** **** ${clean.slice(12)}`;
}

const OPERATOR_PREFIXES = {
  '90': 'Beeline',
  '91': 'Beeline',
  '93': 'Ucell',
  '94': 'Ucell',
  '95': 'Uzmobile',
  '99': 'Uzmobile',
  '97': 'Mobiuz',
  '88': 'Mobiuz',
  '33': 'Mobiuz',
};

export function detectOperator(phone) {
  const normalized = normalizePhone(phone);
  if (!isValidUzPhone(normalized)) return null;
  const code = normalized.slice(4, 6);
  return OPERATOR_PREFIXES[code] || null;
}
