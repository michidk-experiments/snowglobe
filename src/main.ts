import './style.css'
import * as T from 'three'
import { group } from './model'
import { village } from './village'
import { glass, pedestal } from './globe'
import { railway } from './train'
import { villageEffects } from './disaster'
import { DragShake, Disaster, type Stage } from './gestures'
import { phoneShake } from './motion'
import { Snowfall } from './physics'
import { soundscape } from './sound'
import { explosion } from './explosion'
import { blizzard } from './weather'

const canvas = document.querySelector('canvas')!
const scene = new T.Scene()
const camera = new T.OrthographicCamera(-4, 4, 4, -4, 0.1, 65)
camera.position.z = 16
if (!canvas.getContext('webgl2', { alpha: true, antialias: true })) {
  document.querySelector<HTMLElement>('#error')!.hidden = false
  throw Error('WebGL 2 unavailable')
}
const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFShadowMap
const globe = group(scene)
const world = group(globe, 0, -1.55)
pedestal(world)
glass(world)
const buildings = group(world)
const { terrain, cottages } = village(buildings)
const effects = villageEffects(world, terrain, cottages)
const state = new Disaster()
const gesture = new DragShake()
const train = railway(world)
const mobile = matchMedia('(pointer:coarse)').matches
const weather = blizzard(world, mobile)
const blast = explosion(world)
const engine = new T.Vector3()
const lamps = terrain.children
  .filter((child): child is T.PointLight => child instanceof T.PointLight)
  .map((light) => ({ light, power: light.intensity }))
const ambient = new T.HemisphereLight(0xc3deff, 0x8795cb, 1.18)
scene.add(ambient)
const moon = new T.DirectionalLight(0xfff2e7, 1.85)
moon.position.set(-5, 9, 4)
moon.castShadow = true
moon.shadow.mapSize.set(768, 768)
Object.assign(moon.shadow.camera, { left: -3.8, right: 3.8, top: 3.8, bottom: -3.8, near: 1, far: 22 })
moon.shadow.normalBias = 0.015
moon.shadow.bias = -0.0002
moon.shadow.radius = 3
scene.add(moon)
const rim = new T.DirectionalLight(0x8dbbff, 2.45)
rim.position.set(3, 5, -4)
scene.add(rim)
const front = new T.DirectionalLight(0xffe6ca, 0.86)
front.position.set(1, 1, 6)
scene.add(front)

const shadow = new T.Mesh(
  new T.PlaneGeometry(8, 1.6),
  new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec2 vUv;
    void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 vUv;
    void main(){vec2 p=vUv*2.-1.; float r=length(p);
      gl_FragColor=vec4(.008,.025,.077,(1.-smoothstep(.48,.74,r))*.61+(1.-smoothstep(.40,1.,r))*.35);}`,
  }),
)
shadow.position.set(0, -2.523, -4)
shadow.renderOrder = -15
scene.add(shadow)

const flakes = new Snowfall(mobile ? 2400 : 3800, effects.height)
const particles = new T.BufferGeometry()
const position = new T.BufferAttribute(flakes.position, 3).setUsage(T.DynamicDrawUsage)
particles.setAttribute('position', position)
particles.setAttribute('size', new T.BufferAttribute(flakes.size, 1))
const material = new T.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  uniforms: { scale: { value: 1 } },
  vertexShader: `
    attribute float size;uniform float scale; varying float alpha;
    void main(){
      vec4 p=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*p;
      gl_PointSize=max(2.,size*scale*1.18);
      alpha=clamp(.73+(p.z+16.)*.13,.19,.96);
    }`,
  fragmentShader: `
    varying float alpha;
    void main(){
      float r=length(gl_PointCoord-.5)*2.;
      gl_FragColor=vec4(.93,.985,1.,(1.-smoothstep(.29,1.,r))*alpha);
    }`,
})
const points = new T.Points(particles, material)
points.renderOrder = 5
points.frustumCulled = false
world.add(points)

const clamp = T.MathUtils.clamp
let scale = 1
function fit() {
  const { clientWidth: w, clientHeight: h } = canvas
  const portrait = w <= h
  const short = h <= 600 && !portrait
  scale = Math.min(w / (portrait ? 6.48 : 7.02), h / (short ? 6.61 : portrait ? 8.23 : 7.73))
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2, Math.sqrt(2350000 / (w * h))))
  renderer.setSize(w, h, false)
  const offset = (short ? 0 : portrait && w / h < 0.7 ? 0.028 : 0.039) * h
  // Put the snow horizon just behind the base at any portrait aspect ratio.
  const backgroundHeight = Math.max(h * 1.14, (w * 2250) / 1152)
  const backgroundY = clamp(
    h * 0.5 - offset + 2.52 * scale - 0.708 * backgroundHeight,
    h - backgroundHeight,
    0,
  )
  canvas.parentElement!.style.setProperty('--horizon', backgroundY + 'px')
  canvas.parentElement!.style.setProperty('--forest', backgroundHeight + 'px')
  camera.left = -w / (2 * scale)
  camera.right = -camera.left
  camera.top = (h * 0.5 - offset) / scale
  camera.bottom = (-h * 0.5 - offset) / scale
  camera.updateProjectionMatrix()
  material.uniforms.scale.value = scale * renderer.getPixelRatio()
}
fit()
window.addEventListener('resize', fit)
let yaw = 0,
  tilt = 0.155,
  angularSpeed = 0,
  shakeTime = 0,
  pointer: number | null = null
let x = 0,
  y = 0,
  lastMove = 0
const hint = document.querySelector<HTMLElement>('#hint')!
const audio = soundscape()
const restore = document.querySelector<HTMLButtonElement>('#restore')!
const status = document.querySelector<HTMLElement>('#status')!
const messages: Record<Stage, string> = {
  peaceful: 'Village restored',
  snowfall: 'Snow swirling',
  derailed: 'Train derailed',
  fire: 'Cottages on fire',
  loose: 'Cottages torn loose',
  airborne: 'Villagers airborne',
  avalanche: 'Avalanche',
}
function report() {
  status.textContent = messages[state.stage]
  restore.hidden = state.count < 2
}
let amplitude = 1
let shakenDrag = false
function shake(strength = 1) {
  if (!state.shake(time)) return
  report()
  hint.classList.add('used')
  amplitude = strength * (1 + 0.045 * state.count)
  shakeTime = 0.94
  flakes.stir(0, 0, true, amplitude)
  if (state.count >= 2) {
    // Use the last rendered position. The burst hangs in the air as the toy tumbles away.
    const target =
      state.stage === 'derailed' ? engine : effects.blastOrigin(state.stage === 'loose' ? 2 : 0)
    blast.burst(time, target)
  }
  audio.shake(state.count)
}
canvas.onpointerdown = (e) => {
  if (pointer !== null || e.button !== 0) return
  canvas.setPointerCapture(e.pointerId)
  pointer = e.pointerId
  x = e.clientX
  y = e.clientY
  lastMove = e.timeStamp
  gesture.start(x, y, lastMove)
  shakenDrag = false
  angularSpeed = 0
}
canvas.onpointermove = (e) => {
  if (pointer !== e.pointerId) return
  const dx = ((e.clientX - x) / scale) * 0.537,
    dy = ((e.clientY - y) / scale) * 0.36
  const dt = Math.max(0.009, (e.timeStamp - lastMove) / 1000)
  const strength = gesture.move(e.clientX, e.clientY, e.timeStamp, scale)
  if (strength) {
    shakenDrag = true
    shake(strength)
  }
  angularSpeed = shakenDrag ? 0 : clamp(0.4 * angularSpeed + (0.6 * dx) / dt, -4, 4)
  yaw += dx
  tilt = clamp(tilt + dy, -0.09, 0.61)
  if (Math.abs(dx) + Math.abs(dy) > 0.006) {
    hint.classList.add('used')
  }
  x = e.clientX
  y = e.clientY
  lastMove = e.timeStamp
}
canvas.onlostpointercapture = (e) => {
  if (pointer === e.pointerId) {
    pointer = null
    if (e.timeStamp - lastMove > 95) angularSpeed = 0
  }
}
canvas.onkeydown = (e) => {
  if (e.code === 'Space') {
    if (e.repeat) return
    shake()
    e.preventDefault()
    return
  }
  if (!e.key.startsWith('Arrow')) return
  e.preventDefault()
  const dx = e.key === 'ArrowRight' ? 0.2 : e.key === 'ArrowLeft' ? -0.2 : 0
  const dy = e.key === 'ArrowDown' ? 0.09 : e.key === 'ArrowUp' ? -0.09 : 0
  yaw += dx
  tilt = clamp(tilt + dy, -0.09, 0.61)
}
restore.onclick = () => {
  state.reset()
  time = 0
  yaw = angularSpeed = shakeTime = 0
  lastTilt = tilt = 0.155
  world.rotation.y = 0
  effects.update(time, state, 0)
  flakes.reset()
  particles.getAttribute('size').needsUpdate = true
  report()
  hint.classList.remove('used')
  canvas.focus({ preventScroll: true })
}
phoneShake(shake)
const sound = document.getElementById('sound')!
function label(button: HTMLElement, active: boolean, text: string) {
  button.title = text
  button.setAttribute('aria-label', text)
  button.setAttribute('aria-pressed', String(active))
}
sound.onclick = () => {
  const active = audio.toggle()
  label(sound, active, active ? 'Turn sound off' : 'Turn sound on')
}
const full = document.getElementById('full')!
full.hidden = !document.fullscreenEnabled
full.onclick = () =>
  document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()
document.onfullscreenchange = () =>
  label(
    full,
    !!document.fullscreenElement,
    document.fullscreenElement ? 'Exit fullscreen' : 'Enter fullscreen',
  )
let lastTilt = tilt,
  previous = performance.now(),
  time = 0
function animate(now: number) {
  const elapsed = Math.max(0, (now - previous) / 1000)
  const dt = Math.min(0.1, elapsed)
  previous = now
  time += Math.min(0.25, elapsed)
  if (pointer === null) {
    yaw += angularSpeed * dt
    angularSpeed *= Math.exp(-dt * 3.67)
    tilt = T.MathUtils.damp(tilt, 0.155, 2.72, dt)
  }
  shakeTime = Math.max(0, shakeTime - dt)
  const shake = amplitude * shakeTime ** 1.5 * Math.sin(shakeTime * 32)
  const turn = yaw - world.rotation.y
  const incline = tilt - lastTilt
  lastTilt = tilt
  if (Math.abs(turn) + Math.abs(incline) > 0.0001) flakes.stir(turn, incline)
  globe.rotation.set(tilt + 0.046 * shake, 0, 0.108 * shake)
  globe.position.set(0.194 * shake, 0.118 * Math.abs(shake), 0)
  world.rotation.y = yaw
  shadow.scale.setScalar(1 - 0.17 * Math.abs(shake))
  const pixelScale = material.uniforms.scale.value
  const storm = weather(time, state, dt, pixelScale, flakes.currentSpin)
  moon.intensity = 1.85 - storm * 0.68
  ambient.intensity = 1.18 - storm * 0.32
  const outage = T.MathUtils.smoothstep(state.age('derailed', time), 0, 0.55)
  for (const { light, power } of lamps) light.intensity = power * (1 - outage)
  effects.update(time, state, shake)
  blast.update(time, pixelScale, state.count >= 2)
  const steps = Math.max(1, Math.ceil(dt * 100))
  for (let i = 0; i < steps; i++) flakes.step(dt / steps, tilt - 0.155, yaw)
  position.needsUpdate = true
  const { phase, boiler } = train(time, state.age('derailed', time), shake)
  engine.copy(boiler)
  audio.update(phase + yaw, state.count)
  renderer.render(scene, camera)

  requestAnimationFrame(animate)
}
requestAnimationFrame(animate)
