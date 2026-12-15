import {expect,test} from '@playwright/test'
import {ADMIN_SESSION_COOKIE,createAdminSessionToken} from '../../src/lib/admin-auth'
test.beforeEach(async({context,page})=>{
  await context.addCookies([{name:ADMIN_SESSION_COOKIE,value:await createAdminSessionToken('ci-admin','ci-only-password-not-for-production'),url:'http://127.0.0.1:3000',httpOnly:true,sameSite:'Lax'}])
  await page.route('**/api/admin/traffic?*',r=>r.fulfill({status:404}))
  await page.route('**/api/admin/reviews',r=>r.fulfill({json:{reviews:[]}}))
})
test('section survives refresh, direct link and browser history',async({page},info)=>{
  await page.goto('/admin')
  await expect(page.getByRole('region',{name:'Календарь расписания'})).toBeVisible()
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
test('the overview still opens through its direct link',async({page})=>{
  await page.goto('/admin?section=overview')
  await expect(page.getByRole('heading',{level:1})).toHaveText('Обзор')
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

test('day hours can be opened in one tap, paused and moved without shifting neighboring windows',async({page},info)=>{
  if(info.project.name==='mobile-chrome')await page.setViewportSize({width:320,height:680})
  const {rigaClock}=await import('../../src/lib/booking-model')
  const today=rigaClock().date
  const posted:unknown[]=[]
  let intervals:import('../../src/lib/booking-model').Interval[]=[]
  let rejectNext=false
  await page.route('**/api/admin/appointments**',async r=>{
    if(r.request().method()==='POST'){
      const payload=r.request().postDataJSON()
      posted.push(payload)
      if(rejectNext){rejectNext=false;return r.fulfill({status:503,json:{error:'unavailable'}})}
      intervals=payload.intervals
      return r.fulfill({json:{ok:true}})
    }
    return r.fulfill({json:{today,custom:intervals,intervals,schedule:{enabled:true,duration:60,week:Array.from({length:7},()=>[])},appointments:[],pending:[],counts:{}}})
  })
  await page.goto('/admin?section=booking')
  await expect(page.getByRole('button',{name:today,exact:true})).toBeVisible()
  await expect(page.getByText('Рабочее расписание',{exact:true})).toHaveCount(0)
  await expect(page.getByRole('region',{name:'Окна приёма'})).toHaveCount(0)
  await page.getByRole('button',{name:today,exact:true}).click()
  const editor=page.getByRole('region',{name:'Окна приёма'})
  await editor.getByText('Границы шаблона',{exact:true}).click()
  await editor.getByRole('button',{name:'С: 09:00',exact:true}).click()
  const templatePicker=page.getByRole('dialog',{name:'Начало работы',exact:true})
  const templateWheel=templatePicker.getByRole('group',{name:'Время',exact:true})
  await expect(templateWheel.getByRole('button',{name:'09:00',exact:true})).toHaveAttribute('aria-pressed','true')
  await expect.poll(()=>templateWheel.evaluate(el=>{
    const active=el.querySelector('[aria-pressed=true]')?.getBoundingClientRect(), track=el.getBoundingClientRect()
    return active?Math.abs((active.top+active.bottom-track.top-track.bottom)/2):Infinity
  })).toBeLessThan(3)
  await templateWheel.evaluate(el=>{el.scrollTop+=48})
  await expect(templateWheel.getByRole('button',{name:'09:15',exact:true})).toHaveAttribute('aria-pressed','true')
  await templatePicker.getByRole('button',{name:'Готово',exact:true}).click()
  await expect(editor.getByRole('button',{name:'С: 09:15',exact:true})).toBeVisible()
  await editor.getByRole('button',{name:'С: 09:15',exact:true}).click()
  await templateWheel.getByRole('button',{name:'09:00',exact:true}).click()
  await templatePicker.getByRole('button',{name:'Готово',exact:true}).click()
  await editor.getByRole('button',{name:'Открыть все часы'}).click()
  await expect(editor.getByRole('switch',{checked:true})).toHaveCount(9)
  expect(posted).toHaveLength(1)
  rejectNext=true
  await editor.getByRole('switch',{name:'Окно 12:00–13:00',exact:true}).click()
  await expect(page.getByRole('status')).toHaveText('Не удалось сохранить.')
  await expect(editor.getByRole('switch',{name:'Окно 12:00–13:00',exact:true})).toHaveAttribute('aria-checked','true')
  await editor.getByRole('switch',{name:'Окно 12:00–13:00',exact:true}).click()
  await expect(editor.getByRole('switch',{name:'Окно 12:00–13:00',exact:true})).toHaveAttribute('aria-checked','false')
  await editor.getByRole('button',{name:'Изменить 11:00–12:00'}).click()
  const dialog=page.getByRole('dialog',{name:'Изменить окно'})
  await expect(dialog.getByRole('group',{name:'Время',exact:true})).toBeVisible()
  await dialog.getByRole('button',{name:'Изменить длительность'}).click()
  const durationWheel=dialog.getByRole('group',{name:'Длительность',exact:true})
  await expect(dialog.getByRole('group',{name:'Время',exact:true})).toHaveCount(0)
  await durationWheel.getByRole('button',{name:'3 ч',exact:true}).click()
  await dialog.getByRole('button',{name:'Изменить начало'}).click()
  await dialog.getByRole('group',{name:'Время',exact:true}).getByRole('button',{name:'11:45',exact:true}).click()
  await expect(dialog.getByText('11:45–14:45',{exact:true})).toBeVisible()
  await dialog.getByRole('button',{name:'Применить к этому окну'}).click()
  await expect(editor.getByRole('switch',{name:'Окно 11:45–14:45',exact:true})).toHaveAttribute('aria-checked','true')
  await expect(editor.getByRole('switch',{name:'Окно 14:45–15:00',exact:true})).toHaveAttribute('aria-checked','true')
  await expect(editor.getByRole('switch',{name:'Окно 13:00–14:00',exact:true})).toHaveCount(0)
  await expect(editor.getByRole('switch',{name:'Окно 15:00–16:00',exact:true})).toHaveAttribute('aria-checked','true')
  await editor.getByRole('switch',{name:'Окно 14:45–15:00',exact:true}).click()
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(()=>window.innerWidth))
  await expect(page.getByRole('button',{name:'Сохранить день',exact:true})).toHaveCount(0)
  await expect(page.getByText('Сохранено',{exact:true})).toBeVisible()
  expect(posted).toHaveLength(5)
  expect(posted[posted.length-1]).toEqual({action:'day',cabinet:'imanta',date:today,intervals:[
    {start:'09:00',end:'10:00',fixed:true},{start:'10:00',end:'11:00',fixed:true},
    {start:'11:45',end:'14:45',fixed:true},{start:'15:00',end:'16:00',fixed:true},
    {start:'16:00',end:'17:00',fixed:true},{start:'17:00',end:'18:00',fixed:true}]})
  await page.reload()
  await page.getByRole('button',{name:today,exact:true}).click()
  await expect(editor.getByRole('switch',{name:'Окно 11:45–14:45',exact:true})).toHaveAttribute('aria-checked','true')
  await expect(editor.getByRole('switch',{name:'Окно 14:45–15:00',exact:true})).toHaveAttribute('aria-checked','false')
})

test('manual booking keeps date and time aligned and submits edited values',async({page},info)=>{
  if(info.project.name==='mobile-chrome')await page.setViewportSize({width:320,height:680})
  const {addDays,rigaClock}=await import('../../src/lib/booking-model')
  const today=rigaClock().date,next=addDays(today,1)
  const posted:unknown[]=[]
  await page.route('**/api/admin/appointments**',async r=>{
    if(r.request().method()==='POST'){posted.push(r.request().postDataJSON());return r.fulfill({json:{ok:true}})}
    return r.fulfill({json:{today,custom:[],intervals:[],schedule:{enabled:false,duration:60,week:Array.from({length:7},()=>[])},appointments:[],pending:[],counts:{}}})
  })
  await page.goto('/admin?section=booking')
  await page.getByRole('button',{name:'+ Запись',exact:true}).click()
  const form=page.getByRole('form',{name:'Ручная запись'})
  const date=form.getByLabel('Дата',{exact:true})
  const time=form.getByRole('button',{name:'Время: 09:00',exact:true})
  await expect(form).toBeVisible()
  const [a,b]=await Promise.all([form.getByTestId('manual-date-field').boundingBox(),time.boundingBox()])
  expect(a&&b&&Math.abs(a.y-b.y)<2&&Math.abs(a.height-b.height)<2&&Math.abs(a.width-b.width)<7).toBeTruthy()
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(()=>window.innerWidth))
  await date.fill(next)
  await time.click()
  // The chosen date does not change while editing time or duration.
  const timePicker=page.getByRole('dialog',{name:'Время',exact:true})
  await timePicker.getByRole('button',{name:'09:15',exact:true}).click()
  await timePicker.getByRole('button',{name:'Готово',exact:true}).click()
  await expect(date).toHaveValue(next)
  await form.getByRole('button',{name:'Длительность: 1 ч',exact:true}).click()
  const durationPicker=page.getByRole('dialog',{name:'Длительность',exact:true})
  await durationPicker.getByRole('button',{name:'3 ч',exact:true}).click()
  await durationPicker.getByRole('button',{name:'Готово',exact:true}).click()
  await form.getByLabel('Имя',{exact:true}).fill('Тестовый клиент')
  await form.getByLabel('Телефон',{exact:true}).fill('+37120000000')
  await form.getByRole('button',{name:'Сохранить',exact:true}).click()
  await expect(page.getByText('Сохранено',{exact:true})).toBeVisible()
  expect(posted).toEqual([{action:'manual',cabinet:'imanta',date:next,start:'09:15',duration:180,locale:'ru',name:'Тестовый клиент',phone:'+37120000000',note:''}])
})

test('device copy saves to the actual site only for the chosen card and locale', async ({ page, request }, info) => {
  const locale = info.project.name === 'mobile-chrome' ? 'ru' : 'en'
  const updated = `Test device introduction ${locale} ${Date.now()}`
  const endpoint = `/api/admin/devices?device=morpheus8&locale=${locale}`
  const publicPath = `/${locale}/cabinet/center/device/morpheus8`
  expect((await request.get(endpoint)).status()).toBe(401)
  const initial = await (await page.request.get(endpoint)).json()
  const mobile = info.project.name === 'mobile-chrome'
  async function openSection(name: string) {
    if (mobile) await page.getByRole('button', { name: '☰ Меню' }).click()
    await page.getByRole('navigation', { name: 'Разделы управления' }).filter({ visible: true }).getByRole('link', { name, exact: true }).click()
  }

  await page.goto('/admin?section=overview')
  await openSection('Процедуры')
  await expect(page).toHaveURL(/section=procedures$/)
  const editor = page.getByRole('region', { name: 'Карточки аппаратов Liderm' })
  await expect(editor).toBeVisible()
  await editor.getByRole('combobox', { name: 'Язык текста', exact: true }).selectOption(locale)
  await expect(editor.getByLabel('Вводное описание')).toHaveValue(initial.copy.summary)
  await expect(editor.getByLabel('Результат', { exact: true })).not.toHaveValue('')
  await editor.getByLabel('Вводное описание').fill(updated)
  await openSection('Отзывы')
  await expect(editor).toBeHidden()
  await page.goBack()
  await expect(editor.getByLabel('Вводное описание')).toHaveValue(updated)
  await editor.getByRole('button', { name: 'Сохранить текст' }).click()
  await expect(editor.getByRole('status')).toHaveText('Сохранено на сайте.')
  await page.reload()
  await editor.getByRole('combobox', { name: 'Язык текста', exact: true }).selectOption(locale)
  await expect(editor.getByLabel('Вводное описание')).toHaveValue(updated)

  const publicPage = await request.get(publicPath)
  expect(publicPage.ok()).toBe(true)
  expect(await publicPage.text()).toContain(updated)
  expect(await (await request.get('/lv/cabinet/center/device/morpheus8')).text()).not.toContain(updated)
  expect(await (await request.get(`/${locale}/cabinet/center/device/sylfirm-x`)).text()).not.toContain(updated)

  const stale = await page.request.put(endpoint, {
    headers: { Origin: 'http://127.0.0.1:3000' },
    data: initial,
  })
  expect(stale.status()).toBe(409)
  expect((await (await page.request.get(endpoint)).json()).copy.summary).toBe(updated)
  await editor.getByRole('combobox', { name: 'Аппарат', exact: true }).selectOption('sylfirm-x')
  await expect(editor.getByLabel('Вводное описание')).toBeVisible()
  await expect(editor.getByLabel('Результат', { exact: true })).toHaveCount(0)
})
