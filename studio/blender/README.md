# Bravío en Blender

Abre `bravio.blend` en Blender 5.1. El archivo incluye las siete piezas, ocho materiales y una textura de normales empaquetada. El color de cada vértice está en `COLOR_0`. Usa la vista previa de materiales para verlo.

La [mecánica de GS Engineering](https://www.rodeosales.co.uk/pages/gs-engineering) y la [arena circular con pupitre de U-Rides](https://rodeobull.en.made-in-china.com/product/joMJXANgAect/China-Rodeo-Bull-Amusement-Royal-Mechanical-Bull-Rodeo-From-Party-Fun.html) sirvieron de referencias visuales. Toda la geometría y el grano de la superficie se generan localmente. Las dimensiones son una elección artística de este proyecto ficticio.

## Cómo funciona el montaje

En Blender, el eje vertical es Z. En Three.js es Y. La cabeza apunta hacia −X en ambos casos. Una unidad equivale a un metro.

| Nodo GLB | Contenido | Pivote en Three.js |
| --- | --- | --- |
| Motor | Placas, tornillos, fuelles y mangueras | (0, 0, 0) |
| Inflable | Cama de 5 m de diámetro con gajos radiales, estrellas y acceso | (0, 0, 0) |
| Toro | Cuerpo acolchado, cara, astas, argolla y paliacate | (0, 1.02, 0) |
| Montura | Cuero, cinchas, estribos y lazo | (0, 1.02, 0) |
| Control | Pupitre, palanca, monitor y botones | (0, 0, 0) |
| BocinaL y BocinaR | Dos altavoces sobre pedestal | (0, 0, 0) |

Para simular la monta, aplica la misma rotación a `Toro` y `Montura`. Para ver el detalle de la cara en Three.js, sitúa la cámara en `(-4, 2.35, 2.75)` y usa `lookAt(-0.17, 1.42, 0)`.

## Regenerar el modelo

Si editaste a mano el modelo, guarda primero una copia. El generador vuelve a escribir el archivo de Blender y el GLB. Desde la raíz del repositorio, con Blender 5.1 en el PATH, ejecuta

```sh
blender --background --factory-startup --python studio/blender/bravio.py
```

El archivo `public/3d/bravio.glb` es glTF 2.0 y se carga con GLTFLoader sin decodificadores adicionales. La exportación original tiene 120 856 triángulos, 62 521 vértices y 25 primitivas. Las tangentes se calculan durante la visualización para reducir la descarga.

## Render de respaldo

Este comando usa Cycles para crear `public/3d/bravio.png` a 1500 × 1080 píxeles con transparencia y sombras. Convierte ese PNG a WebP para actualizar la imagen en la página.

```sh
blender --background studio/blender/bravio.blend --python studio/blender/render.py
```

Añade `-- --solo` al final para obtener otra toma del toro con su base en `tmp/modelo/solo.png`.
