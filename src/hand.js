import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

// El origen del GLB está en la zona de apoyo del índice, sobre el vidrio (z=0).
export async function createHand(layer, signal) {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true })
  if (!context) {
    layer.dataset.ready = 'touch'
    return
  }
  const { scene: hand } = await new GLTFLoader().loadAsync('./3d/mano.glb')
  if (signal.aborted) return
  const scene = new THREE.Scene()
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 5000)
  camera.position.z = 2600
  const gl = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true })
  gl.setPixelRatio(Math.min(1.65, devicePixelRatio))
  scene.add(hand, new THREE.HemisphereLight(0xfff5ef, 0xe3d5d7, 1.7))
  for (const [color, power, x, y, z] of [
    [0xfff4ec, 2.25, -3, 5, 4],
    [0xe8f1ff, 1.2, 4, 1, 1],
    [0xfffffa, 1.4, -1, 4, -5],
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
      const unit = (width / 0.075) * (0.81 - 0.042 * pressure)
      hand.scale.setScalar(unit)
      hand.position.set(x, -y, unit * 0.012 * (1 - pressure))
      hand.rotation.set(-0.055 * (1 - pressure), -0.065 * (1 - pressure), angle, 'ZXY')
      const d = width * (0.048 - 0.041 * pressure)
      canvas.style.filter = 'drop-shadow(' + d + 'px ' + 1.5 * d + 'px ' + (d + 2) + 'px #1c0b075c)'
      gl.render(scene, camera)
    },
  }
}
