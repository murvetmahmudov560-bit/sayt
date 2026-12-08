import { notFound } from 'next/navigation';
import { RecoveryForm } from '../../../auth/recovery-form';

export default async function AccountRecovery({ params, searchParams }: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ mode?: string; notice?: string; next?: string }>;
}) {
  const { locale } = await params;
  if (locale !== 'en' && locale !== 'de') notFound();
  const { mode, notice, next } = await searchParams;
  return <RecoveryForm locale={locale} mode={mode} notice={notice} checkout={next === 'checkout'} />;
}
