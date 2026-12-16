import type { Locale } from '@/lib/i18n'

export const shareImageAlt = 'Svetlana Petrova · Sweet Perfect'
export const shareImageSize = { width: 1200, height: 630 }

export function shareImageMetadata(locale: Locale) {
  return [{
    url: `/${locale}/opengraph-image?v=portrait-2`,
    ...shareImageSize,
    type: 'image/png',
    alt: shareImageAlt,
  }]
}
