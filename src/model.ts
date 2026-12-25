import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const tau = Math.PI * 2
let seed = 391
export function random() {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}
export function group(parent: T.Object3D, x = 0, y = 0, z = 0, angle = 0) {
  const part = new T.Group()
  part.position.set(x, y, z)
  part.rotation.y = angle
  parent.add(part)
  return part
}
const paints = new Map<number, T.Material>()
export type Paint = T.Material | number
export const gold = new T.MeshPhongMaterial({ color: 0xf0af45, specular: 0xffe6aa, shininess: 24 })
export const snow = new T.MeshPhongMaterial({ color: 0xe0f0ff, specular: 0x282e42, shininess: 12 })
export const lit = new T.MeshBasicMaterial({ color: 0xffca64 })
export const bulb = new T.MeshBasicMaterial({ color: 0xfff9d6 })
export const iron = 0x182338

export function mesh(parent: T.Object3D, geo: T.BufferGeometry, paint: Paint, x = 0, y = 0, z = 0) {
  if (typeof paint === 'number') {
    if (!paints.has(paint))
      paints.set(paint, new T.MeshPhongMaterial({ color: paint, specular: 0x11131b }))
    paint = paints.get(paint)!
  }
  const m = new T.Mesh(geo, paint)
  m.position.set(x, y, z)
  parent.add(m)
  return m
}
export function box(
  p: T.Object3D,
  c: Paint,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  r = 0,
) {
  return mesh(p, r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d), c, x, y, z)
}
export function cyl(
  p: T.Object3D,
  c: Paint,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  top = r,
  sides = 14,
) {
  return mesh(p, new T.CylinderGeometry(top, r, h, sides), c, x, y, z)
}
export function ball(
  p: T.Object3D,
  c: Paint,
  x: number,
  y: number,
  z: number,
  r: number,
  h = r,
  d = r,
  segments = 9,
) {
  const sphere = mesh(p, new T.SphereGeometry(1, segments, Math.max(4, segments / 2)), c, x, y, z)
  sphere.scale.set(r, h, d)
  return sphere
}
export function beam(p: T.Object3D, c: Paint, a: T.Vector3, b: T.Vector3, r: number, end = r) {
  const m = cyl(p, c, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, r, a.distanceTo(b), end, 7)
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize())
  return m
}
export function lathe(p: T.Object3D, c: Paint, points: number[][]) {
  const profile = points.map(([r, y]) => new T.Vector2(r, y))
  return mesh(p, new T.LatheGeometry(profile, 160), c)
}

function haloTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const gfx = c.getContext('2d')!
  const gradient = gfx.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [x, a] of [
    [0, 1],
    [0.08, 0.82],
    [0.2, 0.46],
    [0.38, 0.19],
    [0.65, 0.05],
    [1, 0],
  ])
    gradient.addColorStop(x, `rgba(255,255,255,${a})`)
  gfx.fillStyle = gradient
  gfx.fillRect(0, 0, 128, 128)
  return new T.CanvasTexture(c)
}
const halo = haloTexture()

// Batch all the bulbs on a rigid model as camera-facing quads.
function batchGlows(root: T.Object3D, inv: T.Matrix4) {
  const sources: T.Sprite[] = []
  root.traverse((obj) => {
    if (obj instanceof T.Sprite && obj.material.map === halo) sources.push(obj)
  })
  if (!sources.length) return
  const geo = new T.InstancedBufferGeometry()
  const quad = new T.PlaneGeometry()
  geo.index = quad.index
  geo.attributes = quad.attributes
  const offsets: number[] = [],
    colors: number[] = []
  for (const s of sources) {
    const m = new T.Matrix4().multiplyMatrices(inv, s.matrixWorld)
    const p = new T.Vector3().setFromMatrixPosition(m)
    const c = s.material.color.clone().convertLinearToSRGB()
    offsets.push(p.x, p.y, p.z, m.getMaxScaleOnAxis())
    colors.push(c.r, c.g, c.b, s.material.opacity)
    s.removeFromParent()
  }
  geo.setAttribute('offset', new T.InstancedBufferAttribute(new Float32Array(offsets), 4))
  geo.setAttribute('tint', new T.InstancedBufferAttribute(new Float32Array(colors), 4))
  geo.instanceCount = sources.length
  const material = new T.ShaderMaterial({
    uniforms: { halo: { value: halo } },
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    vertexShader: `
      attribute vec4 offset;
      attribute vec4 tint;
      varying vec4 color;
      varying vec2 tex;
      void main(){
        vec4 p=modelViewMatrix*vec4(offset.xyz,1.);
        p.xy+=position.xy*offset.w;
        gl_Position=projectionMatrix*p;
        color=tint;tex=uv;
      }`,
    fragmentShader: `
      uniform sampler2D halo;
      varying vec4 color;
      varying vec2 tex;
      void main(){gl_FragColor=color*texture2D(halo,tex);}`,
  })
  const batch = mesh(root, geo, material)
  batch.renderOrder = 3
  batch.frustumCulled = false
}
export function glow(
  parent: T.Object3D,
  x: number,
  y: number,
  z: number,
  size: number,
  intensity = 0.65,
  color = 0xff9525,
) {
  const marker = new T.Sprite(
    new T.SpriteMaterial({
      map: halo,
      color,
      opacity: intensity,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  marker.position.set(x, y, z)
  marker.scale.setScalar(size)
  marker.renderOrder = 3
  parent.add(marker)
  return marker
}

// Bake the transforms of a rigid assembly into one draw per finish.
export function bake(root: T.Object3D) {
  root.updateWorldMatrix(true, true)
  const inv = root.matrixWorld.clone().invert()
  batchGlows(root, inv)
  const batches = new Map<T.Material, T.BufferGeometry[]>()
  const originals: T.Mesh[] = []
  root.traverse((m) => {
    if (!(m instanceof T.Mesh) || m.material.transparent) return
    const geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry
    geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, m.matrixWorld))
    if (!batches.has(m.material)) batches.set(m.material, [])
    batches.get(m.material)!.push(geo)
    originals.push(m)
  })
  for (const m of originals) m.removeFromParent()
  for (const [paint, parts] of batches) {
    const m = mesh(root, mergeGeometries(parts), paint)
    m.castShadow = paint !== lit && paint !== bulb && paint !== gold
    m.receiveShadow = true
  }
}
