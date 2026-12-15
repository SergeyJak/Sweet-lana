import { getDevice, MORPHEUS8_DETAILS, type DeviceSlug } from '@/content/devices'
import type { Locale } from '@/lib/i18n'

export type DeviceCopy = {
  tech: string
  summary: string
  benefits: string[]
  how: string
  suitable: string
  mechanism?: string
  result?: string
}

export type DeviceCopyVersion = { copy: DeviceCopy; revision: number }

export const DEVICE_COPY_LIMITS = {
  tech: 160, summary: 2000, how: 2000, suitable: 2000, mechanism: 2000, result: 2000,
  maxBenefits: 12, benefitLength: 300,
} as const

export function defaultDeviceCopy(slug: DeviceSlug, locale: Locale): DeviceCopy {
  const device = getDevice(slug)
  const { summary, benefits, how, suitable } = device.text[locale]
  const copy = { tech: device.tech[locale], summary, benefits: [...benefits], how, suitable }
  if (slug !== 'morpheus8') return copy
  const { mechanism, result } = MORPHEUS8_DETAILS[locale]
  return { ...copy, mechanism, result }
}

export function validateDeviceCopy(slug: DeviceSlug, input: unknown): DeviceCopy | null {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null
  const record = input as Record<string, unknown>
  const string = (key: keyof typeof DEVICE_COPY_LIMITS) => {
    const value = record[key]
    return typeof value === 'string' && value.trim() && value.trim().length <= DEVICE_COPY_LIMITS[key]
      ? value.trim() : null
  }
  const { benefits } = record
  if (!Array.isArray(benefits) || benefits.length < 1 || benefits.length > DEVICE_COPY_LIMITS.maxBenefits ||
      benefits.some(v => typeof v !== 'string' || !v.trim() || v.trim().length > DEVICE_COPY_LIMITS.benefitLength)) return null
  const tech = string('tech'), summary = string('summary'), how = string('how'), suitable = string('suitable')
  if (!tech || !summary || !how || !suitable) return null
  const copy = { tech, summary, how, suitable, benefits: [...new Set(benefits.map(v => v.trim() as string))] }
  if (slug !== 'morpheus8') return 'mechanism' in record || 'result' in record ? null : copy
  const mechanism = string('mechanism'), result = string('result')
  return mechanism && result ? { ...copy, mechanism, result } : null
}
