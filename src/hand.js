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
  const { scene: hand } = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .loadAsync('./3d/mano.glb?v=6')
  if (signal.aborted) return
  const scene = new THREE.Scene()
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 5000)
  camera.position.z = 2600
  const gl = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true })
  gl.setPixelRatio(Math.min(1.65, devicePixelRatio))
  // El dorso y el lecho ungueal comparten la fotografía, con reflejos distintos.
  // El relieve fino de la piel proviene del mismo atlas, a escala de la mano.
  let skin
  const poses = []
  hand.traverse((node) => {
    if (!node.isMesh) return
    if (node.morphTargetInfluences) poses.push(node.morphTargetInfluences)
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
    if (mat.name.startsWith('Skin')) {
      skin = mat
      mat.color.setRGB(1.53, 1.67, 1.57)
      mat.bumpMap = mat.map
      mat.emissive.setRGB(0.017, 0.005, 0.003)
      mat.roughness = 0.65
    } else {
      mat.color.setRGB(1.16, 1.34, 1.38)
      mat.roughness = 0.38
    }
  })
  scene.add(hand, new THREE.HemisphereLight(0xfff5ef, 0xe3d5d7, 1.46))
  for (const [color, power, x, y, z] of [
    [0xfff4ec, 2.55, -4, 4, 3],
    [0xe8f1ff, 0.95, 4, 1, 1],
    [0xffc397, 2.32, -1, 4, -5],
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
      hand.traverse((node) => {
        if (!node.isMesh) return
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
      const unit = (width / 0.075) * (0.738 - 0.034 * pressure)
      hand.scale.setScalar(unit)
      // La segunda forma corrige los nudillos al terminar el gesto de desbloqueo.
      const slide = pressure * THREE.MathUtils.smoothstep(angle, -0.048, 0.008)
      for (const pose of poses) {
        pose[0] = 1 - pressure
        pose[1] = slide
      }
      if (skin) skin.bumpScale = 0.00016 * unit
      hand.position.set(x, -y, unit * 0.012 * (1 - pressure))
      hand.rotation.set(-0.055 * (1 - pressure), -0.065 * (1 - pressure), angle - 0.075, 'ZXY')
      const d = width * (0.048 - 0.041 * pressure)
      canvas.style.filter = 'drop-shadow(' + d + 'px ' + 1.5 * d + 'px ' + (d + 2) + 'px #1c0b075c)'
      gl.render(scene, camera)
    },
  }
}
