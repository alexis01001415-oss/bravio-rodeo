# Mano derecha para el gesto del teléfono

[mano.glb](../../public/3d/mano.glb) es una malla 3D en pose fija. El índice se apoya en la pantalla, los tres dedos restantes se flexionan y el pulgar queda visible a la izquierda. La animación puede mover o girar toda la mano alrededor del punto de contacto.

## Fuentes, cambios y licencia

El modelo original [3D Human Hand Model de WillItBlender](https://willitblender.dev/assets/1fda09d0-bcdd-4696-a555-aff3022443ea) se distribuye bajo [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/deed.es). La malla conserva el índice extendido y los otros dedos flexionados. La posición parte del esqueleto de WillItBlender y se fija en Blender antes de la exportación.

La textura procede de [Hand male both sides.jpg](https://commons.wikimedia.org/wiki/File:Hand_male_both_sides.jpg) de Sciencia58 (2021), publicada con [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Recortamos la zona dorsal de la mano, extendimos el color de los bordes, adaptamos las coordenadas de cada falange a la mano derecha y usamos parte de la fotografía para las uñas. El archivo `mano.glb` y su textura adaptada se distribuyen con esa misma licencia. El campo `asset.copyright` contiene los créditos y los enlaces correspondientes.

[pose.py](pose.py) articula el esqueleto en Blender, prolonga el antebrazo a partir del contorno de la muñeca, modela los pliegues y los nudillos, y reduce la geometría. [prepara.mjs](prepara.mjs) genera el atlas fotográfico que la malla usa para el color y el relieve de la piel. El sombreado de los pliegues y la oclusión de los dedos van en los colores por vértice. El puño lleva una pulsera de cuero, pespuntes y tres remaches modelados sobre una sección elíptica. La [iluminación en Three.js](../../src/hand.js) añade una luz de contorno cálida y un reflejo más definido en la uña.

## Colocación en Three.js

- El origen `(0, 0, 0)` coincide con la superficie de la yema. Sitúa ese punto sobre el control que se toca.
- La pantalla ocupa el plano XY. +X apunta a la derecha, +Y hacia arriba y +Z hacia la cámara. El dorso y la uña del índice se ven desde +Z.
- Las unidades son metros. El ancho del índice es de unos 16 mm. Desde el contacto hasta el extremo del antebrazo hay unos 36 cm en la proyección frontal.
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

Los dos scripts comprueban las huellas SHA-256 de los archivos originales. El GLB resultante tiene 37.708 triángulos y tres materiales. La fotografía está orientada para el encuadre de la cámara del teléfono. En una vista lateral extrema pueden apreciarse zonas de textura estirada en los bordes del pulgar y la muñeca.
