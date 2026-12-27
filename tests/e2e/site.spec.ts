import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  // Exercise our site without contacting maps or tracking services.
  await page.route(/https:\/\/(www\.google\.com\/maps|www\.googletagmanager\.com|connect\.facebook\.net)/,
    route => route.fulfill({ contentType: 'text/html', body: '' }))
})

for (const locale of ['lv', 'ru', 'en']) {
  test(`${locale}: home, locations, gallery and language navigation`, async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', error => errors.push(error.message))
    await page.goto(`/${locale}`)
    await expect(page.getByRole('heading', { level: 1 })).toContainText(locale === 'ru' ? 'Светлана Петрова' : 'Svetlana Petrova')
    await expect(page.locator('a[href="tel:+37126830682"]').first()).toBeVisible()
    await expect(page.locator('a[href="https://www.instagram.com/lanasweetperfect/"]').first()).toBeVisible()
    const broken = await page.evaluate(() => Array.from(document.querySelectorAll<HTMLAnchorElement>('a[href*="#"]'))
      .filter(link => link.origin === location.origin && link.pathname === location.pathname && link.hash.length > 1)
      .filter(link => !document.getElementById(decodeURIComponent(link.hash.slice(1))))
      .map(link => link.getAttribute('href')))
    expect(broken).toEqual([])
    await page.locator(`#cabinets a[href="/${locale}/cabinet/imanta"]`).click()
    await expect(page).toHaveURL(new RegExp(`/${locale}/cabinet/imanta$`))
    await expect(page.locator('a[href*="wa.me/"][href*="text="]').first()).toBeVisible()
    const mapButton = page.getByRole('button', { name: /Ielādēt Google karti|Загрузить карту|Load Google map/ })
    await expect(page.locator('iframe')).toHaveCount(0)
    await mapButton.click()
    await expect(page.locator('iframe')).toHaveCount(1)
    await expect(page.locator('iframe')).toHaveAttribute('src', /Sweet%20Perfect/)
    await page.locator(`main a[href="/${locale}/cabinet/center"]`).last().click()
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(page.locator('iframe')).toHaveCount(0)
    await mapButton.click()
    await expect(page.locator('iframe')).toHaveAttribute('src', /56\.9629133%2C24\.1046806/)
    await page.locator('main a[href="#gallery"]').click()
    await expect(page).toHaveURL(new RegExp(`/${locale}/cabinet/center#gallery$`))
    await expect(page.locator('#cabinet-gallery-heading')).toBeInViewport()
    const mobile = page.locator('header details').last()
    const desktop = page.locator('header details').first()
    const menu = await mobile.locator('summary').isVisible() ? mobile : desktop
    await menu.locator('summary').click()
    await menu.locator(`a[href="/${locale}/cabinet/imanta#gallery"]`).click()
    await expect(page).toHaveURL(new RegExp(`/${locale}/cabinet/imanta#gallery$`))
    await expect(page.locator('#cabinet-gallery-heading')).toBeInViewport()
    if (await mobile.locator('summary').isVisible()) {
      await mobile.locator('summary').click()
      await expect(mobile.locator('a[hreflang="en"]')).toHaveAttribute('href', '/en/cabinet/imanta#gallery')
      await mobile.locator('a[hreflang="en"]').click()
    } else {
      await expect(page.locator('header > div > nav a[hreflang="en"]')).toHaveAttribute('href', '/en/cabinet/imanta#gallery')
      await page.locator('header > div > nav a[hreflang="en"]').click()
    }
    await expect(page).toHaveURL(/\/en\/cabinet\/imanta#gallery$/)
    expect(errors).toEqual([])
  })
}

test('small-screen menu opens the correct cabinet gallery and pages do not overflow', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile-chrome', 'Mobile navigation only')
  await page.goto('/ru')
  const menu = page.locator('header details').last()
  await menu.locator('summary').click()
  await expect(menu).toHaveAttribute('open', '')
  await menu.locator('a[href="/ru/cabinet/center#gallery"]').click()
  await expect(page).toHaveURL(/\/ru\/cabinet\/center#gallery$/)
  for (const path of ['/ru', '/ru/gallery', '/ru/cabinet/imanta', '/ru/cabinet/center']) {
    await page.goto(path)
    const dimensions = await page.evaluate(() => ({
      content: document.documentElement.scrollWidth, viewport: document.documentElement.clientWidth,
    }))
    expect(dimensions.content).toBeLessThanOrEqual(dimensions.viewport + 1)
  }
})

test('root redirect remembers the selected locale', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveURL(/\/lv$/)
  await page.goto('/en')
  await page.goto('/')
  await expect(page).toHaveURL(/\/en$/)
})

test('optional routes remain unavailable without explicit activation', async ({ request }) => {
  for (const path of ['/admin', '/login', '/api/admin/content', '/api/admin/gallery', '/api/admin/gallery-categories']) {
    const response = await request.get(path, { maxRedirects: 0 })
    expect(response.status(), path).toBe(404)
    expect(response.headers()['location']).toBeUndefined()
  }
  for (const path of ['/api/auth/login', '/api/auth/logout', '/api/booking']) {
    expect((await request.post(path, { data: {} })).status(), path).toBe(404)
  }
})

test('public pages allow search and unsupported routes return 404', async ({ page, request }) => {
  const robots = await (await request.get('/robots.txt')).text()
  expect(robots).toContain('Allow: /')
  expect(robots).toContain('Disallow: /admin')
  await page.goto('/en')
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'index, follow')
  expect((await request.get('/en/cabinet/unknown')).status()).toBe(404)
  expect((await request.get('/de')).status()).toBe(404)
})

for (const width of [320, 360, 375, 390, 430]) {
  test(`header controls fit a ${width}px mobile viewport`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile-chrome', 'Mobile layout regression')
    await page.setViewportSize({ width, height: 844 })
    await page.goto('/ru')
    const clipped = await page.locator('header').evaluate(header =>
      Array.from(header.querySelectorAll('a, summary, button'))
        .filter(el => el.checkVisibility())
        .filter(el => { const r = el.getBoundingClientRect(); return r.left < 0 || r.right > innerWidth })
        .map(el => el.textContent?.trim()))
    expect(clipped).toEqual([])
  })
}

test('long Russian cabinet heading stays inside the content on a narrow phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 })
  await page.goto('/ru/cabinet/center')
  const textRight = await page.locator('h1').evaluate(el => {
    const range = document.createRange()
    range.selectNodeContents(el)
    return Math.max(...Array.from(range.getClientRects(), rect => rect.right))
  })
  expect(textRight).toBeLessThanOrEqual(300)
})

test('selecting a mobile menu section closes the panel', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile-chrome', 'Mobile menu regression')
  await page.setViewportSize({ width: 430, height: 932 })
  await page.goto('/ru')
  const menu = page.locator('header details').last().last()
  await menu.locator('summary').click()
  await menu.locator('a[href$="#skincare"]').click()
  await expect(page).toHaveURL(/#skincare$/)
  await expect(menu).not.toHaveAttribute('open', '')
})

test('mobile menu can close with Escape or an outside tap', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile-chrome', 'Mobile interaction')
  await page.goto('/en')
  const menu = page.locator('header details').last()
  await menu.locator('summary').click()
  await page.keyboard.press('Escape')
  await expect(menu).not.toHaveAttribute('open', '')
  await expect(menu.locator('summary')).toBeFocused()
  await menu.locator('summary').click()
  await page.locator('header > div > a').click({ position: { x: 10, y: 10 } })
  await expect(menu).not.toHaveAttribute('open', '')
})

test('landscape menu scrolls above the contact bar and keeps its last link reachable', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile-chrome', 'Phone landscape')
  await page.setViewportSize({ width: 844, height: 390 })
  await page.goto('/en')
  const menu = page.locator('header details').last()
  await menu.locator('summary').click()
  const panel = menu.locator(':scope > div')
  const panelBox = await panel.boundingBox()
  const barBox = await page.locator('nav[aria-label="WhatsApp and Instagram"]').boundingBox()
  expect(panelBox!.y + panelBox!.height).toBeLessThanOrEqual(barBox!.y)
  expect(await panel.evaluate(el => el.scrollHeight > el.clientHeight)).toBe(true)
  await menu.locator('a[href="/en#contact"]').click()
  await expect(page).toHaveURL(/#contact$/)
  await expect(menu).not.toHaveAttribute('open', '')
})

test('header stays visible when navigating to the skincare section', async ({ page }) => {
  await page.goto('/en#skincare')
  await expect.poll(async () => Math.round((await page.locator('header').boundingBox())!.y)).toBe(0)
})

test('contact links fit narrow screens and keep their destinations', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile-chrome')
  for (const locale of ['lv', 'ru', 'en']) {
    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 844 })
      await page.goto(`/${locale}#contact`)
      const card = page.locator('#contact')
      const links = card.locator('a')
      await expect(links).toHaveCount(3)
      await expect(links.nth(0)).toHaveAttribute('href', 'tel:+37126830682')
      await expect(links.nth(1)).toHaveAttribute('href', /wa\.me/)
      await expect(links.nth(2)).toHaveAttribute('href', /instagram\.com/)
      for (const link of await links.all()) {
        const box = await link.boundingBox()
        expect(box).not.toBeNull()
        expect(box!.x).toBeGreaterThanOrEqual(0)
        expect(box!.x + box!.width).toBeLessThanOrEqual(width)
        expect(box!.height).toBeGreaterThanOrEqual(48)
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
      if (locale === 'lv' && width === 390) {
        await page.evaluate(() => document.fonts.ready)
        const screenshot = await card.screenshot({ type: 'jpeg', quality: 80, animations: 'disabled' })
        await testInfo.attach('contact-mobile', { body: screenshot, contentType: 'image/jpeg' })
        console.log('CONTACT_SCREENSHOT_BASE64:' + screenshot.toString('base64') + ':END_CONTACT_SCREENSHOT')
      }
    }
  }
})


test('anonymous analytics has no consent popup or browser identifiers without GA4', async ({page}) => {
  test.skip(Boolean(process.env.NEXT_PUBLIC_GA4_MEASUREMENT_ID), 'Build with no GA4 ID')
  const events: unknown[]=[]
  await page.route('**/api/traffic', async route => {
    if(route.request().method()==='GET') return route.fulfill({json:{enabled:true}})
    events.push(route.request().postDataJSON())
    return route.fulfill({status:204})
  })
  await page.addInitScript(()=>{localStorage.setItem('sweet-lana-traffic-visitor','legacy');localStorage.setItem('sweet-lana-traffic-session','legacy')})
  await page.goto('/lv')
  await expect.poll(()=>page.evaluate(()=>localStorage.getItem('sweet-lana-traffic-visitor'))).toBeNull()
  await expect(page.getByRole('button',{name:'Analītikas iestatījumi'})).toHaveCount(0)
  await expect(page.getByRole('button',{name:'Sīkdatņu iestatījumi'})).toHaveCount(0)
  await expect(page.getByRole('complementary',{name:'Apmeklējumu statistika'})).toHaveCount(0)
  expect(events).toHaveLength(0)
  const link=page.getByRole('link',{name:'WhatsApp',exact:true}).last()
  await link.evaluate(el=>el.addEventListener('click',e=>e.preventDefault()))
  await expect.poll(async()=>{await link.click();return events.length}).toBeGreaterThan(0)
  expect(events[0]).toEqual({page:'/lv',event:'contact',target:'whatsapp'})
  expect(await page.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('sweet-lana-traffic-')))).toEqual([])
})

test('GA4 loads only after consent and stops after withdrawal', async ({page}) => {
  test.skip(!process.env.NEXT_PUBLIC_GA4_MEASUREMENT_ID, 'Build with a test GA4 ID')
  let googleRequests = 0
  await page.route(/googletagmanager\.com|google-analytics\.com/, route => {
    googleRequests++
    return route.fulfill({ contentType: 'application/javascript', body: '' })
  })
  await page.goto('/lv')
  const notice = page.getByRole('region', {name:'Sīkdatņu iestatījumi'})
  await expect(notice).toBeVisible()
  await notice.getByText('Informācija par analītiku un privātumu', {exact:true}).click()
  await expect(notice.getByText(/2 mēneši/)).toBeVisible()
  await notice.getByText('Informācija par analītiku un privātumu', {exact:true}).click()
  await notice.getByRole('button', {name:'Tikai nepieciešamās'}).click()
  await page.reload()
  await expect(notice).toHaveCount(0)
  expect(googleRequests).toBe(0)

  await page.getByRole('button', {name:'Sīkdatņu iestatījumi'}).click()
  await notice.getByRole('button', {name:'Atļaut analītiku'}).click()
  await expect.poll(() => googleRequests).toBe(1)
  const link = page.getByRole('link',{name:'WhatsApp',exact:true}).last()
  await link.evaluate(el => el.addEventListener('click', event => event.preventDefault()))
  await link.click()
  const whatsAppEvents = () => page.evaluate(() => (window.dataLayer ?? []).map(args => Array.from(args))
    .filter(args => args[0] === 'event' && args[1] === 'whatsapp_click'))
  expect(await whatsAppEvents()).toHaveLength(0)
  await page.goto('/lv/cabinet/imanta')
  await expect(page.getByRole('button', {name:'Sīkdatņu iestatījumi'})).toBeVisible()
  await expect(notice).toHaveCount(0)
  expect(await page.locator('#sweet-lana-google-analytics').count()).toBe(0)
  expect(googleRequests).toBe(1)
  expect(await whatsAppEvents()).toHaveLength(0)
  await page.goto('/lv')
  await expect.poll(() => googleRequests).toBe(2)

  await page.getByRole('button', {name:'Sīkdatņu iestatījumi'}).click()
  await notice.getByRole('button', {name:'Tikai nepieciešamās'}).click()
  await link.evaluate(el => el.addEventListener('click', event => event.preventDefault()))
  await link.click()
  expect(await whatsAppEvents()).toHaveLength(0)
  await page.reload()
  await expect(notice).toHaveCount(0)
  expect(googleRequests).toBe(2)
})

test('booking is scoped to the cabinet and submits a pending request',async({page})=>{
  const {rigaClock,addDays}=await import('../../src/lib/booking-model')
  const today=rigaClock().date,day=addDays(today,1),month=day.slice(0,7)
  const submitted:unknown[]=[]
  const gaId = process.env.NEXT_PUBLIC_GA4_MEASUREMENT_ID
  if (gaId) {
    await page.route(/googletagmanager\.com|google-analytics\.com/, route =>
      route.fulfill({ contentType: 'application/javascript', body: '' }))
    await page.addInitScript(() => localStorage.setItem('sweet-perfect-analytics-consent-v1',
      JSON.stringify({choice:'analytics', expires: Date.now() + 60_000})))
  }
  const bookingEvents = () => page.evaluate(() => (window.dataLayer ?? []).map(args => Array.from(args))
    .filter(args => args[0] === 'event' && args[1] === 'booking_request_submitted'))
  let duration=60
  await page.route('**/api/appointments?**',async r=>{
    const q=new URL(r.request().url()).searchParams
    return r.fulfill({json:{enabled:q.get('cabinet')==='imanta',today,last:addDays(today,60),duration,days:q.get('month')===month?{[day]:['10:00']}: {}}})
  })
  await page.route('**/api/appointments',async r=>{
    submitted.push(r.request().postDataJSON())
    if(submitted.length===1){
      duration=90
      return r.fulfill({status:409,json:{error:'duration_changed'}})
    }
    return r.fulfill({status:201,json:{id:'test',status:'pending'}})
  })
  await page.goto('/ru')
  await expect(page.getByRole('button',{name:'Запись',exact:true})).toHaveCount(0)
  await page.goto('/ru/cabinet/center')
  await expect(page.getByRole('button',{name:'Запись',exact:true})).toHaveCount(0)
  await page.goto('/ru/cabinet/imanta')
  const book=page.getByRole('button',{name:'Запись',exact:true})
  await expect(book).toBeVisible()
  await book.click()
  const dialog=page.getByRole('dialog',{name:'Онлайн-запись'})
  if(month!==today.slice(0,7))await dialog.getByRole('button',{name:'Следующий месяц'}).click()
  await expect(dialog.getByRole('button',{name:day,exact:true})).toBeEnabled()
  await dialog.getByRole('button',{name:day,exact:true}).click()
  await dialog.getByRole('button',{name:'10:00',exact:true}).click()
  await dialog.getByLabel('Имя',{exact:true}).fill('Test Client')
  await dialog.getByLabel('Телефон',{exact:true}).fill('+37120000000')
  await dialog.getByRole('checkbox').check()
  await dialog.getByRole('button',{name:'Отправить заявку'}).click()
  await expect(dialog.getByRole('alert')).toContainText('Длительность визита изменилась')
  expect(await bookingEvents()).toHaveLength(0)
  await expect(dialog.getByRole('button',{name:day,exact:true})).toBeEnabled()
  await dialog.getByRole('button',{name:'10:00',exact:true}).click()
  await expect(dialog.getByText('90 мин',{exact:false})).toBeVisible()
  await expect(dialog.getByLabel('Имя',{exact:true})).toHaveValue('Test Client')
  await expect(dialog.getByLabel('Телефон',{exact:true})).toHaveValue('+37120000000')
  await dialog.getByRole('checkbox').check()
  await dialog.getByRole('button',{name:'Отправить заявку'}).click()
  await expect(dialog.getByText('Заявка отправлена.',{exact:false})).toBeVisible()
  expect(submitted).toHaveLength(2)
  expect(submitted[0]).toMatchObject({cabinet:'imanta',date:day,start:'10:00',name:'Test Client',agreed:true,expectedDuration:60})
  expect(submitted[1]).toMatchObject({cabinet:'imanta',date:day,start:'10:00',name:'Test Client',agreed:true,expectedDuration:90})
  expect(await bookingEvents()).toHaveLength(0)
})

for(const locale of ['lv','ru','en']) {
  test(locale+': legal documents are linked and available',async({page})=>{
    await page.goto('/'+locale)
    for(const legal of ['privacy','cookies','terms']) {
      const link=page.locator('footer a[href="/'+locale+'/'+legal+'"]')
      await expect(link).toBeVisible()
      await link.click()
      await expect(page).toHaveURL(new RegExp('/'+locale+'/'+legal+'$'))
      await expect(page.getByRole('heading',{level:1})).toBeVisible()
      await expect(page.locator('article a[href="tel:+37126830682"]')).toBeVisible()
      await page.goto('/'+locale)
    }
  })
}

for (const locale of ['lv','ru','en']) {
  test(locale+': informational guides have working links, metadata and mobile layout',async({page,request})=>{
    await page.addInitScript(()=>localStorage.setItem('sweet-perfect-analytics-consent-v1',JSON.stringify({choice:'essential',expires:Date.now()+60000})))
    await page.goto('/'+locale)
    const slugs=['facial-cleansing','biorevitalization','mesotherapy','polynucleotides','peptides','exosomes']
    for (const slug of slugs) {
      const path='/'+locale+'/guides/'+slug
      const link=page.locator('a[href="'+path+'"]').first()
      await expect(link).toBeVisible()
      await link.click()
      await expect(page).toHaveURL(new RegExp(path+'$'))
      await expect(page.getByRole('heading',{level:1})).toBeVisible()
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href',new RegExp(path+'$'))
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content','index, follow')
      await expect(page.locator('article a[href="https://wa.me/37126830682"]')).toBeVisible()
      await expect(page.locator('article a[href*="/cabinet/"]')).toHaveCount(0)
      for (const language of ['lv','ru','en']) {
        await expect(page.locator('link[rel="alternate"][hreflang="'+language+'"]')).toHaveAttribute('href',new RegExp('/'+language+'/guides/'+slug+'$'))
      }
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(()=>innerWidth)+1)
      await page.goto('/'+locale)
    }
    expect((await request.get('/'+locale+'/guides/unknown')).status()).toBe(404)
    expect((await request.get('/'+locale+'/services/biorevitalization')).status()).toBe(404)
  })
}
