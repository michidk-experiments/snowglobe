import { expect, test } from 'bun:test'
import { Mesh, BoxGeometry, Group } from 'three'
import { snowSurface } from '../src/surface'

test('village height uses the highest triangle at a given location', () => {
  const group = new Group()
  for (const height of [2, 0.5]) {
    const geometry = new BoxGeometry(1, height, 1).toNonIndexed()
    geometry.translate(0.75, height / 2, -0.5)
    group.add(new Mesh(geometry))
  }
  const height = snowSurface(group)
  expect(height(0.85, -0.56)).toBeCloseTo(2)
  expect(height(0, 0)).toEqual(0)
  expect(height(-2.2, -0.5)).toEqual(0)
})
