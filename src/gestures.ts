type Sample = { x: number; y: number; time: number }

// Look for a stroke followed by a fast return along roughly the same line.
// Measure displacement over time, independent of the pointer sampling rate.
export class DragShake {
  private history: Sample[] = []
  private cooldown = 0
  start(x: number, y: number, time: number) {
    this.history = [{ x, y, time }]
  }
  move(x: number, y: number, time: number, scale: number) {
    const points = this.history
    const distance = Math.max(24, Math.min(56, scale * 0.48))
    while (points.length && time - points[0].time > 380) points.shift()
    if (time >= this.cooldown) {
      for (let i = points.length - 1; i > 0; i--) {
        const peak = points[i],
          rx = x - peak.x,
          ry = y - peak.y
        const backward = Math.hypot(rx, ry)
        if (backward < distance) continue
        for (let j = i - 1; j >= 0; j--) {
          const from = points[j],
            dx = peak.x - from.x,
            dy = peak.y - from.y
          const forward = Math.hypot(dx, dy)
          if (forward < distance || dx * rx + dy * ry > -0.76 * forward * backward) continue
          const speed = Math.min(
            forward / Math.max(32, peak.time - from.time),
            backward / Math.max(32, time - peak.time),
          )
          if (speed < distance / 190) continue
          this.start(x, y, time)
          this.cooldown = time + 440
          return Math.min(1.38, 0.68 + (speed * 35) / distance)
        }
      }
    }
    const last = points.at(-1)
    if (!last || Math.hypot(x - last.x, y - last.y) > 2) points.push({ x, y, time })
  }
}

export const stages = [
  'peaceful',
  'snowfall',
  'derailed',
  'fire',
  'loose',
  'airborne',
  'avalanche',
] as const
export type Stage = (typeof stages)[number]

export class Disaster {
  private started = new Map<Stage, number>()
  last = -Infinity
  count = 0
  get stage() {
    return stages[this.count]
  }
  age(stage: Stage, now: number) {
    return now - (this.started.get(stage) ?? Infinity)
  }
  shake(now: number) {
    if (now - this.last < 0.36) return false
    this.last = now
    if (this.count < stages.length - 1) {
      this.count++
      this.started.set(this.stage, now)
    }
    return true
  }
  reset() {
    this.started.clear()
    this.count = 0
    this.last = -Infinity
  }
}
