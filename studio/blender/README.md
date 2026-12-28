# Bravío en Blender

Abre `bravio.blend` en Blender 5.1 y activa la vista previa de materiales. La exportación web contiene nueve nodos de geometría, catorce materiales y nueve imágenes. Los [personajes](../gente/README.md) se cargan desde un archivo independiente al acercarse la cámara a la montura. El atributo de color por vértice `COLOR_0` también almacena el oscurecimiento de las zonas de contacto.

El toro pinto, la cama cuadrada con canales longitudinales y el pórtico trasero se diseñaron tomando como referencia el video facilitado para esta prueba. El clip no se distribuye. La [maquinaria de GS Engineering](https://www.rodeosales.co.uk/pages/gs-engineering) y el [pupitre de U-Rides](https://rodeobull.en.made-in-china.com/product/joMJXANgAect/China-Rodeo-Bull-Amusement-Royal-Mechanical-Bull-Rodeo-From-Party-Fun.html) también sirvieron de referencias visuales. Las dimensiones y el funcionamiento son ilustrativos.

## El modelo por partes

En Blender, el eje vertical es Z. En Three.js es Y. La cabeza apunta hacia −X en ambos casos. Una unidad equivale a un metro.

| Nodo GLB | Contenido | Pivote en Three.js |
| --- | --- | --- |
| Motor | Soporte fijo con cuatro patas, refuerzos diagonales, motorreductor inferior y colector | (0, 0, 0) |
| Rotor | Segundo motorreductor y horquilla que giran alrededor del eje vertical | (0, 0, 0) |
| Cabezal | Articulación transversal, travesaños y apoyo del cuerpo | (0, 0.82, 0) |
| Inflable | Cama cuadrada de unos 5,2 m de lado, canales divididos, hueco central, tapete anular y manga acolchada, asas, válvulas, doble valla y pórtico | (0, 0, 0) |
| Toro | Acolchado con manchas negras, hocico de goma, astas y cola | (0, 1.02, 0) |
| Montura | Asiento de cuero con costuras, remaches y agarradera trenzada | (0, 1.02, 0) |
| Control | Pupitre inclinado, esquineros, pantalla, pulsadores, palanca con fuelle y paro de emergencia | (0, 0, 0) |
| BocinaL y BocinaR | Altavoces con rejilla microperforada y trípodes | (0, 0, 0) |

Para ver el detalle de la cara en Three.js, sitúa una cámara de perspectiva en `(-2.33, 1.667, 0.71)` y usa `lookAt(-0.89, 1.382, 0)`.

## Del plano al movimiento

El [manual de Galaxy Multi Rides, página 26](https://www.interactiveplaygrounds.com/wp-content/uploads/2017/09/Mechanical-Bull-Manual.pdf#page=26) presenta un motorreductor en la parte baja, un colector eléctrico en el centro y otro conjunto motriz sobre el eje. En [las fotografías de las páginas 7 a 9](https://www.interactiveplaygrounds.com/wp-content/uploads/2017/09/Mechanical-Bull-Manual.pdf#page=7) se aprecian los brazos de la base, el acoplamiento superior y el acolchado. La [ficha de Galaxy](https://galaxymultirides.com/buy-rides-games/classic-mechanical-bull/) describe giro, cabeceo y balanceo. El [diseño de Beaty de 2002](https://patents.google.com/patent/US6402626B1/en) muestra otra solución para acomodar un apoyo central dentro de una cama inflable.

Bravío interpreta esas referencias con mallas originales. El chasis conserva los cuatro apoyos sobre el suelo. Los canales centrales terminan alrededor del eje y una manga flexible cubre la zona de las dos transmisiones. El modelo representa el exterior de la máquina. Los interiores de las cajas, las cargas y los mecanismos de seguridad quedan fuera de la simulación. Las posiciones expresan coordenadas visuales y carecen de validez para construir u operar una atracción.

### Cómo mantener unida la montura

`Rotor` y `Cabezal` son hijos directos de `Motor`. El primero solo gira sobre el eje vertical. El segundo combina ese giro con la inclinación de la montura. En la vista de Three.js, con el equipo armado, el cálculo se puede expresar así.

```js
rotor.rotation.y = giro
cabezal.rotation.set(balanceo, giro, cabeceo, 'YZX')
for (const pieza of [toro, montura, jinete]) {
  pieza.quaternion.copy(cabezal.quaternion)
  pieza.position.set(0, 0.20, 0).applyQuaternion(cabezal.quaternion).add(cabezal.position)
}
```

El desplazamiento de 0.20 corresponde a la diferencia entre los orígenes del toro y la articulación. Al rotar también ese vector, el toro sigue los dos travesaños del cabezal. En Blender, la misma diferencia se aplica sobre Z. Consulta [model.js](../../src/model.js) para la puesta en escena web y [camera.py](../ae/camera.py) para la toma nocturna.

## Cambiar el acabado

- `coat()` dibuja las manchas de los flancos y el lucero de la frente con ruido de varias escalas. Modifica la lista `spots` para cambiar su posición y tamaño.
- `maps()` calcula los mapas de normales del cuero, el pelo corto y el vinilo de la cama.
- `profile` y `skull` describen secciones transversales interpoladas con curvas de Catmull-Rom.
- `channel()`, `weld()`, `post()` y `rail()` definen la forma de los tubos inflados, los ribetes plateados, los postes y los travesaños.
- `occlusion()` estima la oclusión ambiental con 18 rayos por vértice. El radio de búsqueda es de 23 cm.

## Regenerar el modelo

Si editaste el modelo a mano, guarda primero una copia. El generador vuelve a escribir el archivo de Blender y el GLB. Desde la raíz del repositorio, con Blender 5.1 en el PATH, ejecuta

```sh
blender --background --factory-startup --python studio/blender/bravio.py
npm run modelo
```

Blender genera `tmp/modelo/bravio.glb` y empaqueta las texturas en JPEG. El comando de npm ejecuta gltfpack para crear `public/3d/bravio.glb` con compresión Meshopt, nombres de nodos y materiales, y pivotes editables por separado. El visor importa el decodificador con el módulo de Three.js. Usa la escena de Blender para editar la geometría original.

## Cartel de carga

Tras actualizar el GLB, genera la web con `npm run build` y deja `npm run preview` en ejecución. En una segunda terminal ejecuta `node studio/blender/cartel.mjs`. El script usa Chrome y el primer fotograma transparente de WebGL para generar `portada.webp` y `portada-m.webp`. También prepara la miniatura de cámara a partir del render de respaldo. Repite el build para incluir los cambios.

## Render de respaldo

Con las dependencias del sitio instaladas, ejecuta los dos comandos siguientes. El primero genera `public/3d/bravio.png` a 1600 × 1152 píxeles con transparencia y sombras. El segundo crea `public/3d/bravio.webp`, el archivo que utiliza el sitio. Puedes conservar el PNG fuera de `public` después de la conversión.

```sh
blender --background studio/blender/bravio.blend --python studio/blender/render.py
node studio/blender/webp.mjs
```

Añade `-- --solo` al comando de Blender para obtener también una toma del toro sobre su base en `tmp/modelo/solo.png`.
