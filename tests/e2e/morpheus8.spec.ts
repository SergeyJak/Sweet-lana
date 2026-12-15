import { expect, test } from '@playwright/test'

const resultByLocale = {
  lv: 'Rezultāts: tvirtāka, gludāka un elastīgāka āda, uzlabots ādas tonuss un sejas ovāla izskats.',
  ru: 'Результат: более упругая, гладкая и эластичная кожа, улучшение тонуса кожи и внешнего вида овала лица.',
  en: 'Result: firmer, smoother and more elastic skin, improved skin tone and an improved appearance of the facial contour.',
} as const

for (const [locale, result] of Object.entries(resultByLocale)) {
  test(`${locale}: Morpheus8 shows revised copy above the photo without the Burst Deep block`, async ({ request }) => {
    const response = await request.get(`/${locale}/cabinet/center/device/morpheus8`)
    expect(response.ok()).toBe(true)
    const html = await response.text()
    const resultAt = html.indexOf(result)
    const photoAt = html.indexOf('src="/devices/morpheus8-svetlana-treatment.webp"')
    expect(resultAt).toBeGreaterThan(-1)
    expect(photoAt).toBeGreaterThan(resultAt)
    expect(html).not.toContain('Burst Deep')
  })
}

test('other devices do not display the Morpheus8 result copy', async ({ request }) => {
  const response = await request.get('/lv/cabinet/center/device/sylfirm-x')
  expect(response.ok()).toBe(true)
  expect(await response.text()).not.toContain(resultByLocale.lv)
})
