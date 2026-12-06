import { notFound } from 'next/navigation'
import { isAdminEnabled } from '@/lib/features'

export const dynamic = 'force-dynamic'
export const metadata = { robots: { index: false, follow: false } }

export default async function AdminPage() {
  if (!isAdminEnabled()) notFound()
  const { default: AdminDashboard } = await import('@/components/admin/AdminDashboard')
  return <AdminDashboard />
}
