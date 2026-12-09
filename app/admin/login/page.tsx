import { adminSignIn } from '../actions';
import Link from 'next/link';

export default async function AdminLogin({ searchParams }: {
  searchParams: Promise<{ notice?: string }>;
}) {
  const { notice } = await searchParams;
  return <main className="adminLogin">
    <div className="adminPanel">
      <p className="adminBrand">Car Monarch</p>
      <h1>İdarəetmə paneli</h1>
      {notice === 'password-updated' ? <p role="status">Parol yeniləndi. Yeni parolla daxil ol.</p>
        : notice && <p role="alert">{notice === 'access' ? 'Bu hesaba admin icazəsi verilməyib.' : 'E-poçt və ya parol qəbul edilmədi.'}</p>}
      <form action={adminSignIn} className="adminForm">
        <label className="field">E-poçt<input type="email" name="email" autoComplete="username" required /></label>
        <label className="field">Parol<input type="password" name="password" autoComplete="current-password" required /></label>
        <button className="button" type="submit">Daxil ol</button>
      </form>
      <Link className="back" href="/admin/reset-password">Parolu unutdum</Link>
    </div>
  </main>;
}
