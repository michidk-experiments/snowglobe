import { expect, test } from 'bun:test'
import { Snowfall, center, radius } from '../src/physics'

test('flakes stay inside the sphere through a shake and repeated direction changes', () => {
  const snow = new Snowfall(500)
  snow.stir(0, 0, true)
  const p = snow.position
  let farthest = 0,
    lowest = Infinity
  for (let frame = 0; frame < 900; frame++) {
    if (frame % 43 === 0) snow.stir(Math.sin(frame) * 0.6, Math.cos(frame) * 0.4)
    snow.step(1 / 45)
    for (let i = 0; i < p.length; i += 3) {
      farthest = Math.max(farthest, Math.hypot(p[i], p[i + 1] - center, p[i + 2]))
      lowest = Math.min(lowest, p[i + 1])
    }
  }
  expect(farthest).toBeLessThan(radius)
  expect(lowest).toBeGreaterThan(0)
})

test('shaking lifts settled flakes and drag slows their ascent before they settle again', () => {
  const snow = new Snowfall(4)
  const index = (snow.count - 1) * 3 + 1
  const ground = snow.position[index]
  snow.stir(0, 0, true)
  const speed = snow.velocity[index]
  for (let i = 0; i < 20; i++) snow.step(1 / 60)
  expect(snow.position[index]).toBeGreaterThan(ground + 0.3)
  expect(snow.velocity[index]).toBeLessThan(speed)
  for (let i = 0; i < 4000; i++) snow.step(1 / 60)
  expect(snow.position[index]).toBeCloseTo(ground)
})

test('flakes collect on scenery until disturbed instead of reappearing overhead', () => {
  const snow = new Snowfall(100, () => 0.83)
  for (let i = 0; i < 3200; i++) snow.step(1 / 50)
  const settled = snow.position.slice()
  for (let i = 0; i < snow.count; i++) {
    expect(settled[i * 3 + 1]).toBeCloseTo(0.83 + snow.size[i] * 0.32)
  }
  for (let i = 0; i < 100; i++) snow.step(1 / 50)
  expect(snow.position).toEqual(settled)
  snow.stir(0.35, 0.25, true)
  snow.step(0.01)
  expect(snow.position[1]).toBeGreaterThan(settled[1])
})
test('larger flakes sink faster', () => {
  const snow = new Snowfall(2)
  snow.position.set([0, 2, 0, 0, 2, 0])
  snow.size.set([0.013, 0.056])
  for (let i = 0; i < 150; i++) snow.step(0.01)
  expect(snow.position[1] - snow.position[4]).toBeGreaterThan(0.16)
})

test('turning stirs a current without launching flakes off the ground', () => {
  const snow = new Snowfall(100)
  const grounded = snow.position.slice(-30)
  const initial = snow.velocity.slice()
  for (let i = 0; i < 50; i++) snow.stir(0.02, 0)
  expect(snow.velocity).toEqual(initial)
  expect(snow.currentSpin).toBeCloseTo(-0.54)
  for (let i = 0; i < 300; i++) snow.step(0.01)
  expect(snow.position.slice(-30)).toEqual(grounded)
  expect(Math.abs(snow.currentSpin)).toBeLessThan(0.05)
})

test('repeated hard shakes leave room between the snow and the glass', () => {
  const snow = new Snowfall(1000)
  for (let round = 0; round < 6; round++) {
    snow.stir(0, 0, true, 1.65)
    for (let frame = 0; frame < 60; frame++) snow.step(0.01)
    let nearGlass = 0,
      airborne = 0
    const p = snow.position
    for (let j = 0; j < p.length; j += 3) {
      if (Math.hypot(p[j], p[j + 1] - center, p[j + 2]) > radius - 0.1) nearGlass++
      if (p[j + 1] > 0.3) airborne++
    }
    expect(nearGlass).toBeLessThan(200)
    expect(airborne).toBeGreaterThan(600)
  }
})
