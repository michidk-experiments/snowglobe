import * as T from 'three'
import { random, tau } from './model'
import { center, radius } from './physics'
import { steamTexture } from './train'
import type { Disaster } from './gestures'

// A steady fine snowfall fills the gaps as the heavier flakes land. Sample
// vertical columns, fading at the glass instead of squeezing paths into a cone.
export function blizzard(world: T.Group, mobile: boolean) {
  const count = mobile ? 6800 : 12500
  const seeds = new Float32Array(count * 3)
  const traits = new Float32Array(count * 3)
  for (let i = 0; i < seeds.length; i += 3) {
    const angle = random() * tau
    const r = Math.sqrt(random()) * radius
    seeds[i] = Math.sin(angle) * r
    seeds[i + 1] = random()
    seeds[i + 2] = Math.cos(angle) * r
    traits[i] = random() // size
    traits[i + 1] = random() // fall speed
    traits[i + 2] = random() * tau // flutter phase
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(seeds, 3))
  geo.setAttribute('traits', new T.BufferAttribute(traits, 3))
  const uniforms = {
    time: { value: 0 },
    flow: { value: 0 },
    gust: { value: 0 },
    scale: { value: 1 },
    center: { value: center },
    radius: { value: radius - 0.045 },
  }
  const powder = new T.Points(
    geo,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms,
      vertexShader: `
      attribute vec3 traits;
      uniform float time, flow, gust, scale, center, radius;
      varying float opacity;
      void main(){
        float grain=traits.x*traits.x;
        float speed=.13+.135*traits.y+.105*grain;
        float phase=traits.z;
        float span=center+radius+.9;
        float y=fract(position.y-time*speed/span)*span-.45;
        vec3 p=vec3(position.x,y,position.z);
        // Nearby grains drift together. Vary their response at smaller scales.
        float flutter=phase+time*(1.15+.93*traits.y);
        p.x+=.12*sin(1.7*position.z+flow)+.075*cos(1.4*y-flow*.87)+.052*sin(flutter);
        p.z+=.14*cos(1.6*position.x+flow*.78)+.054*cos(flutter*.89);
        p.y+=.16*sin(1.4*position.x+1.6*position.z+flow*1.13)+.03*sin(flutter);
        float edge=radius-length(p-vec3(0.,center,0.));
        float fade=smoothstep(.0,.23,edge)*smoothstep(.06,.27,p.y);
        vec4 eye=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*eye;
        float depth=smoothstep(-2.6,2.7,eye.z+16.);
        float diameter=(.018+.042*grain)*(.82+.38*depth);
        gl_PointSize=max(2.,scale*diameter);
        float layer=fract(phase*17.17);
        float density=1.-smoothstep(.55+.37*gust,.64+.36*gust,layer);
        opacity=fade*density*(.42+.37*traits.x)*(.68+.32*depth);
      }`,
      fragmentShader: `
      varying float opacity;
      void main(){
        float r=length(gl_PointCoord-.5)*2.;
        gl_FragColor=vec4(.9,.965,1.,opacity*(1.-smoothstep(.26,1.,r)));
      }`,
    }),
  )
  powder.renderOrder = 5
  powder.frustumCulled = false
  world.add(powder)
  const smoke = steamTexture()
  const smog = Array.from({ length: 28 }, (_, i) => {
    const puff = new T.Sprite(
      new T.SpriteMaterial({ map: smoke, color: i % 3 === 0 ? 0xad8069 : 0x4d4651, depthWrite: false }),
    )
    puff.renderOrder = 2
    world.add(puff)
    return puff
  })
  return (time: number, state: Disaster, dt: number, scale: number, spin: number) => {
    powder.rotation.y += spin * dt
    const age = time - state.last
    const gust =
      state.count === 0
        ? 0
        : Math.min(1, 0.13 * state.count + 0.49 * Math.exp(-age * 0.52)) *
          Math.exp(-Math.max(0, age - 5) * 0.24)
    // Integrate speed changes so a new gust never jumps the snow to a new phase.
    uniforms.gust.value = state.count ? T.MathUtils.damp(uniforms.gust.value, gust, 6, dt) : 0
    uniforms.scale.value = scale
    uniforms.time.value += dt * (1 + uniforms.gust.value * 0.65)
    uniforms.flow.value += dt * (0.42 + uniforms.gust.value * 4.6)
    const haze =
      T.MathUtils.smoothstep(state.age('fire', time), 0, 2.8) * Math.min(1, 0.26 * state.count)
    for (const [i, puff] of smog.entries()) {
      puff.visible = haze > 0
      if (!puff.visible) continue
      const t = (time * 0.122 + i / smog.length) % 1
      const angle = i * 2.39 + time * 0.53
      const r = 1.55 - 0.83 * t
      puff.position.set(r * Math.sin(angle), 2.29 + t * 1.62, r * Math.cos(angle))
      puff.scale.setScalar(1.29 + t * 0.63)
      puff.material.rotation = angle * 0.5
      puff.material.opacity = haze * (0.33 + 0.12 * Math.sin(i * 3.71)) * Math.sin(Math.PI * t)
    }
    return gust
  }
}
