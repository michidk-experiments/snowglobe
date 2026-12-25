import * as T from 'three'
import { ball, box, cyl, bake, group, glow, snow, iron, bulb, lit, random, tau, mesh } from './model'
import { steamTexture } from './train'
import { snowSurface } from './surface'
import type { Disaster } from './gestures'

const clamp = (t: number) => Math.max(0, Math.min(1, t))
const smooth = (t: number) => T.MathUtils.smoothstep(t, 0, 1)

// Layer a bright core and cooler edges on each flickering tongue of fire.
function fire(parent: T.Object3D, smoke: T.Texture) {
  const root = group(parent)
  const flamePaint = new T.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    vertexShader: `
      uniform float time;
      varying float h;
      void main(){
        h=uv.y;
        vec3 p=position;
        float phase=17.*modelMatrix[3].x+11.*modelMatrix[3].z+time*8.;
        p.x+=h*(.76*sin(phase-6.*h)+.27*sin(2.4*phase-h*4.));
        p.z+=h*.47*cos(phase-5.*h);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      varying float h;
      void main(){
        vec3 col=mix(vec3(1.,.98,.59),vec3(1.,.51,.018),smoothstep(.05,.52,h));
        gl_FragColor=vec4(mix(col,vec3(1.,.075,.008),smoothstep(.38,1.,h)),1.);
      }`,
  })
  const geometry = new T.LatheGeometry(
    [
      [0, 0],
      [0.59, 0.05],
      [1, 0.18],
      [0.91, 0.37],
      [0.72, 0.52],
      [0.53, 0.61],
      [0.36, 0.74],
      [0.21, 0.88],
      [0, 1],
    ].map(([r, y]) => new T.Vector2(r, y)),
    9,
  )
  const flames = Array.from({ length: 13 }, (_, i) => {
    const a = i * 2.4
    return mesh(
      root,
      geometry,
      flamePaint,
      0.34 * Math.cos(a),
      -0.38 - 0.3 * Math.abs(Math.cos(a)),
      0.52 * Math.sin(a),
    )
  })
  const haze = glow(root, 0, 0.15, 0.78, 2.28, 1, 0xff5306)
  const light = new T.PointLight(0xff4907, 0, 2.65, 1.4)
  root.add(light)
  light.position.set(0, 0.35, 0.29)
  const puffs = Array.from({ length: 9 }, () => {
    const s = new T.Sprite(new T.SpriteMaterial({ map: smoke, depthWrite: false, color: 0x2b2530 }))
    root.add(s)
    return s
  })
  const sparks = Array.from({ length: 10 }, () =>
    ball(root, flamePaint, 0, 0, 0, 0.013, 0.043, 0.013, 6),
  )
  return (pos: T.Vector3, age: number, scale: number) => {
    root.position.copy(pos)
    root.visible = age > 0
    if (!root.visible) return
    flamePaint.uniforms.time.value = age
    const fade = smooth(age / 0.56)
    root.scale.setScalar(scale * fade)
    light.intensity = fade * (2.73 + 0.46 * Math.sin(age * 15) + 0.43 * Math.cos(age * 26))
    haze.material.opacity = 0.86 + 0.15 * Math.sin(age * 16)
    for (const [i, f] of flames.entries()) {
      const wave = age * 9 + i * 12
      const r = 0.155 + 0.045 * Math.sin(wave)
      f.scale.set(r, 1.21 + 0.22 * Math.sin(wave) + 0.21 * Math.cos(i + age * 7), r)
      f.rotation.z = Math.sin(wave * 0.6) * 0.19 - 0.11
      f.rotation.x = Math.cos(wave) * 0.13
    }
    for (const [i, s] of puffs.entries()) {
      const t = (age * 0.49 + i / puffs.length) % 1
      // Firelight catches the base of rolling soot plumes.
      s.material.color.setRGB(
        0.026 + 0.26 * (1 - t) ** 4,
        0.021 + 0.068 * (1 - t) ** 3,
        0.025 + 0.016 * (1 - t) ** 2,
      )
      s.position.set(
        t * (0.14 + 0.37 * Math.sin(i * 12 + age * 1.4)),
        0.48 + t * 1.58,
        0.04 + t * 0.19 * Math.cos(i),
      )
      s.scale.setScalar(0.74 + t * 1.14)
      s.material.rotation = age * 0.32 + i
      s.material.opacity = 0.74 * Math.sin(Math.PI * t)
    }
    for (const [i, s] of sparks.entries()) {
      const t = (age * 1.13 + i / sparks.length) % 1
      s.position.set(
        0.5 * Math.cos(i * 13 + t) + 0.28 * t,
        0.04 + t * 1.46,
        0.57 * Math.sin(i * 17 + t),
      )
      s.scale.set(0.016, 0.052, 0.016).multiplyScalar(1 - t * 0.84)
    }
  }
}

// The body swings under two fixed grips. Each sleeve follows its own
// shoulder and mitten so the hands stay on the sill as the building tips.
function villager(parent: T.Object3D, coat: number, scarf: number) {
  const part = group(parent)
  const body = group(part)
  const face = 0xffbf89
  cyl(body, coat, 0, -0.015, 0, 0.101, 0.193, 0.074, 10)
  ball(body, face, 0, 0.133, 0, 0.101, 0.105, 0.094)
  ball(body, 0x431f25, 0, 0.105, 0.091, 0.022, 0.028, 0.009)
  for (const d of [-1, 1]) {
    ball(body, snow, 0.037 * d, 0.144, 0.086, 0.025, 0.025, 0.013)
    ball(body, iron, 0.037 * d, 0.149, 0.098, 0.013)
    box(body, iron, 0.038 * d, 0.175, 0.09, 0.047, 0.012, 0.014).rotation.z = -d * 0.35
  }
  cyl(body, scarf, 0, 0.06, 0, 0.103, 0.045)
  box(body, scarf, 0.051, -0.002, 0.092, 0.04, 0.121, 0.019).rotation.z = 0.22
  ball(body, coat, 0, 0.215, 0, 0.109, 0.094, 0.108)
  cyl(body, snow, 0, 0.198, 0, 0.113, 0.031)
  ball(body, snow, 0, 0.316, 0, 0.037)
  bake(body)
  const limbs = [-1, 1].map((side) => {
    const leg = group(body, 0.044 * side, -0.096)
    cyl(leg, iron, 0, -0.066, 0, 0.034, 0.132)
    ball(leg, iron, 0, -0.138, 0.022, 0.043, 0.037, 0.067)
    bake(leg)
    const hand = ball(part, scarf, 0, 0, 0, 0.043)
    const sleeve = cyl(part, coat, 0, 0, 0, 0.035, 1, 0.031, 8)
    return { side, leg, hand, sleeve }
  })
  const shoulder = new T.Vector3(),
    axis = new T.Vector3(),
    up = new T.Vector3(0, 1, 0)
  function pose(clock: number, gripping: boolean, panic: number) {
    const sway = Math.sin(clock * 6) * 0.33 * panic
    body.rotation.z = gripping ? sway : 0
    body.position.set(
      gripping ? 0.25 * Math.sin(sway) : 0,
      gripping ? -0.25 * Math.cos(sway) : 0,
      gripping ? 0.14 : 0,
    )
    body.updateMatrix()
    for (const { side, leg, hand, sleeve } of limbs) {
      const kick = Math.sin(clock * 15 + side * 1.6) * panic
      leg.rotation.set(0.74 * kick, 0, side * (0.29 + 0.26 * kick))
      shoulder.set(0.067 * side, 0.039, 0).applyMatrix4(body.matrix)
      const slips = side === 1 && Math.sin(clock * 4.8) > 0.54 && panic > 0.7
      if (gripping && !slips) hand.position.set(side * 0.096, 0, 0)
      else hand.position.copy(shoulder).add(axis.set(0.154 * side, 0.09 + 0.105 * kick, 0.024))
      axis.subVectors(hand.position, shoulder)
      sleeve.position.lerpVectors(shoulder, hand.position, 0.5)
      sleeve.scale.y = axis.length()
      sleeve.quaternion.setFromUnitVectors(up, axis.normalize())
    }
  }
  return { part, pose, body }
}

// Each baked cottage shares its original materials with the train and
// clock tower. Switch only its own windows, string lights and halo batch.
function housePower(house: T.Group) {
  const dark = new T.MeshBasicMaterial({ color: 0x101727 })
  const windows: T.Mesh[] = [],
    decor: T.Mesh[] = []
  house.traverse((object) => {
    if (!(object instanceof T.Mesh)) return
    if (object.material === lit) windows.push(object)
    if (object.material === bulb || object.geometry.isInstancedBufferGeometry) decor.push(object)
  })
  return (age: number) => {
    const on = age < 0.12 || (age > 0.24 && age < 0.34)
    for (const w of windows) w.material = on ? lit : dark
    for (const bulb of decor) bulb.visible = on
  }
}

function snowBanks(parent: T.Object3D) {
  const drifts = group(parent)
  // The dome tapers to zero at the wooden rim, with wind-blown ridges
  // across the top. Only the upper half can grow above the village floor.
  const blanket = new T.SphereGeometry(1, 128, 42, 0, tau, 0, Math.PI / 2)
  const vertices = blanket.getAttribute('position')
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i) * 2.555,
      z = vertices.getZ(i) * 2.555
    const r = Math.hypot(x, z)
    const ridges =
      0.121 * Math.sin(x * 5 + z * 2) + 0.087 * Math.sin(z * 7 - x) + 0.068 * Math.cos(x * 3 - z * 4)
    const crest = 0.18 * Math.sin(x * 1.7 - z * 0.6)
    const y = (1.34 + crest + ridges) * Math.pow(Math.max(0, 1 - (r / 2.555) ** 9), 0.43)
    vertices.setXYZ(i, x, y, z)
  }
  blanket.computeVertexNormals()
  mesh(drifts, blanket, snow)
  bake(drifts)
  drifts.visible = false
  const height = snowSurface(drifts, 5.6)
  const spray = Array.from({ length: 54 }, (_, i) => {
    const a = i * 2.4
    const radius = 1.84 + random() * 0.51
    return {
      part: ball(parent, snow, 0, 0, 0, 0.16),
      a,
      radius,
      delay: random() * 0.76,
      speed: 1 + random(),
      size: 0.08 + random() * 0.2,
    }
  })
  return {
    height: (x: number, z: number) => (drifts.visible ? height(x, z) * drifts.scale.y : 0),
    update(age: number) {
      drifts.visible = age > 0
      drifts.scale.y = smooth(age / 2.1)
      for (const { part, a, radius, delay, speed, size } of spray) {
        const t = clamp((age - delay) / 1.46)
        part.visible = t > 0 && t < 1
        if (!part.visible) continue
        const r = radius * (0.54 + 0.46 * t)
        const y = 1.38 + speed * t * 3.1 * (1 - t) - 0.76 * t
        part.position.set(Math.sin(a) * r, y, Math.cos(a) * r)
        part.scale.setScalar(size * Math.sin(t * Math.PI) ** 0.45)
      }
    },
  }
}

export function villageEffects(parent: T.Object3D, terrain: T.Group, cottages: T.Group[]) {
  const ground = snowSurface(terrain)
  const smoke = steamTexture()
  const houses = cottages.map((part, i) => ({
    part,
    home: part.position.clone(),
    yaw: part.rotation.y,
    scale: part.scale.x,
    power: housePower(part),
    roof: snowSurface(part),
    burn: fire(parent, smoke),
    dest: new T.Vector3(
      ...[
        [1.04, 0.42, 0.81],
        [0.57, 0.41, -1.34],
        [-1.13, 0.37, -1.04],
      ][i],
    ),
    anchor: new T.Vector3(),
  }))
  const banks = snowBanks(parent)
  const people = [0xf12828, 0x098897, 0xeb9108, 0x58329e, 0x1f6bca, 0xbc154e, 0x008456, 0xe24b21].map(
    (c, i) => ({
      ...villager(parent, c, i % 2 ? 0xffbe22 : 0x132c58),
      sill: new T.Vector3(
        ...[
          [0, 1.14, 0.65],
          [-0.353, 0.41, 0.65],
          [0.353, 0.41, 0.65],
        ][i % 3],
      ),
      orientation: new T.Quaternion(),
      start: new T.Vector3(),
      flying: false,
      home: Math.floor(i / 3),
      angle: [-0.28, 0.14, 0.53, 1.22, 2.22, 3.37, 4.35, 5.25][i],
    }),
  )
  const landing = new T.Vector3()
  let loose = false
  return {
    blastOrigin(index: number) {
      return houses[index].anchor
    },
    height(x: number, z: number) {
      let h = Math.max(ground(x, z), banks.height(x, z))
      for (const { home, scale, yaw, roof } of houses) {
        if (loose) break
        const dx = (x - home.x) / scale,
          dz = (z - home.z) / scale
        if (dx * dx + dz * dz > 1.3) continue
        const y = roof(dx * Math.cos(yaw) - dz * Math.sin(yaw), dx * Math.sin(yaw) + dz * Math.cos(yaw))
        if (y > 0) h = Math.max(h, home.y + y * scale)
      }
      return h
    },
    update(time: number, state: Disaster, kick: number) {
      const shakeAge = time - state.last
      const avalanche = Math.min(state.age('avalanche', time), state.age('airborne', time) - 1.61)
      banks.update(avalanche)
      loose = state.age('loose', time) >= 0
      for (const [i, { part, home, yaw, scale, dest, burn, anchor }] of houses.entries()) {
        houses[i].power(state.age('derailed', time) - 0.085 * i)
        const t = Math.max(0, state.age('loose', time) - i * 0.147)
        const u = clamp(t / 1.05)
        const side = i === 1 ? 1 : -1
        const jump = 4 * u * (1 - u)
        const bounce =
          t > 1.05 ? 0.27 * Math.abs(Math.sin((t - 1.05) * 12)) * Math.exp(-(t - 1.05) * 4) : 0
        const toss = loose ? Math.abs(kick) * 0.41 : 0
        part.position.lerpVectors(home, dest, smooth(u))
        part.position.y += jump * (0.82 + 0.13 * i) + bounce + toss
        part.rotation.set(
          0.22 * u + 0.14 * jump,
          yaw + side * (u * 0.63 + jump * 0.35),
          side * (0.54 * u + jump * 0.43) + kick * (loose ? 0.22 : 0.052),
          'YXZ',
        )
        part.updateMatrix()
        anchor.set(0, 1.67, 0).applyMatrix4(part.matrix)
        burn(
          anchor,
          Math.max(0, state.age('fire', time) - i * 0.48),
          scale * (1 - 0.59 * jump) * (1 - 0.27 * smooth(avalanche / 2)),
        )
      }
      for (const [i, person] of people.entries()) {
        const { part, angle, home, start, pose, body, sill, orientation } = person
        const house = houses[home].part
        const clinging = state.age('derailed', time) - i * 0.075
        const launch = state.age('airborne', time) - 0.105 * i
        part.visible = clinging >= 0
        if (!part.visible) {
          person.flying = false
          continue
        }
        const panic = state.count >= 3 ? 1 : 0.64
        const clock = time + 1.43 * i
        if (!person.flying) {
          part.position.copy(sill).applyMatrix4(house.matrix)
          part.quaternion.copy(house.quaternion)
          part.scale.setScalar(house.scale.x * smooth(clinging / 0.22))
          pose(clock, true, panic)
          if (launch < 0) continue
          start
            .copy(body.position)
            .multiplyScalar(house.scale.x)
            .applyQuaternion(house.quaternion)
            .add(part.position)
          orientation.copy(house.quaternion)
          person.flying = true
        }
        const t = clamp(launch / 1.49)
        const arc = 4 * t * (1 - t)
        const radius = 2.34
        landing.set(Math.sin(angle) * radius, 0.351, Math.cos(angle) * radius)
        part.position.lerpVectors(start, landing, t)
        const fall = Math.max(0, launch - 1.49)
        part.position.y +=
          arc * (2.11 + 0.13 * (i % 3)) + 0.16 * Math.abs(Math.sin(fall * 13)) * Math.exp(-4 * fall)
        part.position.y -= 1.55
        part.position.clampLength(0, 2.63)
        part.position.y += 1.55
        part.scale.setScalar(T.MathUtils.lerp(house.scale.x, 1, t))
        part.rotation.set(t * tau, angle + t * tau, (i % 2 ? 1 : -1) * (t * tau + 0.27 * t))
        part.quaternion.slerp(orientation, 1 - smooth(t / 0.22))
        pose(clock, false, 1 - 0.66 * smooth(fall))
        if (t === 1 && shakeAge < 0.8) part.rotation.z += 0.28 * kick
      }
    },
  }
}
