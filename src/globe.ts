import * as T from 'three'
import { bake, ball, cyl, group, lathe, mesh, random, snow, tau } from './model'
import { center, radius } from './physics'

const vertexShader = `
varying vec3 N;
varying vec3 P;
void main(){
  N = normalMatrix * normal;
  P = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
}`

// Reflections are evaluated in view space, so the village turns within the glass.
export function glass(parent: T.Object3D) {
  const globe = mesh(
    parent,
    new T.SphereGeometry(radius, 112, 64, 0, tau, 0, Math.acos(-1.72 / radius)),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader,
      fragmentShader: `
    varying vec3 N;
    varying vec3 P;
    float band(float x,float at,float w) {return exp(-pow(abs((x-at)/w),2.));}
    float arc(float a,float theta,float d){return exp(-pow(abs(sin((a-theta)*.5)*2./d),2.));}
    float panel(vec2 p,vec2 c, vec2 size, float blur){
      vec2 d=(p-c)/size;
      return 1.-smoothstep(1.-blur,1.+blur,pow(abs(d.x),2.3)+pow(abs(d.y),4.));
    }
    void main(){
      vec3 n=normalize(N);
      float a=atan(n.y,n.x), z=abs(n.z);
      float fresnel=pow(1.-z,2.1);
      vec3 result=vec3(.06,.27,.54)*(.078+fresnel*.49);
      float opacity=.049+.49*fresnel;
      float rim=band(z,.046,.023)*.71+band(z,.19,.037)*.26+band(z,.24,.009)*.42;
      rim*=.39+arc(a,2.6,.7)+arc(a,.15,.45)+arc(a,-1.23,.43);
      vec2 p=vec2(a,z);
      float reflection=.51*panel(p,vec2(2.36,.588),vec2(.315,.064),.48)
              +.32*panel(p,vec2(2.373,.673),vec2(.336,.013),.72)
              +.12*panel(p,vec2(2.36,.599),vec2(.425,.172),.96)
              +.38*panel(p,vec2(.407,.453),vec2(.36,.034),.77)
              +.14*panel(p,vec2(.43,.529),vec2(.38,.035),.92)
              +.14*arc(a,1.63,.67)*band(z,.292,.112)
              +.46*arc(a,2.863,.43)*band(z,.33,.021)
              +.73*arc(a,1.314,.48)*band(z,.222,.016)
              +.49*arc(a,-2.82,.31)*band(z,.45,.028)
              +.25*arc(a,-.42,.3)*band(z,.36,.069);
      float warm=arc(a,-.12,.16)*band(z,.31,.053)+arc(a,2.95,.17)*band(z,.49,.055);
      result+=vec3(.95,.56,.199)*warm*.75;
      result+=vec3(.78,.917,1.)*rim+vec3(.85,.935,1.)*reflection;
      opacity=clamp(opacity+.94*(rim+reflection)+.4*warm,0.,1.);
      gl_FragColor=vec4(result/max(.001,opacity),opacity);
    }`,
    }),
    0,
    center,
    0,
  )
  globe.renderOrder = 10
  // The distant wall of the globe tints the light behind the miniature.
  mesh(
    parent,
    globe.geometry,
    new T.ShaderMaterial({
      vertexShader,
      side: T.BackSide,
      transparent: true,
      depthWrite: false,
      fragmentShader: `
      varying vec3 N;
      void main(){
        vec3 n=normalize(N);
        float h=clamp(n.y*.58+.5,0.,1.);
        gl_FragColor=vec4(mix(vec3(.29,.50,.795),vec3(.012,.036,.126),h),.78-.43*pow(1.-abs(n.z),2.));
      }`,
    }),
    0,
    center,
    0,
  ).renderOrder = -10
}

function finish(brass: boolean) {
  return new T.ShaderMaterial({
    vertexShader,
    fragmentShader: `
    varying vec3 N;
    varying vec3 P;
    float hash(vec2 p) {return fract(sin(dot(mod(p,1000.),vec2(127.1,311.7)))*43758.5453);}
    float noise(vec2 p){
      vec2 f=fract(p),i=floor(p);
      f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
    }
    float band(float x,float c,float w){return exp(-pow(abs((x-c)/w),2.));}
    void main(){
      vec3 n=normalize(N);
      float x=n.x, y=n.y, a=atan(P.x,P.z);
      float sky=smoothstep(.15,.55,y);
      float soft=band(x,-.45,.42)+.45*band(x,.68,.34);
      float gleam=band(x,-.52,.118)+band(x,.61,.094)*.59+.33*band(x,.35,.037);
      float spec=band(y,.51,.144)+.56*band(y,.8,.134);
      float grain=hash(gl_FragCoord.xy);
      vec3 col;
      if(${brass}){
        float v=.159+.273*soft+.463*gleam+.425*sky+.217*spec+.17*band(x,-.31,.014)+grain*.069;
        v*=.72+.28*smoothstep(-.49,-.13,y);
        col=vec3(1.14,.76,.35)*v+vec3(.05,.134,.21)*sky;
        col+=vec3(.07,.22,.46)*max(0.,v-.84)*3.;
      }else{
        float g=P.y*124.+sin(a*9.+P.y*7.)*1.12+noise(vec2(a*8.,P.y*9.))*4.;
        float grainy=noise(vec2(a*7.,g))+.54*noise(vec2(a*28.,g*3.))+.4*grain;
        float brightness=.54+.62*soft+.52*sky+.26*sin(g*.6)+.4*grainy;
        brightness*=.47+.53*smoothstep(-.41,.2,y);
        col=vec3(.239,.084,.043)*brightness;
        col+=vec3(.13,.21,.34)*(sky*.55+pow(abs(x),4.)*.83);
        col+=vec3(.235,.116,.066)*gleam*.56+vec3(.56,.36,.26)*spec*(gleam+.18);
        col*=1.-.56*smoothstep(-.4,-.296,P.y)*(1.-sky);
        col*=1.-.57*band(P.y,-.756,.073);
      }
      gl_FragColor=vec4(col,1.);
    }`,
  })
}

export function pedestal(parent: T.Object3D) {
  const p = group(parent),
    wood = finish(false),
    brass = finish(true)
  lathe(p, wood, [
    [0, -0.96],
    [2.55, -0.96],
    [2.65, -0.935],
    [2.691, -0.877],
    [2.679, -0.834],
    [2.62, -0.796],
    [2.57, -0.781],
    [2.524, -0.714],
    [2.51, -0.661],
    [2.51, -0.412],
    [2.53, -0.351],
    [2.61, -0.312],
    [2.67, -0.271],
    [2.686, -0.205],
    [2.65, -0.154],
    [2.56, -0.11],
    [0, -0.11],
  ])
  for (const [r, y, t] of [
    [2.668, -0.877, 0.035],
    [2.607, -0.786, 0.021],
    [2.527, -0.7, 0.015],
    [2.522, -0.376, 0.014],
    [2.625, -0.312, 0.022],
    [2.663, -0.183, 0.036],
    [2.54, -0.093, 0.052],
  ]) {
    const ring = mesh(p, new T.TorusGeometry(r, t, 8, 128), brass, 0, y, 0)
    ring.rotation.x = Math.PI / 2
  }
  cyl(p, snow, 0, -0.058, 0, 2.53, 0.152, 2.516, 128).receiveShadow = true
  const drifts = group(p)
  for (let i = 0; i < 70; i++) {
    const a = (i / 70) * tau
    ball(
      drifts,
      snow,
      Math.sin(a) * 2.435,
      -0.016,
      Math.cos(a) * 2.435,
      0.118,
      0.043 + random() * 0.045,
      0.119,
    )
  }
  bake(drifts)
  // Inlaid stars and dots follow the curve of the turned walnut.
  const positions: number[] = []
  function point(a: number, x: number, h: number) {
    positions.push(2.516 * Math.sin(a + x / 2.516), h - 0.54, 2.516 * Math.cos(a + x / 2.516))
  }
  for (let j = 0; j < 40; j++) {
    const a = (j * tau) / 40
    for (let i = 0; i < 16; i++) {
      point(a, 0, 0)
      for (const k of [i, i + 1]) {
        const r = (j % 2 ? 0.057 : 0.116) * (k % 2 ? 0.241 : k % 4 ? 0.53 : 1)
        point(a, Math.sin((k * tau) / 16) * r, Math.cos((k * tau) / 16) * r)
      }
    }
    for (let i = 0; i < 8; i++) {
      point(a, 0.197, 0)
      for (const k of [i, i + 1])
        point(a, 0.197 + 0.019 * Math.sin((k * tau) / 8), 0.019 * Math.cos((k * tau) / 8))
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  mesh(p, geo, new T.MeshBasicMaterial({ side: T.DoubleSide, color: 0xefba69 }))
}
