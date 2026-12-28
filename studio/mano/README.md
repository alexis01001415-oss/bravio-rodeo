# Mano derecha para el gesto del teléfono

[mano.glb](../../public/3d/mano.glb) es una malla 3D en pose fija. El índice se apoya en la pantalla, los tres dedos restantes se flexionan y el pulgar queda visible a la izquierda. La animación puede mover o girar toda la mano alrededor del punto de contacto.

## Fuente y crédito

El modelo original [3D Human Hand Model de WillItBlender](https://willitblender.dev/assets/1fda09d0-bcdd-4696-a555-aff3022443ea) se distribuye bajo [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/deed.es). La licencia permite adaptar y redistribuir la malla, incluido el uso comercial. Se conserva el crédito en el campo `asset.copyright` del GLB.

[pose.py](pose.py) articula el esqueleto en Blender, prolonga el antebrazo a partir del contorno de la muñeca, modela los pliegues y los nudillos, y reduce la geometría. El color de la piel, la oclusión ambiental, la lúnula y el borde claro de las uñas se guardan por vértice. Los dos materiales PBR responden a las luces de Three.js. El GLB es autónomo y prescinde del esqueleto de edición, de texturas externas y de decodificadores adicionales.

## Colocación en Three.js

- El origen `(0, 0, 0)` coincide con la superficie de la yema. Sitúa ese punto sobre el control que se toca.
- La pantalla ocupa el plano XY. +X apunta a la derecha, +Y hacia arriba y +Z hacia la cámara. El dorso y la uña del índice se ven desde +Z.
- Las unidades son metros. El ancho del índice es de unos 16 mm. Desde el contacto hasta el extremo del antebrazo hay unos 36 cm en la proyección frontal.
- Si el encuadre requiere inclinar la mano, un giro sobre Z conserva el contacto con la pantalla.

## Regeneración

Desde la raíz del proyecto, con PowerShell y Blender 5.1 instalado, descarga el original y ejecuta el script. Los archivos intermedios quedan en `tmp/dedo/`, excluido del repositorio.

```powershell
New-Item -ItemType Directory -Force tmp/dedo | Out-Null
Invoke-WebRequest -Uri 'https://willitblender.dev/api/public/download/1fda09d0-bcdd-4696-a555-aff3022443ea' -OutFile 'tmp/dedo/model.glb'
& 'C:\Program Files\Blender Foundation\Blender 5.1\blender.exe' -b --factory-startup --python-exit-code 1 --python studio/mano/pose.py
```

El script comprueba la huella SHA-256 del original antes de aplicar las rotaciones. Esta versión usa `945e7e477c3a1f0a3c3aa2df2a1f4e1db22e0efbab6d6092973807236fcc3cfb`.
