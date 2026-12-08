import { RecoveryForm } from '../../auth/recovery-form';

export default async function AdminRecovery({ searchParams }: { searchParams: Promise<{ mode?: string; notice?: string }> }) {
  const { mode, notice } = await searchParams;
  return <RecoveryForm locale="az" mode={mode} notice={notice} />;
}
