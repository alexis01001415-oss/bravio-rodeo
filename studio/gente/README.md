# Los personajes de Bravío

Los cinco adultos del ruedo, el niño y su acompañante proceden de [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars). La [licencia MIT de Microsoft](LICENSE-ROCKETBOX.md) está incluida en `asset.copyright` en los dos modelos. Los sombreros, el ajuste de las posturas y los gestos se hicieron para estas escenas.

| Nodo | Avatar | Pivote en Three.js (m) | Gesto |
| --- | --- | --- | --- |
| `Jinete` | Male_Adult_07 | (0, 1.02, 0) | Alcanza la cuerda, cierra los dedos, absorbe los tirones con las piernas y recupera el equilibrio con el brazo libre. |
| `Operador` | Male_Adult_08 | (2.973, 0, 1.59) | Mueve la cabeza entre la consola y la pista. |
| `Publico` | Female_Adult_17 | (−3.055, 0, 0.63) | Levanta ambos brazos. |
| `Aficionado` | Male_Adult_06 | (−3.13, 0, −0.59) | Celebra con el brazo derecho en alto. |
| `Animadora` | Female_Adult_01 | (3.14, 0, 0.26) | Alterna los brazos al animar al jinete. |
| `Peque` | Male_Child_01 | (−0.375, 0, 0) | Levanta las dos manos y choca la izquierda con su mamá. |
| `Mama` | Female_Adult_02 | (0.398, 0, −0.025) | Se inclina hacia el niño y acerca la palma derecha a la suya. |

[El ruedo](../../public/3d/gente.glb) contiene 43 112 triángulos y pesa 3,13 MB. [La familia](../../public/3d/familia.glb) se carga por separado, contiene 17 328 triángulos y pesa 1,09 MB. En la toma familiar los dos personajes celebran a nivel de suelo.

## Cómo se mueve el jinete

En [la entrada a la monta](https://alexis01001415-oss.github.io/bravio-rodeo/#jinete), baja lentamente para ver cómo la mano izquierda se cierra sobre el asa. En el primer cambio de rumbo fíjate en los hombros, la rodilla y el arco que traza la mano derecha. Vuelve hacia arriba para recorrer el mismo gesto en sentido contrario.

En Mixamo consulté [Edge Slip](https://www.mixamo.com/#/?page=1&query=balance&type=Motion%2CMotionPack) y [Pulling A Rope](https://www.mixamo.com/#/?page=1&query=pulling+a+rope&type=Motion%2CMotionPack) como referencias visuales para recuperar el equilibrio y tensar el brazo. La búsqueda de rodeo no devolvió una monta. El clip `Monta` se creó para esta silla en Blender y no contiene archivos de animación de Adobe.

- [monta.py](monta.py) calcula el giro, el cabeceo y el balanceo del toro. Para obtener la postura en un instante usa también el historial del movimiento en los 3, 6 y 9 fotogramas previos. Así la mirada, la cadera y el brazo libre corrigen la postura en momentos distintos. Se trata de una coreografía, sin simulación de fuerzas físicas.
- [actores.py](actores.py) coloca la mano en el espacio local de la montura y resuelve el brazo con cinemática inversa. La muñeca queda en (−0.168, −0.039, 1.941) m en la escena de Blender en reposo. Los muslos cuelgan de `Spine`, por lo que el torso se flexiona desde `Spine1` y `Spine2`. El sombrero se enlaza a `Head`.
- [esqueleto.py](esqueleto.py) usa una postura sentada como base de la piel. Conserva los pesos del avatar y exporta las rotaciones interpoladas de los huesos. Importa `gente.glb` en Blender a 24 fps y recorre los fotogramas del 0 al 168. En el archivo se ve la reacción del cuerpo relativa al asiento.
- En la web, [bindRide](../../src/model.js) sitúa el clip y las 169 muestras del motor en el mismo instante. La curva del plato viaja en `extras.motor` en radianes, en el orden de componentes X, Y, Z de Three.js. El orden de rotación es YZX. El reloj lo determina el desplazamiento, incluso al saltar de un fotograma a otro.
- Para [el video](../ae/README.md), la opción `--cine` aplica las mismas reglas al ritmo de la toma de seis segundos. El primer fotograma se duplica en cero para que la importación y la cámara coincidan del 1 al 144.

## Los demás personajes

En Blender, importa el GLB y ajusta la clave de forma `Gesto` entre 0 y 1 en el operador, el público o la familia. El cargador de Three.js crea una malla por material. Aplica a todas las mallas del personaje el mismo valor en cada fotograma.

```js
function gesto(actor, valor) {
  actor.traverse((part) => {
    const index = part.morphTargetDictionary?.Gesto
    if (index !== undefined) part.morphTargetInfluences[index] = valor
  })
}
```

Para la toma de familia, orienta la cámara desde Z positivo hacia (0, 0.87, 0). Aplica el mismo peso a ambos personajes. El encuentro de las palmas se produce al llegar a 1.

```js
gesto(familia.getObjectByName('Peque'), progreso)
gesto(familia.getObjectByName('Mama'), progreso)
```

## Editar y regenerar

Desde la raíz del repositorio en PowerShell con Blender 5.1, ejecuta los siguientes comandos. [originales.ps1](originales.ps1) guarda los siete FBX y sus texturas en `tmp/gente/`. Los comandos regeneran el ruedo, la toma de video en `tmp/gente/rodaje.glb` y la familia.

```powershell
& .\studio\gente\originales.ps1
$blender = 'C:\Program Files\Blender Foundation\Blender 5.1\blender.exe'
& $blender --background --factory-startup --python-exit-code 1 --python studio/gente/actores.py
& $blender --background --factory-startup --python-exit-code 1 --python studio/gente/actores.py -- --cine
& $blender --background --factory-startup --python-exit-code 1 --python studio/gente/actores.py -- --familia
node studio/gente/revisar.mjs
```

[revisar.mjs](revisar.mjs) carga ambos GLB con Three.js y comprueba costuras, apoyos y recorridos. En el jinete evalúa las 169 claves y los 168 puntos medios, mide la deriva de los dedos ya cerrados respecto a la silla y repite posiciones en distinto orden. La prueba no mide presión de contacto ni descarta todas las intersecciones de la ropa.
