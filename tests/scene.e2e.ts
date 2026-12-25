import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
import { mkdir } from 'node:fs/promises'

const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
const out = process.env.CAPTURES
if (out) await mkdir(out, { recursive: true })
try {
  for (const [width, height] of [
    [1366, 850],
    [390, 844],
    [852, 393],
  ]) {
    const hasTouch = width < 1000
    const page = await browser.newPage({ viewport: { width, height }, isMobile: hasTouch, hasTouch })
    const errors: string[] = []
    page.on('pageerror', (err) => errors.push(err.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
    if (hasTouch)
      await page.addInitScript((granted) => {
        Object.defineProperty(DeviceMotionEvent, 'requestPermission', {
          value: async () => (granted ? 'granted' : 'denied'),
        })
      }, height > width)
    await page.goto(
      process.env.SCENE_URL ?? new URL('../dist/Winter-Express.html', import.meta.url).href,
      { waitUntil: 'networkidle' },
    )
    await page.waitForFunction(() => document.querySelector('canvas')!.width >= innerWidth)
    const shot = async (name: string) =>
      out && page.screenshot({ path: out + '/' + width + '-' + name + '.png' })
    const frame = async () =>
      page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())))
    await frame()
    assert.deepEqual(errors, [])
    assert.equal(await page.locator('#shake').count(), 0)
    await shot('initial')
    const cx = width / 2,
      cy = height / 2
    const status = () => page.locator('#status').textContent()
    const session = await page.context().newCDPSession(page)
    const drag = async (xs: number[]) => {
      // Explicit event times let the gesture work on slow software WebGL devices.
      const start = Date.now() / 1000
      for (const [i, x] of xs.entries()) {
        const timestamp = start + 0.085 * i
        if (hasTouch)
          await session.send('Input.dispatchTouchEvent', {
            type: i ? 'touchMove' : 'touchStart',
            touchPoints: [{ x, y: cy }],
            timestamp,
          })
        else
          await session.send('Input.dispatchMouseEvent', {
            type: i ? 'mouseMoved' : 'mousePressed',
            x,
            y: cy,
            button: 'left',
            buttons: 1,
            clickCount: 1,
            timestamp,
          })
      }
      if (hasTouch)
        await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      else await page.mouse.up()
    }
    if (hasTouch) {
      await page.touchscreen.tap(cx, cy)
      await page.waitForSelector('#motion', { state: 'hidden' })
      await page.evaluate(() => {
        for (const [x, ms] of [
          [15, 100],
          [-15, 200],
        ]) {
          const event = new DeviceMotionEvent('devicemotion', { acceleration: { x, y: 0, z: 0 } })
          Object.defineProperty(event, 'timeStamp', { value: ms })
          window.dispatchEvent(event)
        }
      })
      assert.equal(await status(), height > width ? 'Snow swirling' : '')
      await shot('phone-shake')
    }
    await drag([cx, cx + 90])
    await page.waitForSelector('#hint.used', { state: 'attached' })
    assert.equal(await status(), hasTouch && height > width ? 'Snow swirling' : '')
    await page.waitForTimeout(450)
    await drag([cx, cx + 95, cx - 45])
    assert.equal(await status(), hasTouch && height > width ? 'Train derailed' : 'Snow swirling')
    if (!hasTouch) {
      await page.locator('canvas').focus()
      for (const [i, message] of [
        'Train derailed',
        'Cottages on fire',
        'Cottages torn loose',
        'Villagers airborne',
        'Avalanche',
      ].entries()) {
        await page.waitForTimeout(510)
        for (let f = 0; f < 2; f++) await frame()
        await page.keyboard.press('Space')
        assert.equal(await status(), message)
        await shot('stage-' + (i + 2))
      }
      await page.waitForTimeout(3850)
      for (let i = 0; i < 15; i++) await frame()
      await shot('buried')
      await page.locator('#restore').click()
      assert.equal(await status(), 'Village restored')
      await shot('restored')
    }
    await page.locator('#sound').click()
    assert.equal(await page.locator('#sound').getAttribute('aria-pressed'), 'true')
    await page.locator('#sound').click()
    assert.equal(await page.locator('#sound').getAttribute('aria-pressed'), 'false')
    assert.deepEqual(errors, [])
    await page.close()
    console.log('Passed', width, height)
  }
} finally {
  await browser.close()
}
