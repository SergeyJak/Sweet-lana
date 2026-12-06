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

test('day hours can be opened in one tap, paused and moved without shifting neighboring windows',async({page},info)=>{
  if(info.project.name==='mobile-chrome')await page.setViewportSize({width:320,height:680})
  const {rigaClock}=await import('../../src/lib/booking-model')
  const today=rigaClock().date
  const posted:unknown[]=[]
  await page.route('**/api/admin/appointments**',async r=>{
    if(r.request().method()==='POST'){
      posted.push(r.request().postDataJSON())
      return r.fulfill({json:{ok:true}})
    }
    return r.fulfill({json:{today,custom:[],intervals:[],schedule:{enabled:true,duration:60,week:Array.from({length:7},()=>[])},appointments:[],pending:[],counts:{}}})
  })
  await page.goto('/admin?section=booking')
  await expect(page.getByRole('button',{name:today,exact:true})).toBeVisible()
  await page.getByText('Выставить часы дня',{exact:true}).click()
  const editor=page.getByRole('region',{name:'Окна приёма'})
  await editor.getByRole('button',{name:'Открыть все часы'}).click()
  await expect(editor.getByRole('switch',{checked:true})).toHaveCount(9)
  await editor.getByRole('switch',{name:'Окно 12:00–13:00',exact:true}).click()
  await expect(editor.getByRole('switch',{name:'Окно 12:00–13:00',exact:true})).toHaveAttribute('aria-checked','false')
  await editor.getByRole('button',{name:'Изменить 11:00–12:00'}).click()
  const dialog=page.getByRole('dialog',{name:'Изменить окно'})
  await dialog.getByLabel('Длительность этого приёма').selectOption('180')
  await dialog.getByLabel('Другое начало').selectOption('705')
  await dialog.getByRole('button',{name:'Применить к этому окну'}).click()
  await expect(editor.getByRole('switch',{name:'Окно 11:45–14:45',exact:true})).toHaveAttribute('aria-checked','true')
  await expect(editor.getByRole('switch',{name:'Окно 14:45–15:00',exact:true})).toHaveAttribute('aria-checked','true')
  await expect(editor.getByRole('switch',{name:'Окно 13:00–14:00',exact:true})).toHaveCount(0)
  await expect(editor.getByRole('switch',{name:'Окно 15:00–16:00',exact:true})).toHaveAttribute('aria-checked','true')
  await editor.getByRole('switch',{name:'Окно 14:45–15:00',exact:true}).click()
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(()=>window.innerWidth))
  await page.getByRole('button',{name:'Сохранить день',exact:true}).click()
  await expect(page.getByText('Сохранено',{exact:true})).toBeVisible()
  expect(posted).toEqual([{action:'day',cabinet:'imanta',date:today,intervals:[
    {start:'09:00',end:'10:00',fixed:true},{start:'10:00',end:'11:00',fixed:true},
    {start:'11:45',end:'14:45',fixed:true},{start:'15:00',end:'16:00',fixed:true},
    {start:'16:00',end:'17:00',fixed:true},{start:'17:00',end:'18:00',fixed:true}]}])
})
