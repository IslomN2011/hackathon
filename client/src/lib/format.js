export function formatSom(amount) {
  const n = Math.round(Number(amount) || 0);
  const sign = n < 0 ? '-' : '';
  const abs = Math.abs(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${sign}${abs} so'm`;
}

export function formatNumber(amount) {
  const n = Math.round(Number(amount) || 0);
  return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

export function formatDateUz(dateInput) {
  if (!dateInput) return '—';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Tashkent',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
    .format(d)
    .replace(/\//g, '.');
}

export function formatDateTimeUz(dateInput) {
  if (!dateInput) return '—';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '—';
  const datePart = formatDateUz(d);
  const timePart = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Tashkent',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(d);
  return `${datePart} ${timePart}`;
}

export function maskCard(card) {
  const clean = String(card || '').replace(/\D/g, '');
  if (clean.length !== 16) return '**** **** **** ****';
  return `${clean.slice(0, 4)} **** **** ${clean.slice(12)}`;
}

export function formatCard(card) {
  const clean = String(card || '').replace(/\D/g, '');
  return clean.replace(/(\d{4})(?=\d)/g, '$1 ');
}

export function formatPhoneMask(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  let local = digits;
  if (local.startsWith('998')) local = local.slice(3);
  local = local.slice(0, 9);
  let out = '+998';
  if (local.length > 0) out += ' ' + local.slice(0, 2);
  if (local.length > 2) out += ' ' + local.slice(2, 5);
  if (local.length > 5) out += ' ' + local.slice(5, 7);
  if (local.length > 7) out += ' ' + local.slice(7, 9);
  return out;
}

export function detectOperator(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  const code = digits.startsWith('998') ? digits.slice(3, 5) : digits.slice(0, 2);
  const map = {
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
  return map[code] || '';
}
