import * as T from 'three'
import {
  bake,
  ball,
  box,
  bulb,
  cyl,
  glow,
  gold,
  group,
  iron,
  lathe,
  lit,
  mesh,
  random,
  snow,
  tau,
  type Paint,
} from './model'

const red = 0xd51a12,
  green = 0x065648,
  coal = 0x101a2b,
  radius = 2.135
const speed = 0.333

function track(p: T.Object3D) {
  for (const d of [-0.155, 0.155]) {
    const r = radius + d
    lathe(
      p,
      iron,
      [
        [r - 0.024, 0.042],
        [r - 0.024, 0.116],
        [r + 0.024, 0.116],
        [r + 0.024, 0.042],
      ].reverse(),
    )
    lathe(
      p,
      0xb6b8bf,
      [
        [r - 0.025, 0.12],
        [r + 0.025, 0.12],
        [r + 0.025, 0.104],
      ].reverse(),
    )
  }
  for (let i = 0; i < 80; i++) {
    const a = (i * tau) / 80
    box(p, 0x542c26, radius * Math.sin(a), 0.045, radius * Math.cos(a), 0.106, 0.075, 0.49).rotation.y =
      a
  }
  bake(p)
}

function axle(p: T.Object3D, x: number, r: number) {
  const part = group(p, x, 0.119 + r, 0)
  for (const side of [-1, 1]) {
    const disk = (paint: Paint, z: number, size: number, width: number) =>
      (cyl(part, paint, 0, 0, z * side, size, width, size, 12).rotation.x = Math.PI / 2)
    disk(coal, 0.16, r, 0.066)
    disk(gold, 0.195, r * 0.86, 0.011)
    disk(red, 0.203, r * 0.73, 0.013)
    for (let i = 0; i < 3; i++)
      box(part, coal, 0, 0, 0.211 * side, r * 1.41, 0.016, 0.009).rotation.z = (i * Math.PI) / 3
    disk(gold, 0.22, r * 0.254, 0.023)
    ball(part, gold, r * 0.48, 0, 0.23 * side, 0.019)
  }
  bake(part)
  return { part, r }
}

function engine(p: T.Object3D) {
  box(p, red, 0, 0.333, 0, 1.18, 0.107, 0.416, 0.03)
  box(p, gold, 0, 0.387, 0, 1.177, 0.033, 0.426)
  box(p, coal, 0, 0.284, 0, 1.135, 0.045, 0.36)
  const boiler = (c: Paint, x: number, r: number, w: number) =>
    (cyl(p, c, x, 0.54, 0, r, w, r, 32).rotation.z = Math.PI / 2)
  boiler(red, -0.141, 0.186, 0.692)
  for (const x of [-0.46, -0.265, 0.03, 0.175]) boiler(gold, x, 0.197, 0.028)
  boiler(coal, -0.525, 0.202, 0.149)
  boiler(gold, -0.603, 0.164, 0.021)
  boiler(iron, -0.623, 0.136, 0.024)
  boiler(bulb, -0.643, 0.077, 0.034)
  glow(p, -0.691, 0.54, 0, 0.997, 1, 0xffb141)
  glow(p, -0.675, 0.54, 0, 0.334, 1, 0xffeb9e)
  for (const x of [-0.067, 0.109]) {
    cyl(p, gold, x, 0.742, 0, 0.061, 0.118)
    ball(p, gold, x, 0.794, 0, 0.064, 0.053, 0.064)
  }
  cyl(p, coal, -0.398, 0.795, 0, 0.065, 0.223, 0.09)
  cyl(p, coal, -0.398, 0.952, 0, 0.089, 0.129, 0.15)
  cyl(p, gold, -0.398, 0.997, 0, 0.15, 0.046)
  cyl(p, coal, -0.398, 1.036, 0, 0.154, 0.034)
  box(p, red, 0.378, 0.595, 0, 0.413, 0.48, 0.423, 0.034)
  for (const sign of [-1, 1]) {
    box(p, gold, 0.376, 0.687, sign * 0.212, 0.318, 0.237, 0.022, 0.01)
    box(p, lit, 0.376, 0.69, sign * 0.228, 0.265, 0.19, 0.015, 0.007)
    box(p, red, 0.376, 0.69, sign * 0.24, 0.027, 0.206, 0.014)
    box(p, gold, 0.38, 0.467, sign * 0.219, 0.39, 0.021, 0.018)
    glow(p, 0.387, 0.677, sign * 0.252, 0.479, 0.56)
    cyl(p, gold, -0.18, 0.528, sign * 0.202, 0.014, 0.61).rotation.z = Math.PI / 2
  }
  box(p, coal, 0.37, 0.866, 0, 0.53, 0.098, 0.533, 0.048)
  box(p, snow, 0.37, 0.914, 0, 0.498, 0.054, 0.497, 0.026)
  box(p, red, -0.658, 0.265, 0, 0.103, 0.119, 0.474, 0.02)
  for (let i = -3; i <= 3; i++)
    box(p, gold, -0.706, 0.233, i * 0.061, 0.038, 0.18, 0.022).rotation.z = -0.566
  bake(p)
  const lamp = new T.PointLight(0xff9b32, 1.4, 1.59, 1.8)
  lamp.position.set(-0.888, 0.447, 0)
  p.add(lamp)
  return [axle(p, -0.458, 0.102), axle(p, -0.175, 0.131), axle(p, 0.128, 0.131), axle(p, 0.424, 0.131)]
}

function carriage(p: T.Object3D, c: number) {
  box(p, coal, 0, 0.279, 0, 1.112, 0.077, 0.139)
  box(p, gold, 0, 0.331, 0, 0.966, 0.061, 0.427, 0.02)
  box(p, c, 0, 0.522, 0, 0.912, 0.388, 0.411, 0.026)
  for (const sign of [-1, 1]) {
    for (let j = -2; j <= 2; j++) {
      const x = j * 0.166
      box(p, gold, x, 0.562, 0.208 * sign, 0.136, 0.211, 0.024, 0.012)
      box(p, lit, x, 0.562, 0.219 * sign, 0.104, 0.175, 0.028, 0.011)
      box(p, c, x, 0.585, 0.237 * sign, 0.12, 0.014, 0.009)
      glow(p, x, 0.562, 0.233 * sign, 0.372, 0.38)
    }
    box(p, gold, 0, 0.408, 0.206 * sign, 0.904, 0.019, 0.016)
    box(p, lit, 0.459 * sign, 0.56, 0, 0.019, 0.143, 0.17)
  }
  box(p, coal, 0, 0.744, 0, 1.007, 0.105, 0.515, 0.051)
  box(p, snow, 0, 0.796, 0, 0.978, 0.063, 0.49, 0.032)
  bake(p)
  return [axle(p, -0.299, 0.105), axle(p, 0.299, 0.105)]
}

export function steamTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const ctx = canvas.getContext('2d')!
  for (let i = 0; i < 60; i++) {
    const a = random() * tau,
      r = random() * 37,
      x = 64 + Math.sin(a) * r,
      y = 64 + Math.cos(a) * r
    const grad = ctx.createRadialGradient(x, y, 0, x, y, 15 + random() * 15)
    grad.addColorStop(0, '#ffffff8e')
    grad.addColorStop(1, '#ffffff00')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 128, 128)
  }
  return new T.CanvasTexture(canvas)
}

export function railway(parent: T.Object3D) {
  track(group(parent))
  const cars = [0, 1.207, 2.284, 3.361, 4.438].map((distance, i) => {
    const part = group(parent)
    const wheels = i === 0 ? engine(part) : carriage(part, i % 2 ? green : red)
    return { part, wheels, distance }
  })
  const smoke = steamTexture()
  const puffs = Array.from({ length: 32 }, () => {
    const s = new T.Sprite(new T.SpriteMaterial({ map: smoke, depthWrite: false, color: 0xe9f3ff }))
    parent.add(s)
    return s
  })
  const boiler = new T.Vector3()
  return (time: number, crashAge: number, kick: number) => {
    const age = Math.max(0, crashAge)
    const travel = time - age + 0.47 * (1 - Math.exp(-age / 0.47))
    const phase = 0.201 - speed * travel
    for (const [i, { part, wheels, distance }] of cars.entries()) {
      const a = phase + distance / radius
      const t = Math.max(0, age - i * 0.107)
      const u = Math.min(1, t / 0.8)
      const side = i % 2 ? -1 : 1
      const roll = -side * (i === 0 ? 1.21 : 0.81 + 0.097 * i)
      const bounce = Math.max(0, t - 0.8)
      const impact =
        0.78 * 4 * u * (1 - u) + 0.16 * Math.abs(Math.sin(bounce * 14)) * Math.exp(-bounce * 4)
      const lean = roll * u + 0.1 * kick
      // Rotate around the carriage center so the wheels leave the track first.
      const r = radius - 0.035 * side * u - 0.385 * Math.sin(lean)
      part.position.set(r * Math.sin(a), impact + u * 0.296 - 0.04 * Math.abs(kick), r * Math.cos(a))
      part.rotation.set(
        lean,
        a + side * 0.36 * u,
        side * (0.29 * impact + 0.18 * u) + 0.07 * kick,
        'YXZ',
      )
      for (const { part, r } of wheels) part.rotation.z = (travel * speed * radius) / r
    }
    for (const [i, puff] of puffs.entries()) {
      const age = (time * 0.42 + i / puffs.length) % 1
      const a = phase - 0.187 + age * 1.06 + Math.sin(i * 12 + age * 5) * age * 0.068
      const r = radius + 0.031 + 0.085 * Math.cos(i * 44 + age * 4) * age
      puff.position.set(r * Math.sin(a), 1.04 + age * 1.65 + 0.08 * age * Math.sin(i), r * Math.cos(a))
      puff.scale.setScalar(0.151 + age * (0.62 + 0.134 * Math.sin(i * 43)))
      puff.material.rotation = i + age * 2.7
      puff.material.opacity = Math.max(0, 1 - Math.max(0, crashAge) * 1.25) * 0.7 * (1 - age) ** 1.18
    }
    cars[0].part.updateMatrix()
    boiler.set(-0.14, 0.55, 0).applyMatrix4(cars[0].part.matrix)
    return { phase, boiler }
  }
}
