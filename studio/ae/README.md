# Bravío en After Effects

Los proyectos se crearon en Adobe After Effects 27.0.1 para Windows. La web ya incluye el vídeo, su cartel y las tres animaciones del montaje. Para usarlos en la página basta con los archivos de `public`.

## Qué abrir

- **Bravio-rodeo.aep** contiene la composición `RODEO` de 6 segundos a 24 fps y 1920 × 1080. La cámara camina desde el andador hasta la entrada del inflable. El reencuadre fino y cuatro marcadores se editan en After Effects. Conserva **pase.mp4** junto al proyecto para que Adobe pueda localizar el material original.
- **Bravio-lottie.aep** contiene las composiciones `bota`, `sombrero` y `herradura`, con trazados editables y curvas de posición, rotación y escala. Cada una mide 320 × 320 y dura tres segundos a 30 fps. El fondo de composición sirve de referencia. El resultado para web es transparente.

## Volver a producir los archivos

Se probó con Python 3.13, Blender 5.1 y After Effects 2027. Desde la raíz del repositorio, en PowerShell, prepara un entorno independiente.

```powershell
python -m venv tmp/ae/.venv
$py = "tmp/ae/.venv/Scripts/python.exe"
& $py -m pip install -r studio/ae/requirements.txt
```

`bridge.py` abre un servidor MCP local por entrada y salida estándar. Sus dos herramientas se limitan a crear los proyectos de esta carpeta o renderizar `RODEO`. Si recibe un trabajo por argumento, su cliente MCP arranca el servidor, solicita el trabajo y cierra la sesión. After Effects se ejecuta en un proceso independiente sin interfaz. El puente no registra servicios persistentes.

Para renderizar el AEP existente y comprimir los 144 fotogramas, ejecuta estos dos comandos. La compresión web usa H.264, coloca los metadatos al principio del MP4 e inserta un fotograma clave cada cinco cuadros para que el desplazamiento de la página responda en ambas direcciones.

```powershell
& $py studio/ae/bridge.py render
& $py studio/ae/encode.py web
```

## El patio y las dos cámaras

[patio.py](patio.py) construye en Blender una unidad ficticia con casas de dos niveles, zaguanes con protecciones, tinacos, plantas y un patio común al sol. La geometría y los materiales se generan en memoria de forma reproducible a partir de [bravio.blend](../blender/bravio.blend). Las fotos publicadas por [El Sol de Toluca](https://oem.com.mx/elsoldetoluca/local/asi-son-las-viviendas-que-construye-el-infonavit-27444819) y [El Sol de Morelia](https://oem.com.mx/elsoldemorelia/local/ya-no-pases-frio-remodela-tu-casa-con-mejoravit-13310688) sirvieron como referencia arquitectónica. Todas las fachadas se modelaron para Bravío.

En [camera.py](camera.py), `take()` anima el encuadre horizontal de teléfono con un vaivén de paso, alabeo de muñeca y un ajuste de focal. `motor()` aplica giro al rotor e inclinación al cabezal y la montura. La base y el inflable permanecen en su sitio. Los ángulos y tiempos se eligieron para esta demostración gráfica. [iphone.js](../../src/iphone.js) muestra el vídeo en la web.

El recorrido para familias usa `sequence()`, con el toro quieto. En cada fila de `keys` se indican el número de fotograma desde cero, la posición de la cámara, el punto al que mira y su distancia focal. Los cuadros 00–05 presentan el acceso, 11–16 la cama, 23–27 el agarre, 34–38 la consola y 45–49 la vista general. Los tramos intermedios interpolan la cámara. El navegador solo recibe las imágenes comprimidas y el vídeo, sin la geometría del entorno.

## Rehacer la toma y los planos del recorrido

Estos comandos sustituyen las salidas generadas, incluido el proyecto AEP si lo reconstruyes. Conserva una copia de cualquier edición manual. Para obtener solo vistas previas, añade `-- 1 35 49` al comando de Blender. Los PNG irán a `tmp/ae/lookdev`. La variable opcional `PATIO_BLEND` permite indicar una ruta absoluta para guardar el patio y la cámara como un archivo de Blender independiente.

```powershell
$blender = "C:/Program Files/Blender Foundation/Blender 5.1/blender.exe"
$env:SAMPLES = '13'
& $blender -b --factory-startup studio/blender/bravio.blend --python-exit-code 1 -P studio/ae/camera.py
& $py studio/ae/encode.py source
& $py studio/ae/bridge.py rodeo
& $py studio/ae/portable.py
& $py studio/ae/bridge.py render
& $py studio/ae/encode.py web

$env:SECUENCIA = '1'
$env:SAMPLES = '14'
& $blender -b --factory-startup studio/blender/bravio.blend --python-exit-code 1 -P studio/ae/camera.py
Remove-Item Env:SECUENCIA, Env:SAMPLES
node studio/ae/seguridad.mjs
```

El último paso usa la dependencia `sharp` del proyecto para crear 50 WebP de 1080 × 810 en `public/seguridad`. Instala las dependencias con `npm ci` si aún no lo has hecho.

`portable.py` prepara esta versión del proyecto para redistribución. Sustituye las rutas locales del metraje y del directorio de salida por referencias genéricas, conservando los vínculos relativos. Si renderizas desde la interfaz de Adobe, elige una carpeta de salida propia.

## Trazados y Lottie

`trazos.py` define las ilustraciones y convierte los perfiles en curvas Bézier para `trazos.json`. `lottie.jsx` crea y anima las capas de forma en After Effects. Al terminar lee los fotogramas clave de cada propiedad y guarda una copia en los comentarios de capa. `export.py` combina las curvas de movimiento guardadas en el AEP con los trazados compartidos para generar los JSON de Lottie. Este exportador está dedicado a las tres piezas de Bravío. Para regenerar el conjunto, modifica los trazos en Python y la animación en JSX antes de ejecutar la secuencia.

```powershell
& $py studio/ae/trazos.py
& $py studio/ae/bridge.py lottie
& $py studio/ae/export.py
```

Los cambios hechos a mano en el panel de animación de Adobe no actualizan automáticamente la copia de las claves en los comentarios. Para exportar esas modificaciones puedes usar un exportador de Lottie compatible con After Effects.

## Carteles animados de eventos

Las cinco animaciones de la galería horizontal se generan desde los SVG originales de `public/art`. El script [carteles.py](carteles.py) separa papel, rayos, destellos e ilustraciones. Para regenerar los JSON ejecuta `python studio/ae/carteles.py`. [motion.js](../../src/motion.js) controla la reproducción de cada cartel al entrar en la galería. Los AEP contienen la composición del video y las tres animaciones de la sección de montaje. Los carteles tienen su propia fuente en Python y SVG.