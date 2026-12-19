/** Shared details for the new site; unconfirmed fields stay empty. */
import { canonicalSiteUrl } from '@/lib/site-url'
export { DEFAULT_SITE_URL } from '@/lib/site-url'
// Verified Sweet Perfect listing: use its Place ID for links to the actual business.
const SWEET_PERFECT_MAPS_PLACE_URL = 'https://www.google.com/maps/search/?api=1&query=Sweet%20Perfect%20Kosmetologs%20Vaksacija&query_place_id=ChIJS-9SPebF7kYR7-LRQgp4ifY'

const LIDERM_STREET = 'Hanzas iela 24-2N'
// Coordinates from Liderm's official directions link.
const LIDERM_PIN = '56.9629133,24.1046806'

export const BUSINESS = {
  name: 'Lana Sweet Perfect',
  siteUrl: canonicalSiteUrl(process.env.NEXT_PUBLIC_BASE_URL),
  streetAddress: 'Dammes iela 46A', addressLocality: 'Riga', postalCode: '', addressCountry: 'LV',
  centerStreetAddress: LIDERM_STREET,
  centerGoogleMapsEmbed: `https://www.google.com/maps?q=${encodeURIComponent(LIDERM_PIN)}&output=embed`,
  centerGoogleMapsDirections: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(LIDERM_PIN)}`,
  geo: { latitude: 0, longitude: 0 },
  phoneDisplay: '+371 26830682', phoneE164: '+37126830682', email: '', whatsappNumber: '37126830682',
  googleReviewsUrl: SWEET_PERFECT_MAPS_PLACE_URL,
  instagram: 'https://www.instagram.com/lanasweetperfect/', tiktok: '', facebook: '', priceRange: '',
  // Classic keyless embed resolves the business by its complete Maps listing name and address,
  // rather than dropping an anonymous pin on the street address.
  googleMapsEmbed: 'https://www.google.com/maps?q=Sweet%20Perfect%20-%20Kosmetologs%20%7C%20Vaks%C4%81cija%2C%20Dammes%20iela%2046A%2C%20R%C4%ABga%2C%20Latvia&output=embed',
  googleMapsDirections: SWEET_PERFECT_MAPS_PLACE_URL,
} as const
export function buildWhatsAppUrl(message = ''): string {
  return BUSINESS.whatsappNumber ? `https://wa.me/${BUSINESS.whatsappNumber}${message ? `?text=${encodeURIComponent(message)}` : ''}` : '#'
}
