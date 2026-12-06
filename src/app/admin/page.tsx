import { notFound } from 'next/navigation'
import { isAdminEnabled } from '@/lib/features'
import { resolveAdminSection } from '@/lib/admin-navigation'

export const dynamic = 'force-dynamic'
export const metadata = { robots: { index: false, follow: false } }

export default async function AdminPage({searchParams}:{searchParams:Promise<{section?:string|string[]}>}) {
  if (!isAdminEnabled()) notFound()
  const { default: AdminDashboard } = await import('@/components/admin/AdminDashboard')
  const {section}=await searchParams
  return <AdminDashboard initialSection={resolveAdminSection(section)} />
}
