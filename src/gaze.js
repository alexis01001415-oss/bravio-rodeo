import * as THREE from 'three'
import anchors from './pupilas.json' with { type: 'json' }

// Dos luces de superficie. La geometría de la cabeza oculta el ojo lejano al girar.
export function gaze(toro) {
  const sprite = document.createElement('canvas')
  sprite.width = sprite.height = 128
  const ctx = sprite.getContext('2d')
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  ;['#fff1c8', '#ff4a28', '#ff1000ed', '#f00000a8', '#ff0b0031', '#ff000000'].forEach(
    (color, i) => {
      gradient.addColorStop([0, 0.052, 0.12, 0.19, 0.48, 1][i], color)
    },
  )
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 128, 128)
  const map = new THREE.CanvasTexture(sprite)
  map.colorSpace = THREE.SRGBColorSpace
  const material = new THREE.SpriteMaterial({
    map,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true,
    toneMapped: false,
    opacity: 0,
  })
  const eyes = anchors.map((position) => {
    const eye = new THREE.Sprite(material)
    eye.position.fromArray(position)
    eye.scale.set(0.195, 0.144, 1)
    eye.renderOrder = 8
    toro.add(eye)
    return eye
  })
  return {
    update(p, clock, dragging) {
      const t = clock % 9
      const arc = Math.sin(Math.PI * THREE.MathUtils.clamp((t - 0.42) / 1.92, 0, 1))
      const intensity =
        p < 0.26 ? Math.max(arc * arc, Math.sin((Math.PI * p) / 0.26), dragging ? 0.85 : 0) : 0
      material.opacity = intensity
      for (const eye of eyes) eye.visible = intensity > 0.005
    },
    dispose() {
      for (const eye of eyes) eye.removeFromParent()
      map.dispose()
      material.dispose()
    },
  }
}
