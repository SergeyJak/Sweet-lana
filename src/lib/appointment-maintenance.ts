import { cleanupRejectedReviews } from '@/lib/client-reviews'
import { adminDataDir } from '@/lib/admin-db'
import { cleanupAppointments } from '@/lib/appointments'

export const MAINTENANCE_INTERVAL = 24 * 60 * 60 * 1000
const state = globalThis as typeof globalThis & { sweetPerfectAppointmentMaintenance?: ReturnType<typeof setInterval> }

// A single timer per long-running Node server; no timer or database during builds.
export function startAppointmentMaintenance() {
  if (!adminDataDir() || state.sweetPerfectAppointmentMaintenance) return
  const run = () => {
    try { cleanupAppointments() }
    catch { console.error('[appointments] retention cleanup failed') }
    try { cleanupRejectedReviews() }
    catch { console.error('[reviews] retention cleanup failed') }
  }
  run()
  state.sweetPerfectAppointmentMaintenance = setInterval(run, MAINTENANCE_INTERVAL)
  state.sweetPerfectAppointmentMaintenance.unref()
}
