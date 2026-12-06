import { expect,test } from '@playwright/test'

const locales = [
  {locale:'lv',write:'Atstāt atsauksmi',send:'Nosūtīt atsauksmi',success:'Paldies! Atsauksme nosūtīta pārskatīšanai.',error:'Neizdevās nosūtīt. Mēģiniet vēlāk.',close:'Aizvērt'},
  {locale:'ru',write:'Оставить отзыв',send:'Отправить отзыв',success:'Спасибо! Отзыв отправлен на модерацию.',error:'Не удалось отправить. Попробуйте позже.',close:'Закрыть'},
  {locale:'en',write:'Leave a review',send:'Submit review',success:'Thank you! Your review has been submitted for moderation.',error:'Could not submit. Please try again later.',close:'Close'},
]
for(const t of locales) test(t.locale+': review dialog opens, retries and confirms a submission',async({page},info)=>{
  if(info.project.name==='mobile-chrome')await page.setViewportSize({width:320,height:740})
  const sent: unknown[]=[]
  await page.route('**/api/reviews',async route=>{
    if(route.request().method()==='GET')return route.fulfill({json:{enabled:true,reviews:[],googleReviews:[]}})
    sent.push(route.request().postDataJSON())
    return sent.length===1 ? route.fulfill({status:503}) : route.fulfill({status:202,json:{ok:true}})
  })
  await page.goto('/'+t.locale)
  const button=page.getByRole('button',{name:t.write,exact:true})
  await button.click()
  const modal=page.getByRole('dialog',{name:t.write})
  await expect(modal).toBeVisible()
  await expect(modal.locator('input[name=name]')).toBeInViewport()
  await modal.locator('input[name=name]').fill('CI review test')
  await modal.locator('label').filter({has:modal.getByRole('radio',{name:'4/5',exact:true})}).click()
  await modal.locator('textarea').fill('Example text for automated review test.')
  await modal.getByRole('checkbox').check()
  await modal.getByRole('button',{name:t.send,exact:true}).click()
  await expect(modal.getByRole('alert')).toHaveText(t.error)
  await expect(modal.locator('input[name=name]')).toHaveValue('CI review test')
  await modal.getByRole('button',{name:t.send,exact:true}).click()
  await expect(modal.getByRole('status')).toHaveText(t.success)
  expect(sent).toHaveLength(2)
  expect(sent[1]).toMatchObject({name:'CI review test',rating:4,locale:t.locale,consent:true,website:''})
  await modal.getByRole('button',{name:t.close,exact:true}).last().click()
  await expect(modal).not.toBeVisible()
  await expect(button).toBeFocused()
})
