import Link from 'next/link';
import { requestPasswordRecovery, updateRecoveredPassword } from './recovery-actions';
import { recoveryHref, recoveryPages, type RecoveryLocale } from './recovery-context';
import { recoverySession } from './recovery-session';

const copy = {
  az: {
    title: 'Parolu bərpa et', update: 'Yeni parol təyin et', mail: 'E-poçt', password: 'Yeni parol', confirm: 'Parolu təkrarla',
    send: 'Bərpa keçidini göndər', save: 'Parolu saxla', login: 'Girişə qayıt', email: 'Düzgün e-poçt ünvanı daxil et.',
    requested: 'Bu ünvana aid hesab varsa, bərpa keçidi göndəriləcək. Keçidi bu brauzerdə aç.',
    expired: 'Bərpa keçidi etibarsızdır və ya müddəti bitib. Yeni keçid istə.',
    match: 'Hər iki sahəyə eyni, ən azı 8 simvolluq parolu daxil et.', failed: 'Parol saxlanılmadı. Başqa parolla yenidən sına.',
  },
  en: {
    title: 'Reset your password', update: 'Set a new password', mail: 'Email', password: 'New password', confirm: 'Confirm password',
    send: 'Send reset link', save: 'Save password', login: 'Back to sign in', email: 'Enter a valid email address.',
    requested: 'If this address has an account, a reset link will be sent. Open it in this browser.',
    expired: 'The reset link is invalid or has expired. Request a new one.',
    match: 'Enter the same password of at least 8 characters in both fields.', failed: 'The password could not be saved. Try another password.',
  },
  de: {
    title: 'Passwort zurücksetzen', update: 'Neues Passwort festlegen', mail: 'E-Mail-Adresse', password: 'Neues Passwort', confirm: 'Passwort bestätigen',
    send: 'Link zum Zurücksetzen senden', save: 'Passwort speichern', login: 'Zurück zur Anmeldung', email: 'Gib eine gültige E-Mail-Adresse ein.',
    requested: 'Falls zu dieser Adresse ein Konto besteht, wird ein Link gesendet. Öffne ihn in diesem Browser.',
    expired: 'Der Link ist ungültig oder abgelaufen. Fordere einen neuen Link an.',
    match: 'Gib in beiden Feldern dasselbe Passwort mit mindestens 8 Zeichen ein.', failed: 'Das Passwort konnte nicht gespeichert werden. Versuche es mit einem anderen Passwort.',
  },
};

export async function RecoveryForm({ locale, mode, notice, checkout = false }: {
  locale: RecoveryLocale; mode?: string; notice?: string; checkout?: boolean;
}) {
  const text = copy[locale];
  const updating = mode === 'update';
  const allowed = updating && (await recoverySession(locale)).valid;
  const message = updating && !allowed ? text.expired
    : notice === 'requested' ? text.requested : notice === 'expired' ? text.expired
      : notice === 'match' ? text.match : notice === 'failed' ? text.failed : notice === 'email' ? text.email : null;

  return <main className="wrap pageSection narrow">
    <Link className="back" href={recoveryHref(recoveryPages[locale].login, checkout)}>← {text.login}</Link>
    <h1>{allowed ? text.update : text.title}</h1>
    {message && <p role="status">{message}</p>}
    {allowed ? <form className="checkoutForm" action={updateRecoveredPassword.bind(null, locale, checkout)}>
      <label className="field">{text.password}<input name="password" type="password" minLength={8} maxLength={72} autoComplete="new-password" required /></label>
      <label className="field">{text.confirm}<input name="confirmation" type="password" minLength={8} maxLength={72} autoComplete="new-password" required /></label>
      <button className="button" type="submit">{text.save}</button>
    </form> : <form className="checkoutForm" action={requestPasswordRecovery.bind(null, locale, checkout)}>
      <label className="field">{text.mail}<input name="email" type="email" autoComplete="email" maxLength={254} required /></label>
      <button className="button" type="submit">{text.send}</button>
    </form>}
  </main>;
}
