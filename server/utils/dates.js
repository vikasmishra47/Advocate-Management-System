function noonUtc(value) {
  if (!value) return null;
  const day = String(value).slice(0, 10);
  return new Date(`${day}T12:00:00.000Z`);
}

function startOfDay(date = new Date()) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function addDays(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

function isoDayLocal(date) {
  const d = new Date(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function daysUntil(date, from = new Date()) {
  if (!date) return null;
  const a = startOfDay(from).getTime();
  const b = startOfDay(date).getTime();
  return Math.round((b - a) / 86400000);
}

function financialYear(date = new Date()) {
  const d = new Date(date);
  const year = d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1;
  const next = String(year + 1).slice(-2);
  return `${year}-${next}`;
}

module.exports = { noonUtc, startOfDay, addDays, isoDayLocal, daysUntil, financialYear };
