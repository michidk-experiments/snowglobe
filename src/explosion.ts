import * as T from 'three'
import { glow, group, random, tau } from './model'
import { steamTexture } from './train'

// A short-lived burst at a fixed point in the globe. Each particle travels
// out from the impact before its weight and drag pull it back down.
export function explosion(world: T.Group) {
  const root = group(world)
  const smoke = steamTexture()
  const halo = glow(root, 0, 0, 0, 1, 1, 0xff6820)
  const flash = new T.PointLight(0xff9a32, 0, 3.2, 1.6)
  world.add(flash)
  const cloud = Array.from({ length: 17 }, (_, i) => {
    const puff = new T.Sprite(new T.SpriteMaterial({ map: smoke, depthWrite: false }))
    puff.renderOrder = 2
    root.add(puff)
    const a = i * 2.4
    return {
      puff,
      delta: new T.Vector3(Math.cos(a), Math.sin(a), Math.cos(i * 13))
        .normalize()
        .multiplyScalar(0.32 + 0.53 * random()),
    }
  })
  const geometry = new T.BufferGeometry()
  const rays = new Float32Array(126 * 3)
  for (let i = 0; i < rays.length; i += 3) {
    const a = random() * tau,
      h = random() * 2 - 1,
      r = Math.sqrt(1 - h * h)
    const speed = 1.4 + random() * 3.8
    rays[i] = Math.cos(a) * r * speed
    rays[i + 1] = h * speed + 1.62
    rays[i + 2] = Math.sin(a) * r * speed
  }
  geometry.setAttribute('position', new T.BufferAttribute(rays, 3))
  const material = new T.ShaderMaterial({
    uniforms: { age: { value: 0 }, scale: { value: 1 }, origin: { value: root.position } },
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
    vertexShader: `
      uniform float age, scale;
      uniform vec3 origin;
      varying float alpha;
      void main(){
        float t=age*(.78+.22*sin(position.x*112.));
        vec3 p=position*(1.-exp(-3.1*t))/3.1;
        p.y-=2.84*t*t;
        vec3 location=origin+p;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        gl_PointSize=max(1.,scale*(.024+.044*fract(position.z*46.))*(1.-t));
        alpha=(1.-smoothstep(.35,1.,t))*step(.08,location.y)*(1.-smoothstep(2.82,3.,length(location-vec3(0.,1.55,0.))));
      }`,
    fragmentShader: `
      varying float alpha;
      void main(){
        float r=2.*length(gl_PointCoord-.5);
        gl_FragColor=vec4(1.,.86-r*.55,.27,alpha*(1.-smoothstep(.3,1.,r)));
      }`,
  })
  const sparks = new T.Points(geometry, material)
  sparks.frustumCulled = false
  sparks.renderOrder = 4
  root.add(sparks)
  const hot = new T.Color(0xfff4bc),
    fire = new T.Color(0xff3900),
    ash = new T.Color(0x302938)
  let started = -Infinity
  return {
    burst(time: number, position: T.Vector3) {
      started = time
      root.position.copy(position)
      flash.position.copy(position)
    },
    update(time: number, scale: number, active: boolean) {
      if (!active) started = -Infinity
      const t = time - started
      root.visible = t < 1.6
      flash.intensity = 15 * Math.exp(-t * 5)
      if (!root.visible) return
      material.uniforms.age.value = t
      material.uniforms.scale.value = scale
      halo.scale.setScalar(2.9 + t * 1.4)
      halo.material.opacity = Math.exp(-t * 4)
      sparks.visible = t < 1.2
      for (const [i, { puff, delta }] of cloud.entries()) {
        const age = t * (0.87 + 0.2 * Math.cos(i))
        puff.position.copy(delta).multiplyScalar(1 - Math.exp(-age * 5))
        puff.position.y += age * 0.62
        puff.material.rotation = i + age
        const soot = T.MathUtils.smoothstep(age, 0.24, 0.68)
        puff.material.color
          .copy(hot)
          .lerp(fire, T.MathUtils.smoothstep(age, 0.02, 0.285))
          .lerp(ash, soot)
        puff.material.opacity = (1 - T.MathUtils.smoothstep(age, 0.25, 1.44)) * (1 - 0.37 * soot)
        puff.scale.setScalar(0.24 + 0.63 * (1 - Math.exp(-age * 9)) + 0.16 * soot)
        const p = puff.position
        const x = p.x + root.position.x,
          y = p.y + root.position.y - 1.55,
          z = p.z + root.position.z
        puff.material.opacity *= 1 - T.MathUtils.smoothstep(x * x + y * y + z * z, 5.4, 8.52)
      }
    },
  }
}
