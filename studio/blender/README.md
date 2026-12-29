# Bravío en Blender

Abre `bravio.blend` en Blender 5.1 y activa la vista previa de materiales. La exportación web contiene nueve nodos de geometría, catorce materiales y nueve imágenes. El atributo de color por vértice `COLOR_0` también almacena el oscurecimiento de las zonas de contacto.

El toro pinto y el pórtico trasero conservan el diseño del video facilitado para esta prueba. La fotografía adjunta del toro negro sobre un marco tubular fue la referencia principal para rehacer la base. Las dimensiones son estimaciones visuales. Tanto la geometría como las texturas de la escena se generan en `bravio.py`.

## Referencias visuales

- **Inflable.** La [galería de un fabricante mexicano](https://www.rentadetorosmecanicos.com.mx/fabricante-de-toros-mecanicos.html) y el [cuadrilátero de Hinchables España](https://hinchablesespana.es/gb/toro-wipeout/483-toro-mecanico-rodeo-5m-f01a.html) sirvieron para comparar la proporción de la cama, el grosor de las barandas y las uniones a los postes.
- **Pupitre.** Las [fotografías del control de U-Rides](https://rodeobull.en.made-in-china.com/product/joMJXANgAect/China-Rodeo-Bull-Amusement-Royal-Mechanical-Bull-Rodeo-From-Party-Fun.html) y el [manual de Galaxy Multi Rides, páginas 6 y 7](https://www.interactiveplaygrounds.com/wp-content/uploads/2017/09/Mechanical-Bull-Manual.pdf#page=6) orientaron la distribución de los mandos, la palanca y las conexiones hacia la base.
- **Bocinas.** La [vista posterior de la JBL EON712](https://jblpro.com/es/site_elements/eon712-spec-sheet#page=1) y la [galería de JBL Professional](https://jblpro.com/en-US/products/jbl-eon712/1018) ayudaron a situar las asas, la rejilla y los conectores. En Bravío hay un trípode a cada lado de la cama y el cable de cada bocina baja por detrás del mástil. Se modelaron únicamente los tramos visibles.

Estas referencias proceden de equipos distintos. Los rótulos, la lectura del display y los acabados de Bravío son ficticios. La escena no especifica fabricante, potencia, prestaciones ni esquema eléctrico del servicio.

## El modelo por partes

En Blender, el eje vertical es Z. En Three.js es Y. La cabeza apunta hacia −X en ambos casos. Una unidad equivale a un metro.

| Nodo GLB | Contenido | Pivote en Three.js |
| --- | --- | --- |
| Motor | Patín de tubo cuadrado con traviesas, gabinete negro, tapa, respiraderos, cables y apoyo fijo del eje | (0, 0, 0) |
| Rotor | Eje vertical, collarines y horquilla móvil | (0, 0, 0) |
| Cabezal | Articulación transversal, travesaños y apoyo del cuerpo | (0, 0.82, 0) |
| Inflable | Cama cuadrada de unos 5,2 m de lado, canales divididos, hueco central, tapete anular y manga acolchada, asas, válvulas, doble valla y pórtico | (0, 0, 0) |
| Toro | Acolchado con manchas negras, hocico de goma, ojos con iris y pupila, astas y cola | (0, 1.02, 0) |
| Montura | Asiento de cuero con costuras, remaches y agarradera trenzada | (0, 1.02, 0) |
| Control | Pupitre inclinado, protectores laterales, pantalla, pulsadores, palanca con fuelle y paro de emergencia | (0, 0, 0) |
| BocinaL y BocinaR | Altavoces con rejilla microperforada, panel posterior, cable y trípode | (0, 0, 0) |

Para ver el detalle de la cara en Three.js, sitúa una cámara de perspectiva en `(-2.33, 1.667, 0.71)` y usa `lookAt(-0.89, 1.382, 0)`.

## Del plano al movimiento

El [manual de Galaxy Multi Rides, página 26](https://www.interactiveplaygrounds.com/wp-content/uploads/2017/09/Mechanical-Bull-Manual.pdf#page=26) presenta un motorreductor en la parte baja, un colector eléctrico en el centro y otro conjunto motriz sobre el eje. En [las fotografías de las páginas 7 a 9](https://www.interactiveplaygrounds.com/wp-content/uploads/2017/09/Mechanical-Bull-Manual.pdf#page=7) se aprecian los brazos de la base, el acoplamiento superior y el acolchado. La [ficha de Galaxy](https://galaxymultirides.com/buy-rides-games/classic-mechanical-bull/) describe giro, cabeceo y balanceo. El [diseño de Beaty de 2002](https://patents.google.com/patent/US6402626B1/en) muestra otra solución para acomodar un apoyo central dentro de una cama inflable.

En el modelo de Bravío el marco de 1,08 × 1 m se apoya en el suelo. Dos traviesas sostienen la caja cuya tapa queda a 0,52 m. Los canales centrales de la cama se interrumpen en torno a un hueco más ancho en la parte inferior para alojar el patín. El tapete tiene una abertura circular y la manga cubre la caja hasta la base de la horquilla. Los interiores de la transmisión, las cargas y los mecanismos de seguridad quedan fuera de la simulación. Las posiciones expresan coordenadas visuales y carecen de validez para construir u operar una atracción.

### Cómo mantener unida la montura

`Rotor` y `Cabezal` son hijos directos de `Motor`. El primero solo gira sobre el eje vertical. El segundo combina ese giro con la inclinación de la montura. En la vista de Three.js, con el equipo armado, el cálculo se puede expresar así.

```js
rotor.rotation.y = giro
cabezal.rotation.set(balanceo, giro, cabeceo, 'YZX')
for (const pieza of [toro, montura]) {
  pieza.quaternion.copy(cabezal.quaternion)
  pieza.position.set(0, 0.20, 0).applyQuaternion(cabezal.quaternion).add(cabezal.position)
}
```

El desplazamiento de 0,20 m corresponde a la diferencia entre los orígenes del toro y la articulación. Al rotar también ese vector, el toro sigue los dos travesaños del cabezal. En Blender, la misma diferencia se aplica sobre Z. Consulta [model.js](../../src/model.js) para la puesta en escena web y [camera.py](../ae/camera.py) para la toma en el [patio vecinal](../ae/patio.py).

Los destellos de [gaze.js](../../src/gaze.js) son hijos del toro. Con el archivo bravio.blend abierto, ejecuta [mirada.py](mirada.py) en Blender para identificar las superficies de los ojos y escribir [las anclas](../../src/pupilas.json) en las coordenadas locales de Three.js. El script también deja dos círculos de referencia en la escena.

## Cambiar el acabado

- `coat()` dibuja las manchas de los flancos y el lucero de la frente con ruido de varias escalas. Modifica la lista `spots` para cambiar su posición y tamaño.
- `maps()` calcula los mapas de normales del cuero, el pelo corto y el vinilo de la cama.
- `profile` y `skull` describen secciones transversales interpoladas con curvas de Catmull-Rom.
- `channel()`, `weld()`, `post()` y `rail()` definen los tubos inflados, los ribetes de marfil, los postes y los travesaños.
- `occlusion()` estima la oclusión ambiental con 18 rayos por vértice. El radio de búsqueda es de 23 cm.

## Regenerar el modelo

Si editaste el modelo a mano, guarda primero una copia. El generador vuelve a escribir el archivo de Blender y el GLB. Desde la raíz del repositorio, con Blender 5.1 en el PATH, ejecuta

```sh
blender --background --factory-startup --python studio/blender/bravio.py
npm run modelo
node tests/ruedo.mjs
```

Blender genera `tmp/modelo/bravio.glb` y empaqueta las texturas en JPEG. El comando de npm ejecuta gltfpack para crear `public/3d/bravio.glb` con compresión Meshopt, nombres de nodos y materiales, y pivotes editables por separado. El visor importa el decodificador con el módulo de Three.js. La prueba revisa las dimensiones de la máquina, el contacto del eje y la continuidad del movimiento. El modelo tiene 183 700 triángulos y ocupa 1,75 MB. Usa la escena de Blender para editar la geometría original.

## Cartel de carga

Tras actualizar el GLB ejecuta `node studio/blender/cartel.mjs`. El script usa Chrome y el primer fotograma transparente de WebGL para generar `portada.webp` y `portada-m.webp`. Si cambias el encuadre actualiza las dos posiciones del destello en [estreno.css](../../src/estreno.css) según los porcentajes impresos por el script. Genera la web con `npm run build` para incluir los cambios.

## Render de respaldo

Con las dependencias del sitio instaladas, ejecuta los comandos siguientes. Blender genera `public/3d/bravio.png` a 1600 × 1152 píxeles con transparencia y sombras. Los otros dos comandos crean `public/3d/bravio.webp` y su miniatura de 110 píxeles. Puedes conservar el PNG fuera de `public` después de la conversión.

```sh
blender --background studio/blender/bravio.blend --python studio/blender/render.py
node studio/blender/webp.mjs
node -e "require('sharp')('public/3d/bravio.webp').resize(110).webp({quality:75}).toFile('public/3d/mini.webp')"
```

Añade `-- --solo` al comando de Blender para obtener también una toma del toro sobre su base en `tmp/modelo/solo.png`.
