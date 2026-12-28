# Mano derecha para el gesto del teléfono

[mano.glb](../../public/3d/mano.glb) se anima a partir de tres poses preparadas en Blender. La forma base `Apoyar` coloca la yema del índice contra el cristal. `Levantar` cambia la flexión del índice, los otros nudillos y el pulgar al soltar la pantalla. `Deslizar` ajusta el gesto cuando la barra de inicio sube. Las uñas y el puño siguen la misma interpolación reversible al retroceder con el scroll.

## Fuentes, cambios y licencia

El modelo original [3D Human Hand Model de WillItBlender](https://willitblender.dev/assets/1fda09d0-bcdd-4696-a555-aff3022443ea) se distribuye bajo [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/deed.es). El generador evalúa el esqueleto de 37 huesos, las cadenas de cada dedo y los huesos auxiliares de volumen con tres configuraciones. Al exportar guarda dos conjuntos de diferencias entre vértices que se interpolan en Three.js. El esqueleto queda en el original y las poses son editables en `gesture()`.

También se revisaron la [mano articulada de Elena FF](https://sketchfab.com/3d-models/rigged-hand-eae97cc2a742413cb5338ab942b12c1e), las [manos para VR de PolyOne](https://sketchfab.com/3d-models/free-pack-vr-hands-rigged-b3b8309e59c748e3956531c8f57dd233) y [Hands Rigged de Blend Swap](https://blendswap.com/blend/22269). El rig de WillItBlender permitió ajustar el volumen de las articulaciones y controlar las uñas por separado.

La textura procede de [Hand male both sides.jpg](https://commons.wikimedia.org/wiki/File:Hand_male_both_sides.jpg) de Sciencia58 (2021), publicada con [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Recortamos la zona dorsal de la mano, extendimos el color de los bordes, adaptamos las coordenadas de cada falange a la mano derecha y usamos parte de la fotografía para las uñas. El archivo `mano.glb` y su textura adaptada se distribuyen con esa misma licencia. El campo `asset.copyright` contiene los créditos y los enlaces correspondientes.

[pose.py](pose.py) articula el esqueleto en Blender, mapea la fotografía mediante una interpolación por placa delgada sobre el dorso en reposo, modela los pliegues y los nudillos y reduce la geometría. [prepara.mjs](prepara.mjs) genera el atlas fotográfico que la malla usa para el color y el relieve de la piel. El sombreado de los pliegues y la oclusión de los dedos van en los colores por vértice. La manga de mezclilla, el puño, los pespuntes y el broche de latón se generaron para esta escena. La sarga se calcula en el shader. La [iluminación en Three.js](../../src/hand.js) añade una luz de contorno cálida y un reflejo más definido en la uña.

## Colocación en Three.js

- El origen `(0, 0, 0)` coincide con la superficie de la yema. Sitúa ese punto sobre el control que se toca.
- La pantalla ocupa el plano XY. +X apunta a la derecha, +Y hacia arriba y +Z hacia la cámara. El dorso y la uña del índice se ven desde +Z.
- Las unidades son metros. El ancho del índice es de unos 16 mm. La manga se prolonga fuera del cuadro para dejar girar la muñeca sin exponer el corte.
- Si el encuadre requiere inclinar la mano, un giro sobre Z conserva el contacto con la pantalla.

## Regeneración

Desde la raíz del proyecto, con las dependencias de npm instaladas, PowerShell y Blender 5.1, descarga el original y ejecuta el script. Los archivos intermedios quedan en `tmp/dedo/`, excluido del repositorio.

```powershell
New-Item -ItemType Directory -Force tmp/dedo | Out-Null
Invoke-WebRequest -Uri 'https://willitblender.dev/api/public/download/1fda09d0-bcdd-4696-a555-aff3022443ea' -OutFile 'tmp/dedo/model.glb'
Invoke-WebRequest -Uri 'https://upload.wikimedia.org/wikipedia/commons/7/7e/Hand_male_both_sides.jpg' -OutFile 'tmp/dedo/male.jpg'
node studio/mano/prepara.mjs
& 'C:\Program Files\Blender Foundation\Blender 5.1\blender.exe' -b --factory-startup --python-exit-code 1 --python studio/mano/pose.py
```

Los dos scripts comprueban las huellas SHA-256 de los archivos originales. El GLB resultante tiene 58 004 triángulos, tres materiales y dos claves de forma. El script llama al ejecutable local `gltfpack` para comprimirlo con Meshopt y repone los créditos en el encabezado. El archivo de distribución pesa 786 436 bytes. La fotografía está orientada para el encuadre de la cámara del teléfono. En una vista lateral extrema pueden apreciarse zonas de textura estirada en los bordes del pulgar y la muñeca.
