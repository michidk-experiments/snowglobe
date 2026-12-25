export const radius = 3.04
export const center = 1.55
const wall = radius - 0.046
const floor = 0.056

export class Snowfall {
  readonly position: Float32Array
  readonly velocity: Float32Array
  readonly size: Float32Array
  private readonly resting: Uint8Array
  private storm = 0
  private spin = 0
  private time = 0
  constructor(
    readonly count: number,
    private readonly surface: (x: number, z: number) => number = () => 0,
  ) {
    this.position = new Float32Array(count * 3)
    this.velocity = new Float32Array(count * 3)
    this.size = new Float32Array(count)
    this.resting = new Uint8Array(count)
    this.reset()
  }

  reset() {
    this.resting.fill(0)
    this.velocity.fill(0)
    this.storm = this.spin = this.time = 0
    const count = this.count
    for (let i = 0; i < count; i++) {
      const j = i * 3
      this.size[i] = 0.018 + 0.044 * Math.random() ** 2
      const resting = i >= count * 0.68
      let x, y, z
      do {
        x = (Math.random() - 0.5) * wall * 2
        y = floor + Math.random() * (wall + center - floor)
        z = (Math.random() - 0.5) * wall * 2
      } while (
        x * x + (y - center) ** 2 + z * z >= wall * wall ||
        y < this.height(i, x, z) ||
        (resting && x * x + z * z > wall * wall - (center - floor) ** 2)
      )
      this.position.set([x, y, z], j)
      this.velocity[j + 1] = -0.13
      if (resting) this.settle(i)
    }
  }

  private height(i: number, x: number, z: number) {
    return Math.max(floor, this.surface(x, z) + this.size[i] * 0.32)
  }

  private settle(i: number) {
    const j = i * 3,
      p = this.position
    p[j + 1] = this.height(i, p[j], p[j + 2])
    this.velocity.fill(0, j, j + 3)
    this.resting[i] = 1
  }

  get currentSpin() {
    return this.spin
  }

  stir(dx: number, dy: number, shake = false, strength = 1) {
    const turn = Math.hypot(dx, dy)
    this.storm = Math.min(1.5, this.storm + (shake ? strength : 0.1 * turn))
    // Water lags behind a turn. A level turn adds no vertical impulse.
    this.spin = Math.max(-1, Math.min(1, this.spin - dx * 0.54))
    if (!shake && dy === 0) return
    const v = this.velocity
    for (let i = 0; i < this.count; i++) {
      const settled = this.resting[i]
      if (settled && !shake) continue
      this.resting[i] = 0
      const j = i * 3
      const x = this.position[j],
        y = this.position[j + 1],
        z = this.position[j + 2]
      if (!shake) {
        v[j + 1] += dy * z
        v[j + 2] -= dy * (y - center)
        continue
      }
      // A shake scours the snow bed. Suspended grains get a smaller,
      // multidirectional kick so repeated shakes don't pack the ceiling.
      const lift = settled
        ? 3.6 + Math.random() * 4.3
        : (Math.random() - 0.5) * 4.2 + (center - y) * 0.85
      const spread = strength * (1.4 + Math.random() * 2.2)
      const angle = Math.random() * Math.PI * 2
      v[j] = v[j] * 0.42 + Math.cos(angle) * spread - x * 0.38
      v[j + 1] = Math.min(9, v[j + 1] * 0.42 + lift * strength)
      v[j + 2] = v[j + 2] * 0.42 + Math.sin(angle) * spread - z * 0.38
    }
  }

  step(dt: number, tilt = 0, yaw = 0) {
    this.time += dt
    this.storm *= Math.exp(-dt * 0.82)
    this.spin *= Math.exp(-dt * 0.93)
    const p = this.position,
      v = this.velocity
    const down = Math.cos(tilt),
      across = Math.sin(tilt)
    const gx = -across * Math.sin(yaw),
      gz = across * Math.cos(yaw)
    const t = this.time
    const eddy = 0.035 + this.storm * 0.57
    const wallDrag = 1 - Math.exp(-12 * dt)
    for (let i = 0; i < this.count; i++) {
      if (this.resting[i]) continue
      const j = i * 3
      const x0 = p[j],
        y0 = p[j + 1],
        z0 = p[j + 2]
      const weight = (this.size[i] - 0.018) / 0.044
      // Drag towards the local water velocity plus a size-dependent sinking speed.
      const sink = 0.115 + 0.256 * weight
      const response = 1 - Math.exp(-dt * (3.35 - 1.6 * weight))
      const flutter = Math.sin(t * (2 + weight) + i * 13)
      const flowX = Math.sin(1.74 * z0 + 0.83 * t) + Math.cos(1.54 * y0 - 0.9 * t)
      const flowY = Math.cos(1.84 * x0 + 0.64 * t) + Math.sin(1.62 * z0 - 0.98 * t)
      const flowZ = Math.sin(2.21 * y0 + t) - Math.cos(1.5 * x0 + 0.7 * t)
      // Each component of the flow depends only on the other two axes.
      // Nearby flakes travel in eddies together while the shake dissipates.
      v[j] += (flowX * eddy + this.spin * z0 + 0.078 * flutter + sink * gx - v[j]) * response
      v[j + 1] += (flowY * eddy - sink * down - v[j + 1]) * response
      v[j + 2] +=
        (flowZ * eddy - this.spin * x0 + 0.056 * Math.cos(i * 13 + t * 2) + sink * gz - v[j + 2]) *
        response
      // Near the curved wall, divert the outward current back into the water.
      const h = y0 - center
      const distance2 = x0 * x0 + h * h + z0 * z0
      if (distance2 > (wall - 0.38) ** 2) {
        const outward = Math.max(0, x0 * v[j] + h * v[j + 1] + z0 * v[j + 2])
        const proximity = 1 - (wall - Math.sqrt(distance2)) / 0.38
        const redirect = ((outward + this.storm * 1.8) * proximity * wallDrag) / distance2
        v[j] -= x0 * redirect
        v[j + 1] -= h * redirect
        v[j + 2] -= z0 * redirect
      }
      let x = x0 + v[j] * dt,
        y = y0 + v[j + 1] * dt - center,
        z = z0 + v[j + 2] * dt
      const d2 = x * x + y * y + z * z
      if (d2 > wall * wall) {
        const scale = wall / Math.sqrt(d2)
        x *= scale
        y *= scale
        z *= scale
        const impact = (1.18 * Math.max(0, x * v[j] + y * v[j + 1] + z * v[j + 2])) / (wall * wall)
        v[j] -= x * impact
        v[j + 1] -= y * impact
        v[j + 2] -= z * impact
      }
      y += center
      let ground = this.height(i, x, z)
      if (y < ground && ground > y0 + 0.032) {
        // Slide along the unobstructed axis at a roof edge or branch.
        if (this.height(i, x, z0) <= y0) {
          z = z0
          v[j + 2] = 0
        } else if (this.height(i, x0, z) <= y0) {
          x = x0
          v[j] = 0
        } else {
          x = x0
          z = z0
          v[j] = v[j + 2] = 0
        }
        ground = this.height(i, x, z)
      }
      if (y < ground) {
        y = ground
        if (v[j + 1] < -0.69 || this.storm > 0.46) {
          v[j + 1] = Math.abs(v[j + 1]) * 0.19
          v[j] *= 0.58
          v[j + 2] *= 0.58
        } else {
          p[j] = x
          p[j + 2] = z
          this.settle(i)
          continue
        }
      }
      p[j] = x
      p[j + 1] = y
      p[j + 2] = z
    }
  }
}
