# Los personajes de Bravío

Los cinco adultos del ruedo, el niño y su acompañante proceden de [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars). La [licencia MIT de Microsoft](LICENSE-ROCKETBOX.md) está incluida en `asset.copyright` en los dos modelos. Los sombreros, el ajuste de las posturas y los gestos se hicieron para estas escenas.

| Nodo | Avatar | Pivote en Three.js (m) | Gesto |
| --- | --- | --- | --- |
| `Jinete` | Male_Adult_07 | (0, 1.02, 0) | Alcanza la cuerda, cierra los dedos, absorbe los tirones con las piernas y recupera el equilibrio con el brazo libre. |
| `Operador` | Male_Adult_08 | (2.973, 0, 1.59) | Mira la consola y la pista, sujeta la palanca con la derecha y ajusta dos reguladores con la izquierda. |
| `Publico` | Female_Adult_17 | (−3.055, 0, 0.63) | Flexiona las rodillas, salta dos veces y amortigua los aterrizajes. |
| `Aficionado` | Male_Adult_06 | (−3.13, 0, −0.59) | Levanta el puño cuatro veces y cambia el peso de pierna. |
| `Animadora` | Female_Adult_01 | (3.14, 0, 0.26) | Aplaude en dos ráfagas y termina con los brazos abiertos. |
| `Peque` | Male_Child_01 | (−0.375, 0, 0) | Toma impulso, choca la izquierda con su mamá y levanta el puño. |
| `Mama` | Female_Adult_02 | (0.398, 0, −0.025) | Se inclina hacia el niño y acerca la palma derecha a la suya. |

[El ruedo](../../public/3d/gente.glb) contiene 43 112 triángulos y pesa 3,71 MB. [La familia](../../public/3d/familia.glb) se carga por separado, contiene 17 328 triángulos y pesa 1,20 MB. En la toma familiar los dos personajes celebran a nivel de suelo.

## Cómo se mueve el jinete

En [la entrada a la monta](https://alexis01001415-oss.github.io/bravio-rodeo/#jinete), baja lentamente para ver cómo la mano izquierda se cierra sobre el asa. En el primer cambio de rumbo fíjate en los hombros, la rodilla y el arco que traza la mano derecha. Vuelve hacia arriba para recorrer el mismo gesto en sentido contrario.

### Referencias y adaptación

Las búsquedas de [rodeo](https://www.mixamo.com/#/?page=1&query=rodeo&type=Motion%2CMotionPack) y [riding](https://www.mixamo.com/#/?page=1&query=riding&type=Motion%2CMotionPack) en Mixamo no ofrecieron una monta de toro mecánico. Usamos [Pulling A Rope](https://www.mixamo.com/#/?page=1&query=pulling+a+rope&type=Motion%2CMotionPack) y [Edge Slip](https://www.mixamo.com/#/?page=1&query=balance&type=Motion%2CMotionPack) para estudiar el gesto de recoger el brazo y recuperar el equilibrio. En [Cheering](https://www.mixamo.com/#/?page=1&query=cheering&type=Motion%2CMotionPack) separamos el aplauso del gesto de alzar el puño. Los movimientos se crearon en Blender para los avatares y las medidas del ruedo. No se incluyeron archivos de Adobe Mixamo.

### Del eje al puño

1. [monta.py](monta.py) toma muestras del giro, el cabeceo y el balanceo del plato. Calcula los cambios de velocidad a intervalos de tres cuadros. La cadera absorbe la sacudida, el pecho corrige el giro y la mano libre completa el arco. La vista anticipa el siguiente cambio de dirección. Los movimientos son una coreografía animada.
2. En [actores.py](actores.py), `GRIP` coloca la muñeca en (−0.163, −0.012, 1.942) m en la escena de Blender, con la montura horizontal. `wrap_rope` dirige las articulaciones de cada dedo hacia las tangentes de la trenza y opone el pulgar. Si modificas la curva `grip` en [bravio.py](../blender/bravio.py), actualiza estos destinos y el punto de seguimiento de la cámara.
3. [esqueleto.py](esqueleto.py) conserva la piel de los siete avatares sobre su pose inicial y asigna nombres únicos a los huesos. Las cinco acciones del ruedo se exportan en un clip glTF, `Monta`, con 169 cuadros a 24 fps. Las manos, las suelas y el sombrero acompañan los huesos de su personaje.
4. [bindRide](../../src/model.js) busca en el clip y en `extras.motor` la misma fracción del recorrido, incluso en reversa. El pivote y las rotaciones de la montura se aplican al jinete. Los espectadores permanecen en el suelo. La cámara acompaña el asa durante la primera sacudida y abre el encuadre para seguir la reacción.
5. El [video](../ae/README.md) usa la misma coreografía adaptada al motor de la toma de seis segundos. El cuadro 0 repite el primero para que el importador glTF y la cámara coincidan del 1 al 144.

## Los demás personajes

[porras.py](porras.py) asigna una reacción y una demora distinta a cada adulto de pie. Cada uno resuelve sus rodillas con los tobillos como objetivo. Al revisar la consola, la muñeca derecha casi no se mueve en relación con la palanca. Los dos saltos de la espectadora alcanzan aproximadamente 12 y 9 cm. La animadora aplaude ocho veces.

En [familia.py](familia.py), el clip `Fiesta` tiene 73 muestras. Los personajes se miran, anticipan el gesto y hacen contacto en los cuadros 56 y 57. [duet.js](../../src/duet.js) asigna el mismo tiempo a ambos esqueletos durante el avance y el retroceso.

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

[revisar.mjs](revisar.mjs) evalúa las 169 claves y los 168 puntos medios del ruedo. Comprueba la posición de la muñeca respecto al asiento, la deriva de los dedos y la proximidad de cada uno a la geometría de la cuerda. También verifica la continuidad de las costuras, los dos saltos, el desplazamiento de las suelas y la vuelta a poses anteriores. [probarfamilia.mjs](probarfamilia.mjs) comprueba las palmas con rayos sobre la malla y recorre la celebración en 145 posiciones. Son mediciones discretas que no simulan presión ni descartan todas las intersecciones de la ropa.
