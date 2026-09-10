/** Length + character-variety heuristic. No external library. */

const LABELS = ['', 'Weak', 'Weak', 'Fair', 'Strong', 'Strong'];
const TONES = ['idle', 'weak', 'weak', 'fair', 'strong', 'strong'];

export const PASSWORD_RULES = [
  { id: 'length', label: 'At least 8 characters', test: (p) => p.length >= 8 },
  { id: 'upper', label: 'One uppercase letter', test: (p) => /[A-Z]/.test(p) },
  { id: 'lower', label: 'One lowercase letter', test: (p) => /[a-z]/.test(p) },
  { id: 'number', label: 'One number', test: (p) => /\d/.test(p) },
  { id: 'special', label: 'One special character', test: (p) => /[^A-Za-z0-9]/.test(p) },
];

export function passwordChecklist(password) {
  const pw = String(password || '');
  return PASSWORD_RULES.map((rule) => ({ ...rule, met: rule.test(pw) }));
}

export function isStrongPassword(password) {
  return passwordChecklist(password).every((rule) => rule.met);
}

export function scorePassword(password) {
  const pw = String(password || '');
  if (!pw) return { score: 0, pct: 0, label: '', tone: 'idle' };

  let score = 0;
  if (pw.length >= 8) score += 1;
  if (pw.length >= 12) score += 1;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score += 1;
  if (/\d/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;

  return {
    score,
    pct: (score / 5) * 100,
    label: LABELS[score],
    tone: TONES[score],
  };
}
