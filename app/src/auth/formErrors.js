import strings from '../strings';

/**
 * Turns an ApiError into { form, fields } for a form: a banner message and per-field messages.
 */
export function errorsFromApi(err) {
  const fields = {};
  for (const d of err?.details ?? []) {
    if (d.field && !fields[d.field]) fields[d.field] = d.issue;
  }

  switch (err?.code) {
    case 'NETWORK_ERROR':
    case 'TIMEOUT':
      return { form: strings.errors.offline, fields };
    case 'RATE_LIMITED':
      return { form: strings.errors.rateLimited, fields };
    case 'CONFLICT':
      return { form: null, fields: { email: strings.auth.errors.emailTaken } };
    case 'VALIDATION_FAILED':
      return { form: Object.keys(fields).length ? null : err.message, fields };
    case 'UNAUTHENTICATED':
      return { form: err.message, fields };
    default:
      return { form: strings.errors.generic, fields };
  }
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const isEmail = (value) => EMAIL_RE.test(value.trim());
