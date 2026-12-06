import {expect,test} from '@playwright/test'
import {ADMIN_SESSION_COOKIE,createAdminSessionToken} from '../../src/lib/admin-auth'
test.beforeEach(async({context,page})=>{
  await context.addCookies([{name:ADMIN_SESSION_COOKIE,value:await createAdminSessionToken('ci-admin','ci-only-password-not-for-production'),url:'http://127.0.0.1:3000',httpOnly:true,sameSite:'Lax'}])
  await page.route('**/api/admin/traffic?*',r=>r.fulfill({status:404}))
  await page.route('**/api/admin/reviews',r=>r.fulfill({json:{reviews:[]}}))
})
test('section survives refresh, direct link and browser history',async({page},info)=>{
  await page.goto('/admin?section=booking')
  await expect(page.getByRole('heading',{level:1})).toHaveText('Онлайн-запись')
  const mobile=info.project.name==='mobile-chrome'
  if(mobile)await page.getByRole('button',{name:'☰ Меню'}).click()
  await page.getByRole('navigation',{name:'Разделы управления'}).filter({visible:true}).getByRole('link',{name:'Отзывы'}).click()
  await expect(page).toHaveURL(/section=reviews$/)
  await expect(page.getByRole('heading',{level:1})).toHaveText('Отзывы')
  await page.reload()
  await expect(page.getByRole('heading',{level:1})).toHaveText('Отзывы')
  await page.goBack()
  await expect(page.getByRole('heading',{level:1})).toHaveText('Онлайн-запись')
  await page.goForward()
  await expect(page.getByRole('heading',{level:1})).toHaveText('Отзывы')
})
test('mobile drawer closes outside, on Escape and on selection',async({page},info)=>{
  test.skip(info.project.name!=='mobile-chrome','Mobile drawer')
  await page.goto('/admin?section=booking')
  const menu=page.getByRole('button',{name:'☰ Меню'})
  const dialog=page.getByRole('dialog',{name:'Меню админки'})
  await menu.click()
  await expect(dialog).toBeVisible()
  await page.mouse.click(5,100)
  await expect(dialog).not.toBeVisible()
  await menu.click()
  await page.keyboard.press('Escape')
  await expect(dialog).not.toBeVisible()
  await menu.click()
  await dialog.getByRole('link',{name:'Отзывы'}).click()
  await expect(dialog).not.toBeVisible()
  await expect(page.getByRole('heading',{level:1})).toHaveText('Отзывы')
  await expect(menu).toHaveAttribute('aria-expanded','false')
})

test('booking keeps the diary in reach and opens interval edits only on demand',async({page},info)=>{
  if(info.project.name==='mobile-chrome')await page.setViewportSize({width:320,height:680})
  const {addDays,rigaClock}=await import('../../src/lib/booking-model')
  const today=rigaClock().date
  const saved:unknown[]=[]
  await page.route('**/api/admin/appointments**',async r=>{
    if(r.request().method()==='POST'){
      saved.push(r.request().postDataJSON())
      return r.fulfill({json:{ok:true}})
    }
    const query=new URL(r.request().url()).searchParams
    const cabinet=query.get('cabinet'),date=query.get('date')
    return r.fulfill({json:{today,custom:null,intervals:[{start:'09:00',end:'18:00'}],
      schedule:{enabled:true,duration:60,week:Array.from({length:7},()=>[])},
      appointments:date===today?[{id:'a',cabinet,date,start:'10:00',end:'11:00',name:'Тестовый клиент',phone:'+37120000000',note:'',locale:'ru',status:'confirmed'}]:[],
      pending:[],counts:{[today]:1}}})
  })
  await page.goto('/admin?section=booking')
  const picker=page.getByRole('region',{name:'Выбор даты'})
  const diary=page.getByRole('region',{name:'Дневник записей'})
  const hours=page.getByRole('region',{name:'Рабочие часы дня'})
  const week=picker.getByRole('group',{name:'Дни недели'})
  const current=week.locator('[aria-current=date]')
  await expect(week.getByRole('button')).toHaveCount(7)
  await expect(current).toHaveAttribute('aria-pressed','true')
  await expect(diary.getByText('Тестовый клиент',{exact:false})).toBeInViewport()
  await expect(hours.getByLabel('Начало')).toHaveCount(0)
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(()=>window.innerWidth))

  await picker.getByRole('button',{name:'Следующая неделя'}).click()
  await expect(diary.getByText('Записей нет.')).toBeVisible()
  await expect(week.locator('[aria-pressed=true]')).toHaveAttribute('data-booking-day',addDays(today,7))
  await picker.getByRole('button',{name:'Сегодня'}).click()
  await expect(diary.getByText('Тестовый клиент',{exact:false})).toBeVisible()
  await picker.getByRole('button',{name:'Месяц'}).click()
  await picker.getByRole('button',{name:today,exact:true}).click()
  await expect(current).toHaveAttribute('aria-pressed','true')

  await hours.getByRole('button',{name:'Изменить часы'}).click()
  const start=hours.getByLabel('Начало'),end=hours.getByLabel('Конец')
  const remove=hours.getByRole('button',{name:'Удалить интервал'})
  const [a,b,c]=await Promise.all([start.boundingBox(),end.boundingBox(),remove.boundingBox()])
  expect(a&&b&&c&&Math.abs(a.y-b.y)<2&&Math.abs(b.y-c.y)<2&&b.x>a.x).toBeTruthy()
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(()=>window.innerWidth))
  await start.fill('10:00')
  await hours.getByRole('button',{name:'Сохранить часы'}).click()
  await expect(page.getByText('Сохранено',{exact:true})).toBeVisible()
  expect(saved).toEqual([{action:'day',cabinet:'imanta',date:today,intervals:[{start:'10:00',end:'18:00'}]}])
})
