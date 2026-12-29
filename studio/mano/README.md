# Mano derecha del teléfono

[El archivo de producción](../../public/3d/mano.glb) conserva el esqueleto y un clip llamado `Tocar`. [Three.js](../../src/hand.js) interpola la llegada de la mano, el apoyo del índice y la extensión de la muñeca. Al retroceder el scroll se recorren las mismas poses en sentido inverso.

## Malla, articulaciones y licencia

La mano parte de la [malla de MakeHuman MPFB](https://github.com/makehumancommunity/mpfb2/blob/33c2ef9af463d4e3c245026dfb5e27902584102c/src/mpfb/data/3dobjs/base.obj), el [esqueleto estándar y sus pesos](https://github.com/makehumancommunity/mpfb2/tree/33c2ef9af463d4e3c245026dfb5e27902584102c/src/mpfb/data/rigs/standard). La [sección C de la licencia de MPFB](https://github.com/makehumancommunity/mpfb2/blob/33c2ef9af463d4e3c245026dfb5e27902584102c/LICENSE.md) recoge la cesión de estos recursos bajo [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/deed.es).

El mapa de color procede de `skins/young_asian_male/young_lightskinned_male_diffuse3.png` en el [paquete oficial de recursos de MakeHuman](https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html), publicado también bajo CC0. [El equipo confirma el permiso de reutilización](https://static.makehumancommunity.org/mpfb/faq/build_other_chargen.html). El GLB solo contiene la mano derecha, parte del antebrazo y la manga. Las fuentes de MakeHuman quedan fuera de la carpeta pública.

## Cómo se construye el gesto

[pose.py](pose.py) toma los centros de las articulaciones del modelo en reposo y conserva 21 huesos. Hay tres falanges por dedo, cuatro metacarpianos, la muñeca y el antebrazo. El script ajusta el largo del índice y sus pivotes para la vista en escorzo. También modela los tendones, los nudillos, la mezclilla, las costuras y el broche. [prepara.mjs](prepara.mjs) recorta las dos islas UV de piel, sombrea las uñas y deja un margen en los bordes para la reducción de textura.

El origen de cada pose coincide con el punto más bajo de la yema. La pantalla se sitúa en XY y la cámara mira desde +Z. La malla está en metros. El índice es el dedo 2 y la falange de contacto se llama `finger2-3.R` en Blender. El giro de muñeca alrededor de Z mantiene la yema sobre la coordenada indicada por [iphone.js](../../src/iphone.js). La presión hace avanzar el clip hasta su punto medio. El gesto de desbloqueo añade la extensión final. La iluminación del dorso y el tejido responde al giro en Three.js.

## Regenerar en Windows

Desde la raíz y con las dependencias de npm instaladas, ejecuta en PowerShell los siguientes comandos. El paquete de origen ocupa unos 267 MB y se descarga en `tmp/mano10`. El generador comprueba la huella SHA-256 de las cuatro fuentes y llama a `node` y `gltfpack` durante la exportación.

```powershell
$carpeta = 'tmp/mano10'
New-Item -ItemType Directory -Force $carpeta | Out-Null
$mpfb = 'https://raw.githubusercontent.com/makehumancommunity/mpfb2/33c2ef9af463d4e3c245026dfb5e27902584102c/src/mpfb/data'
Invoke-WebRequest -Uri "$mpfb/3dobjs/base.obj" -OutFile "$carpeta/base.obj"
Invoke-WebRequest -Uri "$mpfb/rigs/standard/rig.default.json" -OutFile "$carpeta/rig.default.json"
Invoke-WebRequest -Uri "$mpfb/rigs/standard/weights.default.json" -OutFile "$carpeta/weights.default.json"
curl.exe -fL 'https://files.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip' -o "$carpeta/original.zip"
tar.exe -xf "$carpeta/original.zip" -C $carpeta 'skins/young_asian_male/young_lightskinned_male_diffuse3.png'
& 'C:\Program Files\Blender Foundation\Blender 5.1\blender.exe' --background --factory-startup --python-exit-code 1 --python studio/mano/pose.py
node tests/mano.mjs
```

Blender evalúa 13 fotogramas antes de exportar y comprueba el contacto y las intersecciones de la piel. [La prueba de Three.js](../../tests/mano.mjs) se puede ejecutar por separado con el GLB ya publicado. Descomprime el modelo, recorre 33 posiciones del clip y verifica qué falange toca primero el cristal, cuánto se desvía del objetivo y si el gesto vuelve a la misma pose.
