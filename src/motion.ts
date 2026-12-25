type Vector = { x: number; y: number; z: number }

function read(a: DeviceMotionEventAcceleration | null): Vector | null {
  if (!a || (a.x == null && a.y == null && a.z == null)) return null
  return { x: a.x ?? 0, y: a.y ?? 0, z: a.z ?? 0 }
}

// Look for opposite acceleration peaks, rejecting a single bump or slow rotation.
export class ShakeDetector {
  private gravity: Vector | null = null
  private last = -Infinity
  private peak?: Vector
  private since = 0
  private cooldown = 0
  sample(
    event: Pick<DeviceMotionEvent, 'acceleration' | 'accelerationIncludingGravity' | 'timeStamp'>,
  ) {
    const now = event.timeStamp,
      dt = now - this.last
    this.last = now
    if (dt > 500 || dt < 0) {
      this.gravity = null
      this.peak = undefined
    }
    let a = read(event.acceleration)
    if (!a) {
      const raw = read(event.accelerationIncludingGravity)
      if (!raw) return
      if (!this.gravity) {
        this.gravity = raw
        return
      }
      const g = this.gravity
      const blend = 1 - Math.exp(-dt / 330)
      g.x += (raw.x - g.x) * blend
      g.y += (raw.y - g.y) * blend
      g.z += (raw.z - g.z) * blend
      a = { x: raw.x - g.x, y: raw.y - g.y, z: raw.z - g.z }
    }
    const length = Math.hypot(a.x, a.y, a.z)
    if (now < this.cooldown || length < 8.5 || !Number.isFinite(length)) return
    const peak = this.peak
    if (peak && now - this.since < 350) {
      const previous = Math.hypot(peak.x, peak.y, peak.z)
      const alignment = (a.x * peak.x + a.y * peak.y + a.z * peak.z) / (previous * length)
      if (now - this.since >= 36 && alignment < -0.32) {
        this.cooldown = now + 585
        this.peak = undefined
        return Math.min(1.45, (length + previous) / 29)
      }
      if (previous >= length) return
    }
    this.peak = a
    this.since = now
  }
}

export function phoneShake(shake: (strength: number) => void) {
  if (!window.isSecureContext || !window.DeviceMotionEvent || !navigator.maxTouchPoints) return
  const motion = window.DeviceMotionEvent as typeof DeviceMotionEvent & {
    requestPermission?: () => Promise<PermissionState>
  }
  const prompt = document.querySelector<HTMLElement>('#motion')!
  const detector = new ShakeDetector()
  function listen() {
    prompt.hidden = true
    window.addEventListener('devicemotion', (event) => {
      if (document.hidden) return
      const strength = detector.sample(event)
      if (strength) shake(strength)
    })
  }
  if (!motion.requestPermission) {
    listen()
    return
  }
  // Request motion access only on an intentional tap, never during a drag.
  const canvas = document.querySelector('canvas')!
  prompt.hidden = false
  let tap = false,
    x = 0,
    y = 0
  canvas.addEventListener('pointerdown', (e) => {
    tap = e.isPrimary && e.pointerType === 'touch'
    x = e.clientX
    y = e.clientY
  })
  canvas.addEventListener('pointermove', (e) => {
    if (Math.hypot(e.clientX - x, e.clientY - y) > 8) tap = false
  })
  canvas.addEventListener('click', async () => {
    if (!tap || prompt.hidden) return
    prompt.hidden = true
    try {
      if ((await motion.requestPermission!()) === 'granted') listen()
    } catch {
      /* Drag gestures remain available without motion access. */
    }
  })
}
