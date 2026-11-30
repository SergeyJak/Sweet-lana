import { expect, test } from '@playwright/test'

const headings = {
  lv: ['Pamatizglītība un profesionālā kvalifikācija', 'Papildu izglītība un profesionālā pilnveide'],
  ru: ['Основное образование', 'Дополнительное образование и профессиональное развитие'],
  en: ['Education and professional qualifications', 'Further education and professional development'],
} as const

const validity = {
  lv: 'Derīgs līdz 21.03.2028',
  ru: 'Действителен до 21.03.2028',
  en: 'Valid until 21.03.2028',
} as const

for (const [locale, [primary, additional]] of Object.entries(headings)) {
  test(`shows and opens all twelve education documents in ${locale}`, async ({ page }) => {
    await page.goto(`/${locale}/certificates`)
    const education = page.getByRole('region', { name: primary, exact: true })
    const documents = education.getByRole('button')
    await expect(documents).toHaveCount(3)
    const cards = education.getByRole('article')
    await expect(cards.nth(0).getByText('2017', { exact: true })).toBeVisible()
    await expect(cards.nth(1).getByText('2021', { exact: true })).toBeVisible()
    await expect(cards.nth(2).getByText(validity[locale as keyof typeof validity], { exact: true })).toBeVisible()
    await expect(cards.nth(2).getByText('2023', { exact: true })).toHaveCount(0)
    if (locale === 'lv') await expect(cards.nth(2).getByRole('heading', { name: 'Ārstniecības personas sertifikāts kosmētiķa specialitātē' })).toBeVisible()
    const continuing = page.getByRole('region', { name: additional, exact: true })
    const additionalDocuments = continuing.getByRole('button')
    await expect(additionalDocuments).toHaveCount(9)
    await expect(continuing.getByText('24.01.2026', { exact: true })).toBeVisible()
    await expect(continuing.getByText('05.11.2022', { exact: true })).toBeVisible()

    for (const document of [...await documents.all(), ...await additionalDocuments.all()]) {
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
