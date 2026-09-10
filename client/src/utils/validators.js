import { isStrongPassword } from './passwordStrength';

export function required(value, label = 'This field') {
  if (value == null || String(value).trim() === '') return `${label} is required`;
  return '';
}

export function email(value) {
  const empty = required(value, 'Email');
  if (empty) return empty;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())) return 'Enter a valid email';
  return '';
}

export function minLength(value, n, label = 'This field') {
  const empty = required(value, label);
  if (empty) return empty;
  if (String(value).length < n) return `${label} must be at least ${n} characters`;
  return '';
}

export function validateFields(values, rules) {
  const errors = {};
  Object.entries(rules).forEach(([key, fns]) => {
    const list = Array.isArray(fns) ? fns : [fns];
    for (const fn of list) {
      const message = fn(values[key], values);
      if (message) {
        errors[key] = message;
        break;
      }
    }
  });
  return errors;
}

export const authRules = {
  name: (v) => required(v, 'Name'),
  email,
  password: (v) => minLength(v, 8, 'Password'),
};

export const loginRules = {
  email,
  password: (v) => required(v, 'Password'),
};

export const forgotPasswordRules = {
  email: (v) => {
    const message = email(v);
    if (message === 'Enter a valid email') return 'Please enter a valid email address.';
    return message;
  },
};

export const resetPasswordRules = {
  password: (v) => {
    const empty = required(v, 'Password');
    if (empty) return empty;
    if (!isStrongPassword(v)) return 'Please choose a stronger password.';
    return '';
  },
  confirmPassword: (v, values) => {
    const empty = required(v, 'Confirm password');
    if (empty) return empty;
    if (v !== values.password) return 'Passwords do not match.';
    return '';
  },
};

export const profileRules = {
  name: (v) => required(v, 'Name'),
  email,
  firmName: (v) => required(v, 'Firm name'),
};

export const changePasswordRules = {
  currentPassword: (v) => required(v, 'Current password'),
  newPassword: (v, values) => {
    const empty = required(v, 'New password');
    if (empty) return empty;
    if (v.length < 8) return 'Password must be at least 8 characters';
    if (values.currentPassword && v === values.currentPassword) {
      return 'New password must be different from the current password';
    }
    if (!isStrongPassword(v)) return 'Please choose a stronger password.';
    return '';
  },
  confirmNewPassword: (v, values) => {
    const empty = required(v, 'Confirm password');
    if (empty) return empty;
    if (v !== values.newPassword) return 'Passwords do not match.';
    return '';
  },
};

export const clientRules = {
  name: (v) => required(v, 'Name'),
  phone: (v) => required(v, 'Phone'),
  email,
};

export const caseRules = {
  title: (v) => required(v, 'Title'),
  caseNumber: (v) => required(v, 'Case number'),
  client: (v) => required(v, 'Client'),
  court: (v) => required(v, 'Court'),
  filingDate: (v) => required(v, 'Filing date'),
};
