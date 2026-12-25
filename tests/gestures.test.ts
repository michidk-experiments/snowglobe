import { test, expect } from 'bun:test'
import { DragShake, Disaster, stages } from '../src/gestures'

test('quick reversals register across scales and directions', () => {
  for (const [x, y, scale] of [
    [85, 0, 120],
    [0, 60, 55],
    [-40, 40, 90],
  ]) {
    const gesture = new DragShake()
    gesture.start(0, 0, 0)
    expect(gesture.move(x, y, 117, scale)).toBeUndefined()
    expect(gesture.move(0, 0, 202, scale)).toBeGreaterThan(0.6)
    expect(gesture.move(x, y, 287, scale)).toBeUndefined()
    expect(gesture.move(0, 0, 350, scale)).toBeUndefined()
  }
})
test('slow turns, jitter and separate swipes leave the village intact', () => {
  const gesture = new DragShake()
  gesture.start(0, 0, 0)
  for (let i = 1; i <= 200; i++)
    expect(gesture.move(100 - Math.abs(100 - i), i % 4, 20 * i, 80)).toBeUndefined()
  gesture.start(0, 0, 4200)
  expect(gesture.move(250, 10, 4300, 80)).toBeUndefined()
  gesture.start(250, 10, 4400)
  expect(gesture.move(0, 0, 4500, 80)).toBeUndefined()
})
test('each shake escalates once and restoration clears every timer', () => {
  const d = new Disaster()
  for (let i = 1; i < stages.length; i++) {
    expect(d.shake(i)).toBe(true)
    expect(d.shake(i + 0.1)).toBe(false)
    expect(d.stage).toBe(stages[i])
  }
  d.shake(8)
  expect(d.stage).toBe('avalanche')
  expect(d.age('fire', 8)).toBe(5)
  d.reset()
  expect(d.stage).toBe('peaceful')
  expect(d.age('fire', 10)).toBe(-Infinity)
})
