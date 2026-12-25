import { expect, test } from 'bun:test'
import { ShakeDetector } from '../src/motion'

const sample = (timeStamp: number, x: number, gravity = false) => ({
  timeStamp,
  acceleration: gravity ? null : { x, y: 0, z: 0 },
  accelerationIncludingGravity: { x, y: 9.81, z: 0 },
})

test('shakes require a reversal and only fire once per burst', () => {
  const d = new ShakeDetector()
  expect(d.sample(sample(0, 14))).toBeUndefined()
  expect(d.sample(sample(17, -14))).toBeUndefined()
  expect(d.sample(sample(110, -15))).toBeCloseTo(1)
  expect(d.sample(sample(180, 18))).toBeUndefined()
  expect(d.sample(sample(284, -13))).toBeUndefined()
  expect(d.sample(sample(900, 23))).toBeUndefined()
  expect(d.sample(sample(1000, -24))).toBeCloseTo(1.45)
})
test('slow motion, an isolated impact and stale readings do not trigger', () => {
  const d = new ShakeDetector()
  for (let t = 0; t < 1200; t += 20) expect(d.sample(sample(t, 5 * Math.cos(t / 60)))).toBeUndefined()
  expect(d.sample(sample(1400, 12))).toBeUndefined()
  expect(d.sample(sample(1800, -15))).toBeUndefined()
  expect(d.sample(sample(4500, 16))).toBeUndefined()
})
test('gravity-inclusive data works on devices without linear acceleration', () => {
  const d = new ShakeDetector()
  for (let t = 0; t < 1000; t += 30) expect(d.sample(sample(t, 0, true))).toBeUndefined()
  expect(d.sample(sample(1010, 18, true))).toBeUndefined()
  expect(d.sample(sample(1100, -18, true))).toBeGreaterThan(0.7)
})
