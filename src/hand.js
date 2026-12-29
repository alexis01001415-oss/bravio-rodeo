import * as THREE from 'three'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

// El origen del GLB está en la zona de apoyo del índice, sobre el vidrio (z=0).
export async function createHand(layer, signal) {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true })
  if (!context) {
    layer.dataset.ready = 'touch'
    return
  }
  const { scene: hand, animations } = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .loadAsync('./3d/mano.glb?v=10')
  if (signal.aborted) return
  const scene = new THREE.Scene()
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 5000)
  camera.position.z = 2600
  const gl = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true })
  gl.setPixelRatio(Math.min(1.65, devicePixelRatio))
  // El clip conserva los huesos. El scroll controla el fotograma en ambos sentidos.
  let skin
  const mixer = new THREE.AnimationMixer(hand)
  const clip = animations[0]
  const pose = mixer.clipAction(clip).play()
  pose.paused = true
  hand.traverse((node) => {
    if (!node.isMesh) return

    if (!node.material.map) {
      // Sarga y grano sutiles en la mezclilla del puño.
      node.material.onBeforeCompile = (shader) => {
        shader.vertexShader =
          'varying vec3 tejido;\n' +
          shader.vertexShader.replace(
            '#include <begin_vertex>',
            '#include <begin_vertex>\n tejido = position;',
          )
        shader.fragmentShader =
          'varying vec3 tejido;\n' +
          shader.fragmentShader.replace(
            '#include <color_fragment>',
            `#include <color_fragment>
          vec2 hilo = tejido.xy * 1400.0;
          float ruido = fract(sin(dot(floor(hilo),vec2(127.1,311.7))) * 43758.5453);
          float sarga = cos((hilo.x + hilo.y) * 2.3);
          diffuseColor.rgb *= 0.90 + 0.23 * ruido + 0.10 * sarga;`,
          )
      }
      return
    }
    const mat = node.material
    skin = mat
    mat.color.setRGB(0.78, 0.62, 0.56)
    mat.bumpMap = mat.map
    mat.emissive.setRGB(0.017, 0.005, 0.003)
    mat.roughness = 0.59
  })
  scene.add(hand, new THREE.HemisphereLight(0xfff5ef, 0xe3d5d7, 1.12))
  for (const [color, power, x, y, z] of [
    [0xfff4ec, 2.45, -4, 4, 3],
    [0xe8f1ff, 0.71, 4, 1, 1],
    [0xffc397, 2.52, -1, 4, -5],
  ]) {
    const light = new THREE.DirectionalLight(color, power)
    light.position.set(x, y, z)
    scene.add(light)
  }
  layer.append(canvas)
  layer.dataset.ready = '3d'
  signal.addEventListener(
    'abort',
    () => {
      mixer.stopAllAction()
      mixer.uncacheRoot(hand)
      hand.traverse((node) => {
        if (!node.isMesh) return
        node.skeleton?.dispose()
        node.geometry.dispose()
        for (const val of Object.values(node.material)) if (val?.isTexture) val.dispose()
        node.material.dispose()
      })
      gl.dispose()
      canvas.remove()
    },
    { once: true },
  )
  return {
    resize(w, h) {
      gl.setSize(w, h, false)
      Object.assign(camera, { left: 0, right: w, top: 0, bottom: -h })
      camera.updateProjectionMatrix()
    },
    draw(x, y, width, angle, pressure) {
      const unit = (width / 0.075) * (0.787 - 0.028 * pressure)
      hand.scale.setScalar(unit)
      // Llegada → apoyo → extensión al desbloquear. El toque corto termina en el apoyo.
      const slide = pressure * THREE.MathUtils.smoothstep(angle, -0.048, 0.008)
      pose.time = clip.duration * 0.5 * (pressure + slide)
      mixer.update(0)
      if (skin) skin.bumpScale = 0.000042 * unit
      hand.position.set(x, -y, unit * 0.012 * (1 - pressure))
      hand.rotation.set(0.018 * (1 - pressure), -0.045 * (1 - pressure), angle + 0.145, 'ZXY')
      const d = width * (0.048 - 0.031 * pressure)
      canvas.style.filter = 'drop-shadow(' + d + 'px ' + 1.5 * d + 'px ' + (d + 2) + 'px #1c0b075c)'
      gl.render(scene, camera)
    },
  }
}
