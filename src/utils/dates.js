const TASHKENT_OFFSET_MS = 5 * 60 * 60 * 1000;

export function formatDateUz(dateInput) {
  if (!dateInput) return '';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  const local = new Date(d.getTime() + TASHKENT_OFFSET_MS);
  const dd = String(local.getUTCDate()).padStart(2, '0');
  const mm = String(local.getUTCMonth() + 1).padStart(2, '0');
  const yyyy = local.getUTCFullYear();
  return `${dd}.${mm}.${yyyy}`;
}

export function addDays(dateInput, days) {
  const d = new Date(dateInput);
  d.setUTCDate(d.getUTCDate() + days);
  return d;
}

export function diffDays(fromDate, toDate) {
  const a = new Date(fromDate).getTime();
  const b = new Date(toDate).getTime();
  return Math.floor((b - a) / (24 * 60 * 60 * 1000));
}

export function getTashkentDayBounds(now = new Date()) {
  const shifted = new Date(now.getTime() + TASHKENT_OFFSET_MS);
  const startShifted = Date.UTC(
    shifted.getUTCFullYear(),
    shifted.getUTCMonth(),
    shifted.getUTCDate(),
    0, 0, 0, 0
  );
  const start = new Date(startShifted - TASHKENT_OFFSET_MS);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  return { start, end };
}
