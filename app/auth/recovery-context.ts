export const recoveryIntent = 'lusivecar-recovery-intent';
export const recoveryGrant = 'lusivecar-recovery-grant';

export const recoveryPages = {
  az: { reset: '/admin/reset-password', login: '/admin/login' },
  en: { reset: '/en/account/reset-password', login: '/en/account' },
  de: { reset: '/de/account/reset-password', login: '/de/account' },
};

export type RecoveryLocale = keyof typeof recoveryPages;

export function recoveryLocale(value: unknown): RecoveryLocale | null {
  return value === 'az' || value === 'en' || value === 'de' ? value : null;
}

export function readRecoveryIntent(value: string | undefined) {
  if (value === 'en:checkout' || value === 'de:checkout') {
    return { locale: recoveryLocale(value.slice(0, 2)), checkout: true };
  }
  return { locale: recoveryLocale(value), checkout: false };
}

export function recoveryHref(path: string, checkout: boolean, parameters: Record<string, string> = {}) {
  const query = new URLSearchParams(parameters);
  if (checkout) query.set('next', 'checkout');
  return query.size ? path + '?' + query : path;
}
