import sharp from 'sharp'
import { describe, expect, it } from 'vitest'
import { generateMetadata as certificatesMetadata } from '@/app/[locale]/certificates/page'
import { generateMetadata as deviceMetadata } from '@/app/[locale]/cabinet/center/device/[device]/page'
import { generateMetadata as homeMetadata } from '@/app/[locale]/page'
import { generateMetadata as cabinetMetadata } from '@/app/[locale]/cabinet/[slug]/page'
import OpenGraphImage from '@/app/[locale]/opengraph-image'

describe('public search descriptions and the share card', () => {
  it('uses the Latvian search wording on the home and Imanta pages', async () => {
    const home = await homeMetadata({ params: Promise.resolve({ locale: 'lv' }) })
    const studio = await cabinetMetadata({ params: Promise.resolve({ locale: 'lv', slug: 'imanta' }) })
    expect(home.title).toBe('Kosmetologs Rīgā | Sweet Perfect')
    expect(studio.title).toBe('Kosmetologs Imantā, Rīgā | Sweet Perfect | Svetlana Petrova')
    for (const meta of [home, studio]) {
      expect(meta.description).toMatch(/^Kosmetologs (Rīgā|Imantā):/)
      expect(meta.openGraph?.title).toBe(meta.title)
    }
  })

  it.each([
    ['lv', 'sejas ādas tīrīšana', 'Imantā'],
    ['ru', 'чистка лица', 'Иманте'],
    ['en', 'Facial cleansing', 'Imanta'],
  ] as const)('uses verified services and separate cabinet descriptions in %s', async (locale, cleansing, imanta) => {
    const home = await homeMetadata({ params: Promise.resolve({ locale }) })
    const studio = await cabinetMetadata({ params: Promise.resolve({ locale, slug: 'imanta' }) })
    const liderm = await cabinetMetadata({ params: Promise.resolve({ locale, slug: 'center' }) })
    expect(home.description).toEqual(expect.stringContaining(cleansing))
    expect(home.description).toEqual(expect.stringContaining('Morpheus8'))
    expect(studio.description).toEqual(expect.stringContaining(imanta))
    expect(studio.description).not.toContain('Morpheus8')
    expect(liderm.description).toEqual(expect.stringContaining('Morpheus8'))
    expect(liderm.description).toEqual(expect.stringContaining('Lumecca'))
    for (const term of ['Sylfirm X', 'LaseMD Ultra', 'Hanzas iela 24-2N']) expect(liderm.description).toContain(term)
    expect(liderm.description).not.toContain(cleansing)
    expect(new Set([home.description, studio.description, liderm.description]).size).toBe(3)
  })

  it.each(['lv', 'ru', 'en'] as const)('uses the portrait preview for %s interior pages', async (locale) => {
    const results = await Promise.all([
      cabinetMetadata({ params: Promise.resolve({ locale, slug: 'imanta' }) }),
      cabinetMetadata({ params: Promise.resolve({ locale, slug: 'center' }) }),
      certificatesMetadata({ params: Promise.resolve({ locale }) }),
      deviceMetadata({ params: Promise.resolve({ locale, device: 'morpheus8' }) }),
    ])
    for (const meta of results) {
      expect(meta.openGraph?.images).toEqual([
        expect.objectContaining({ url: `/${locale}/opengraph-image?v=portrait-2`, width: 1200, height: 630, alt: 'Svetlana Petrova · Sweet Perfect' }),
      ])
    }
  })

  it('renders a 1200×630 card with the existing site portrait visible on the left', async () => {
    const response = await OpenGraphImage()
    expect(response.headers.get('content-type')).toContain('image/png')
    const png = Buffer.from(await response.arrayBuffer())
    const image = sharp(png)
    expect(await image.metadata()).toMatchObject({ width: 1200, height: 630 })
    const crop = await image.extract({ left: 140, top: 80, width: 100, height: 100 }).toBuffer()
    const pixels = await sharp(crop).removeAlpha().stats()
    expect(pixels.channels[0].stdev).toBeGreaterThan(15)
  })
})
