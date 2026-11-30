import { expect, test } from '@playwright/test'

const headings = {
  lv: ['Pamatizglītība un profesionālā kvalifikācija', 'Papildu izglītība un profesionālā pilnveide'],
  ru: ['Основное образование', 'Дополнительное образование и профессиональное развитие'],
  en: ['Education and professional qualifications', 'Further education and professional development'],
} as const

for (const [locale, [primary, additional]] of Object.entries(headings)) {
  test(`shows and opens the three education documents in ${locale}`, async ({ page }) => {
    await page.goto(`/${locale}/certificates`)
    const education = page.getByRole('region', { name: primary, exact: true })
    const documents = education.getByRole('button')
    await expect(documents).toHaveCount(3)
    await expect(page.getByRole('heading', { name: additional, exact: true })).toBeVisible()

    for (const document of await documents.all()) {
      await document.scrollIntoViewIfNeeded()
      const preview = document.locator('img')
      await expect.poll(() => preview.evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
      await document.click()
      const dialog = page.getByRole('dialog')
      await expect(dialog).toBeVisible()
      await expect.poll(() => dialog.getByRole('img').evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(720)
      await dialog.getByRole('button').click()
      await expect(dialog).toBeHidden()
    }
  })
}
