# Los personajes de Bravío

Los cinco adultos del ruedo, el niño y su acompañante proceden de [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars). La [licencia MIT de Microsoft](LICENSE-ROCKETBOX.md) está incluida en `asset.copyright` en los dos modelos. Los sombreros, el ajuste de las posturas y los gestos se hicieron para estas escenas.

| Nodo | Avatar | Pivote en Three.js (m) | Gesto |
| --- | --- | --- | --- |
| `Jinete` | Male_Adult_07 | (0, 1.02, 0) | Se inclina, sonríe y eleva el brazo derecho. La mano izquierda se mantiene sobre la cuerda. |
| `Operador` | Male_Adult_08 | (2.973, 0, 1.59) | Mueve la cabeza entre la consola y la pista. |
| `Publico` | Female_Adult_17 | (−3.055, 0, 0.63) | Levanta ambos brazos. |
| `Aficionado` | Male_Adult_06 | (−3.13, 0, −0.59) | Celebra con el brazo derecho en alto. |
| `Animadora` | Female_Adult_01 | (3.14, 0, 0.26) | Alterna los brazos al animar al jinete. |
| `Peque` | Male_Child_01 | (−0.375, 0, 0) | Levanta las dos manos y choca la izquierda con su mamá. |
| `Mama` | Female_Adult_02 | (0.398, 0, −0.025) | Se inclina hacia el niño y acerca la palma derecha a la suya. |

[El ruedo](../../public/3d/gente.glb) contiene 43 112 triángulos y pesa 2,94 MB. [La familia](../../public/3d/familia.glb) se carga por separado, contiene 17 328 triángulos y pesa 1,09 MB. En la toma familiar los dos personajes celebran a nivel de suelo.

## Cómo moverlos

En Blender, importa el GLB, elige una malla y mueve el valor de la clave de forma `Gesto` entre 0 y 1. El eje vertical es Z en Blender e Y en Three.js. La conversión va incluida en el GLB.

El cargador de Three.js crea una malla por material. Calcula el peso del gesto una vez por personaje y aplícalo a todos sus descendientes. Si cada malla recibe un tiempo distinto, la cabeza, el pelo, la ropa y las manos pueden separarse. Copia al jinete la orientación de la montura para conservar su punto de apoyo.

```js
function gesto(actor, valor) {
  actor.traverse((part) => {
    const index = part.morphTargetDictionary?.Gesto
    if (index !== undefined) part.morphTargetInfluences[index] = valor
  })
}
const rider = people.getObjectByName('Jinete')
rider.quaternion.copy(equipment.getObjectByName('Toro').quaternion)
gesto(rider, progreso)
```

Para la toma de familia, orienta la cámara desde Z positivo hacia (0, 0.87, 0). Aplica el mismo peso a ambos personajes. El encuentro de las palmas se produce al llegar a 1.

```js
gesto(familia.getObjectByName('Peque'), progreso)
gesto(familia.getObjectByName('Mama'), progreso)
```

## Editar y regenerar

[actores.py](actores.py) resuelve los codos y las muñecas con cinemática inversa. Las piernas del esqueleto Rocketbox dependen de `Spine`. La inclinación variable del torso se aplica desde `Spine1` para que las botas, las rodillas y la pelvis conserven su apoyo. Blender evalúa la malla con conservación de volumen y exporta dos poses por personaje, incluidas las normales del gesto. La web interpola esas poses. Los giros y los saltos se aplican al conjunto.

Desde la raíz del repositorio en PowerShell con Blender 5.1, ejecuta los siguientes comandos. [originales.ps1](originales.ps1) guarda los siete FBX y sus texturas en `tmp/gente/`. Los dos comandos de Blender regeneran primero el ruedo y luego la familia.

```powershell
& .\studio\gente\originales.ps1
$blender = 'C:\Program Files\Blender Foundation\Blender 5.1\blender.exe'
& $blender --background --factory-startup --python-exit-code 1 --python studio/gente/actores.py
& $blender --background --factory-startup --python-exit-code 1 --python studio/gente/actores.py -- --familia
node studio/gente/revisar.mjs
```

[revisar.mjs](revisar.mjs) busca separaciones en los vértices que coinciden entre dos materiales, mide el desplazamiento de las suelas y muestrea la altura de la base en 144 posiciones. La prueba supone que todas las partes de la persona reciben el mismo peso. No cubre intersecciones entre objetos ni las transformaciones que se aplican al grupo en el navegador.
