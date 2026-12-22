import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import { mkdirSync, readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { load, prepare } from './data.mjs'
const site = load().site
const input = JSON.parse(readFileSync('campus.json', 'utf8').replace(/^\uFEFF/, ''))
const first = site.places[0],
  sample = input.places[0]
assert.throws(() => prepare({ ...input, places: [sample, sample] }, {}), /重复地点/)
assert.throws(() => prepare({ ...input, tours: [{ ids: ['invalid#'] }] }, {}), /路线/)
assert.throws(() => prepare(input, { [sample.id]: { name: sample.name + ' xxx' } }), /不一致/)
assert.throws(() => prepare({ ...input, places: [{ ...sample, x: -1 }] }, {}), /超出范围/)
assert.throws(
  () => prepare({ ...input, sources: [{ label: 'bad', url: 'file:///private' }] }, {}),
  /公开网页/,
)
assert.throws(
  () => prepare(input, { [sample.id]: { name: sample.name, file: '../secret.png', scope: '地点实景' } }),
  /媒体文件/,
)
mkdirSync('test-output', { recursive: true })
const remote = process.argv[2]
if (remote) assert(['http:', 'https:'].includes(new URL(remote).protocol))
const url = remote || pathToFileURL('dist/index.html').href
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const errors = []
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'reduce',
    offline: !remote,
  })
  page.setDefaultTimeout(14000)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (r) => {
    if (!remote && /^https?:/.test(r.url())) errors.push(r.url())
  })
  const click = (s) => page.locator(s).first().click()
  const shot = async (name) => {
    await page.waitForTimeout(350)
    await page.screenshot({ path: 'test-output/' + name + '.png' })
  }
  const response = await page.goto(url, { timeout: 45000 })
  if (remote) assert.equal(response.status(), 200, '访问失败 ' + response.status())
  assert.ok((await page.title()).includes(site.name))
  await page.waitForSelector('#loader', { state: 'hidden' })
  assert.equal(await page.locator('.pin').count(), site.places.length)
  await shot('overview')
  await click('#openAlbum')
  assert.equal(await page.locator('.photo-tile').count(), site.places.length)
  await page.locator('.photo-tile img').evaluateAll((imgs) => Promise.all(imgs.map((i) => i.decode())))
  await shot('album')
  await click('[data-photo="' + first.id + '"]')
  await click('#showPlace')
  assert.equal(await page.innerText('.lead h2'), first.name)
  await shot('detail')
  await click('#back')
  await click('[data-cat=all]')
  const result = await page.evaluate(async () => {
    const data = {}
    for (const id of [...document.querySelectorAll('#panel [data-id]')].map((b) => b.dataset.id)) {
      const row = document.querySelector('[data-id="' + id + '"]')
      const src = row.querySelector('img').src
      row.click()
      const photo = document.querySelector('#placePhoto')
      const preview = photo.querySelector('img')
      photo.click()
      const modal = document.querySelector('.photo-stage img')
      await modal.decode()
      data[id] = {
        name: document.querySelector('.lead h2').innerText,
        ok: src === preview.src && src === modal.src && modal.dataset.placePhoto === id,
        source: document.querySelector('.credit')?.href || null,
      }
      document.querySelector('.photo-close').click()
      document.querySelector('#back').click()
    }
    return data
  })
  const { records } = load()
  for (const p of site.places)
    assert.deepEqual(result[p.id], { name: p.name, ok: true, source: records[p.id].url || null })
  await click('#home')
  await click('#night')
  await shot('night')
  await click('#day')
  await click('#top')
  await shot('top')
  await click('#mini')
  await page.locator('#modal img').evaluate((i) => i.decode())
  await page.keyboard.press('Escape')
  await click('[data-tab=tours]')
  await click('[data-tour="0"]')
  await click('#play')
  await click('#placePhoto')
  await page.keyboard.press('Escape')
  assert.equal(await page.innerText('#play'), '播放')
  await click('#next')
  assert.equal(
    await page.getAttribute('#placePhoto img', 'data-place-photo'),
    site.tours[0].ids[1] || site.tours[0].ids[0],
  )
  await click('[data-tab=monitor]')
  await shot('monitor')
  await click('#home')
  await page.setViewportSize({ width: 390, height: 844 })
  await click('#reopen')
  await page.fill('#search', first.name)
  await click('[data-id="' + first.id + '"]')
  await shot('mobile')
  await click('#placePhoto')
  await page.locator('.photo-stage img').evaluate((i) => i.decode())
  await shot('mobile-photo')
  const original = await page.locator('.photo-stage img').getAttribute('src')
  const png = await page.locator('.photo-stage').screenshot()
  await page.setInputFiles('#photoFile', { name: 'test.png', mimeType: 'image/png', buffer: png })
  await page.waitForSelector('#resetPhoto')
  assert.notEqual(await page.locator('.photo-stage img').getAttribute('src'), original)
  await click('#resetPhoto')
  await page.waitForSelector('#resetPhoto', { state: 'detached' })
  assert.equal(await page.locator('.photo-stage img').getAttribute('src'), original)
  assert.deepEqual(errors, [])
  console.log(
    'PASS',
    site.places.length,
    '地点、相册、来源、漫游、监测、平面图、日夜与移动端',
    remote ? '在线' : '离线',
  )
} finally {
  await browser.close()
}
