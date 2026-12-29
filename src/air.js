import * as THREE from 'three'

// Motas con altura real en el espacio de la máquina. A diferencia de una
// textura de pantalla, el cuerpo oculta las que pasan por detrás de la silla.
export function dustCloud() {
  let seed = 1584
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const pos = [],
    phase = []
  for (let n = 0; n < 860; ++n) {
    pos.push(rand() * 10 - 5, Math.pow(rand(), 1.72) * 4, rand() * 8 - 4)
    phase.push(rand(), rand(), rand())
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  geometry.setAttribute('phase', new THREE.Float32BufferAttribute(phase, 3))
  const uniforms = {
    clock: { value: 0 },
    glow: { value: 1 },
    cold: { value: 0 },
    size: { value: 1 },
  }
  const points = new THREE.Points(
    geometry,
    new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      vertexShader: `
      attribute vec3 phase;
      uniform float clock, size;
      varying float strength;
      void main(){
        float t = clock*(.18+phase.y*.26)+phase.x*95.;
        vec3 p = position + vec3(.37*sin(t),.075*cos(1.7*t),.19*sin(t*1.35));
        vec4 view=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*view;
        gl_PointSize=clamp(size*(.7+phase.z*phase.z*2.4)/-view.z,1.,11.);
        strength = (.28+.64*phase.z)*(.59+.41*sin(t*2.)) * smoothstep(.9,3.,-view.z);
      }`,
      fragmentShader: `
      varying float strength;
      uniform float glow, cold;
      void main(){
        float d = length(gl_PointCoord - .5);
        float grain = 1.-smoothstep(.08,.5,d);
        gl_FragColor = vec4(mix(vec3(1.,.81,.44),vec3(.42,.85,1.),cold),grain*strength*glow);
      }`,
    }),
  )
  return {
    points,
    update(time, glow, cold, height) {
      points.visible = glow > 0.002
      uniforms.clock.value = time
      uniforms.glow.value = glow
      uniforms.cold.value = cold
      uniforms.size.value = height * 0.008
    },
  }
}
