import * as T from 'three'
import {
  ball,
  bake,
  beam,
  box,
  bulb,
  cyl,
  glow,
  gold,
  group,
  iron,
  lit,
  mesh,
  random,
  snow,
  tau,
} from './model'

const mahogany = 0x6a2a19,
  ivory = 0xffdda2,
  slate = 0x1c3855,
  red = 0xd32224
const vec = (x: number, y: number, z: number) => new T.Vector3(x, y, z)

function light(parent: T.Object3D, x: number, y: number, z: number, power: number, range: number) {
  const l = new T.PointLight(0xff9435, power, range, 1.7)
  parent.add(l)
  l.position.set(x, y, z)
}

function star(root: T.Object3D, y: number) {
  const shape = new T.Shape()
  for (let i = 0; i < 10; i++) {
    const a = (i * tau) / 10,
      r = i % 2 ? 0.103 : 0.23
    shape[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r)
  }
  shape.closePath()
  const geo = new T.ExtrudeGeometry(shape, {
    depth: 0.027,
    bevelSize: 0.014,
    bevelThickness: 0.018,
    bevelSegments: 2,
  })
  mesh(root, geo, lit, 0, y, 0)
  ball(root, bulb, 0, y, 0.045, 0.061, 0.061, 0.025)
  for (const z of [-0.08, 0.08]) glow(root, 0, y, z, 1.35, 0.96, 0xffac2a)
}

function pine(
  scene: T.Object3D,
  x: number,
  y: number,
  z: number,
  h: number,
  w: number,
  festive = false,
) {
  const tree = group(scene, x, y, z)
  cyl(tree, mahogany, 0, h * 0.22, 0, w * 0.102, h * 0.44, w * 0.065, 9)
  const levels = festive ? 8 : 6
  const foliage = festive ? 0x07503c : 0x0d4041
  // Each whorl carries its own layer of draped snow.
  for (let i = 0; i < levels; i++) {
    const f = i / levels,
      r = w * (1 - 0.83 * f),
      base = h * (0.12 + f * 0.79)
    const length = h * (0.31 - 0.105 * f)
    const outer = festive ? 12 : 8,
      count = outer * 3
    const offset = random() * tau
    function skirt(white: boolean) {
      const positions: number[] = [],
        indices: number[] = []
      const sections = white
        ? [
            [0.68, 0.125],
            [0.92, 0.14],
            [0.95, 0.19],
            [0.85, 0.27],
            [0.56, 0.43],
            [0.29, 0.68],
            [0.065, 1.04],
            [0, 1.075],
          ]
        : [
            [0, 0.09],
            [1, 0],
            [0.96, 0.07],
            [0.56, 0.41],
          ]
      for (const [rad, high] of sections) {
        for (let j = 0; j < count; j++) {
          const a = (j * tau) / count + offset,
            scallop = Math.cos(a * outer - offset * outer)
          const bumpy = 0.041 * scallop + 0.07 * Math.sin(a * 5) + 0.035 * Math.cos(9 * a)
          const radius = r * rad * (1 + rad * bumpy)
          const dip = -0.025 * scallop + 0.052 * Math.sin(6 * a) + 0.023 * Math.cos(3 * a)
          const s = positions.length / 3,
            next = j === count - 1 ? s - count + 1 : s + 1
          positions.push(
            Math.sin(a) * radius,
            base + length * (high + dip * rad ** 2),
            Math.cos(a) * radius,
          )
          if (s >= count) indices.push(s - count, next - count, s, next - count, next, s)
        }
      }
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
      geo.setAttribute(
        'uv',
        new T.Float32BufferAttribute(new Float32Array((positions.length / 3) * 2), 2),
      )
      geo.setIndex(indices)
      geo.computeVertexNormals()
      mesh(tree, geo, white ? snow : foliage)
    }
    skirt(false)
    skirt(true)
    if (!festive) continue
    const n = Math.floor(11 + 19 * (1 - f))
    for (let j = 0; j < n; j++) {
      const a = (j * tau) / n + i * 1.3,
        rr = 1.045 * r
      const bx = Math.sin(a) * rr,
        bz = Math.cos(a) * rr,
        by = base + length * (0.025 + 0.055 * Math.sin(a * 4))
      const ornament = j % 4 === 0
      ball(
        tree,
        ornament ? (j % 8 ? gold : red) : bulb,
        bx,
        by,
        bz,
        ornament ? 0.068 - 0.022 * f : 0.026,
        undefined,
        undefined,
        6,
      )
      if (!ornament) glow(tree, bx * 1.023, by, bz * 1.023, 0.417, 0.96, 0xff9a15)
    }
  }
  if (festive) star(tree, h * 1.02)
}

function windowFrame(p: T.Object3D, x: number, y: number, z: number, w: number, h: number) {
  box(p, mahogany, x, y, z, w + 0.09, h + 0.09, 0.052)
  box(p, lit, x, y, z + 0.03, w, h, 0.032)
  box(p, mahogany, x, y, z + 0.056, 0.027, h, 0.028)
  box(p, mahogany, x, y + 0.015, z + 0.056, w, 0.027, 0.028)
  box(p, snow, x, y - h / 2 - 0.022, z + 0.034, w + 0.12, 0.052, 0.11, 0.022)
  glow(p, x, y, z + 0.088, w * 2.7, 0.74)
}

function cottage(parent: T.Object3D, x: number, z: number, yaw: number, paint: number, scale: number) {
  const p = group(parent, x, 0.25, z, yaw)
  p.scale.setScalar(scale)
  const w = 1.16,
    d = 1.04,
    wall = 1.02,
    peak = 1.81
  box(p, paint, 0, wall / 2, 0, w, wall, d)
  const shape = new T.Shape()
  shape.moveTo(-w / 2, wall - 0.005)
  shape.lineTo(0, peak)
  shape.lineTo(w / 2, wall - 0.005)
  mesh(p, new T.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false }), paint, 0, 0, -d / 2)
  for (const sign of [-1, 1]) {
    const panel = group(p, sign * 0.354, 1.337, 0)
    panel.rotation.z = -sign * 0.935
    box(panel, slate, 0, 0, 0, 1.26, 0.12, 1.39, 0.022)
    box(panel, snow, 0, 0.089, 0, 1.29, 0.154, 1.44, 0.075)
    for (let i = 0; i < 10; i++) {
      const xx = -0.55 + i * 0.12
      ball(panel, snow, xx, 0.092, 0.68, 0.095, 0.075 + random() * 0.046, 0.068, 8)
      ball(panel, bulb, xx, -0.042, 0.71, 0.022)
      if (i % 2 === 0) glow(panel, xx, -0.04, 0.74, 0.28, 0.7)
    }
    const side = group(p, (sign * w) / 2, 0, 0, (sign * Math.PI) / 2)
    for (const sx of [-0.26, 0.26]) windowFrame(side, sx, 0.59, 0.008, 0.23, 0.39)
    box(p, mahogany, sign * 0.559, 0.49, 0.53, 0.065, 1.02, 0.08)
    box(p, ivory, sign * 0.565, 0.49, -0.51, 0.055, 1.02, 0.065)
    box(p, mahogany, sign * 0.275, 1, 0.534, 0.57, 0.065, 0.065)
    const gable = group(p, 0, 0, sign * 0.52, sign === 1 ? 0 : Math.PI)
    windowFrame(gable, 0, 1.292, 0.01, 0.237, 0.245)
    for (const xx of [-0.353, 0.353]) windowFrame(gable, xx, 0.59, 0.01, 0.193, 0.31)
    box(gable, mahogany, 0, 0.339, 0.022, 0.283, 0.67, 0.06, 0.02)
    box(gable, lit, 0, 0.504, 0.058, 0.158, 0.185, 0.022)
    ball(gable, gold, 0.095, 0.289, 0.07, 0.02)
    box(gable, snow, 0, 0.072, 0.118, 0.41, 0.13, 0.22, 0.025)
  }
  box(p, mahogany, 0.334, 1.572, -0.27, 0.197, 0.67, 0.235)
  box(p, slate, 0.334, 1.899, -0.27, 0.27, 0.11, 0.292, 0.018)
  box(p, snow, 0.334, 1.973, -0.27, 0.292, 0.09, 0.31, 0.04)
  bake(p)
  return p
}

function clockTower(scene: T.Object3D) {
  const p = group(scene, -0.925, 0.28, -0.228, 0.32)
  p.scale.set(0.98, 0.866, 0.98)
  box(p, 0xf6b064, 0, 0.931, 0, 0.69, 1.97, 0.69, 0.024)
  for (const y of [0.23, 1.4, 1.92]) {
    box(p, mahogany, 0, y, 0, 0.81, 0.11, 0.81, 0.015)
    box(p, snow, 0, y + 0.063, 0, 0.84, 0.07, 0.84, 0.034)
  }
  for (let i = 0; i < 4; i++) {
    const side = group(p, 0, 0, 0, (i * tau) / 4)
    for (const x of [-0.3, 0.3]) box(side, mahogany, x, 1, 0.35, 0.052, 1.95, 0.06)
    windowFrame(side, 0, 0.86, 0.35, 0.247, 0.64)
    for (const [r, c, z] of [
      [0.205, mahogany, 0.355],
      [0.164, lit, 0.383],
    ] as const)
      cyl(side, c, 0, 1.67, z, r, 0.038, r, 32).rotation.x = Math.PI / 2
    for (let i = 0; i < 12; i++)
      ball(
        side,
        mahogany,
        0.14 * Math.sin((i * tau) / 12),
        1.67 + 0.14 * Math.cos((i * tau) / 12),
        0.409,
        0.012,
      )
    const center = vec(0, 1.67, 0.41)
    beam(side, iron, center, vec(0.073, 1.74, 0.41), 0.012)
    beam(side, iron, center, vec(-0.11, 1.72, 0.41), 0.011)
    glow(side, 0, 1.69, 0.418, 0.73, 0.47)
  }
  for (const [r, h, y, c] of [
    [0.68, 0.38, 2.13, slate],
    [0.645, 0.37, 2.205, snow],
    [0.32, 0.16, 2.4, mahogany],
    [0.48, 0.93, 2.92, slate],
    [0.405, 0.85, 3.051, snow],
  ] as const)
    cyl(p, c, 0, y, 0, r, h, h < 0.4 ? 0.29 : 0.022, 4).rotation.y = Math.PI / 4
  cyl(p, gold, 0, 3.48, 0, 0.019, 0.24)
  ball(p, gold, 0, 3.581, 0, 0.068)
}

function lamp(parent: T.Object3D, a: number) {
  const p = group(parent, 1.61 * Math.sin(a), 0.12, 1.61 * Math.cos(a), a)
  cyl(p, iron, 0, 0.295, 0, 0.038, 0.61, 0.023)
  cyl(p, iron, 0, 0.085, 0, 0.082, 0.17, 0.052)
  cyl(p, gold, 0, 0.55, 0, 0.069, 0.093, 0.076)
  cyl(p, lit, 0, 0.691, 0, 0.089, 0.215, 0.119, 6)
  for (let i = 0; i < 6; i++)
    cyl(
      p,
      iron,
      0.1 * Math.sin((i * tau) / 6),
      0.691,
      0.1 * Math.cos((i * tau) / 6),
      0.01,
      0.219,
      0.01,
      6,
    )
  cyl(p, iron, 0, 0.843, 0, 0.163, 0.095, 0.028, 6)
  cyl(p, snow, 0, 0.872, 0, 0.146, 0.094, 0.024, 6)
  ball(p, gold, 0, 0.94, 0, 0.026)
  glow(p, 0, 0.695, 0.12, 1.05, 0.94)
}

export function village(parent: T.Object3D) {
  const p = group(parent)
  ball(p, snow, 0, -0.055, 0, 1.89, 0.489, 1.89, 32)
  for (let i = 0; i < 50; i++) {
    const a = (i * tau) / 50
    ball(
      p,
      snow,
      1.39 * Math.sin(a),
      0.095,
      1.39 * Math.cos(a),
      0.25 + random() * 0.24,
      0.12 + 0.17 * random(),
      0.25 + random() * 0.23,
    )
  }
  clockTower(p)
  const cottages = [
    cottage(parent, 0.89, 0.26, -0.46, 0xad381e, 1),
    cottage(parent, 0.23, -1.092, 2.93, 0x366978, 0.82),
    cottage(parent, -0.794, -1.015, -2.14, 0xbe4728, 0.71),
  ]
  pine(p, 0.007, 0.32, 0.005, 3.43, 0.843, true)
  for (const [x, z, h, w] of [
    [1.37, -0.59, 2.52, 0.518],
    [0.97, -1.08, 2.22, 0.55],
    [-1.42, -0.55, 2.38, 0.57],
    [-1.27, 0.49, 1.94, 0.533],
    [-0.76, 0.81, 1.23, 0.39],
    [1.31, 0.78, 1.18, 0.35],
    [-1.56, 0.08, 1.25, 0.36],
    [0.35, 1.22, 0.73, 0.234],
    [-0.39, -1.52, 1.04, 0.326],
    [1.58, -0.04, 0.93, 0.256],
  ])
    pine(p, x, 0.155, z, h * 0.97, w * 0.94)
  for (const a of [-1.12, -0.33, 0.68, 1.81, 3.17, 4.4]) lamp(p, a)
  for (const offset of [0.02, 1.03, 2.15, 3.61, 4.83]) {
    const angle = (a: number, y: number) => vec(Math.sin(a) * 1.631, y, Math.cos(a) * 1.631)
    for (let i = 0; i < 6; i++) {
      const a = offset + i * 0.106
      const pos = angle(a, 0.286)
      box(p, mahogany, pos.x, 0.286, pos.z, 0.07, 0.363, 0.071)
      ball(p, snow, pos.x, 0.466, pos.z, 0.064, 0.043, 0.066)
      if (i > 0)
        for (const y of [0.277, 0.397]) beam(p, mahogany, angle(a - 0.106, y), angle(a, y), 0.027)
    }
  }
  bake(p)
  light(p, 0.762, 0.911, 1.18, 1.4, 1.78)
  light(p, -0.736, 1.072, 0.45, 1.34, 1.72)
  light(p, -0.27, 0.9, -1.59, 1.1, 1.89)
  light(p, 0.09, 2.27, 0.835, 0.92, 1.89)
  return { cottages, terrain: p }
}
