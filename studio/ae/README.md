# Bravío en After Effects

Los proyectos se crearon en Adobe After Effects 27.0.1 para Windows. La web ya incluye el vídeo, su cartel y las tres animaciones del montaje. Para usarlos en la página basta con los archivos de `public`.

## Qué abrir

- **Bravio-rodeo.aep** contiene la composición `RODEO` de 6 segundos a 24 fps y 1920 × 1080. La cámara recorre la arena nocturna de Blender con los cinco personajes de [Microsoft Rocketbox](../gente/README.md), asciende hasta la vista cenital del inflable cuadrado y regresa al hocico. El toro, el jinete y la montura comparten el pivote del motor para el movimiento de cabeceo, balanceo y giro. After Effects añade el segundo movimiento de zoom, tres planos de partículas y dos ondas cuadradas con esquinas redondeadas sincronizadas con el cenit. Los marcadores de la composición identifican los cambios de plano. Conserva **pase.mp4** junto al proyecto para que Adobe pueda localizar el material original.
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

Si quieres cambiar la trayectoria de la cámara, edita la tabla `marks` de `camera.py`. Sus columnas corresponden al fotograma, radio de la órbita, azimut, altura, punto de interés, distancia focal, inclinación y apertura. Antes de renderizar en Blender, descarga los [avatares de Rocketbox](../gente/README.md) y genera la toma con `--cine`.

La cámara importa `tmp/gente/rodaje.glb` y comprueba que los cinco esqueletos cubran la toma completa. La inclinación del toro y las reacciones del jinete usan las mismas curvas de [monta.py](../gente/monta.py). El operador y los tres espectadores llevan sus gestos en el archivo de rodaje. El primer cuadro de la toma corresponde al fotograma 1 de Blender y el último al 144. El teléfono, su visor y el reencuadre para pantallas verticales se controlan en [iphone.js](../../src/iphone.js).

Cycles usa 21 muestras de forma predeterminada. Para repetir el pase de esta revisión usa 17. Si añades `-- 1 35 86 139` al comando de `camera.py`, Blender guarda solo esos cuatro cuadros en `tmp/ae/lookdev`. El rodaje completo usa la escena 3D en memoria y reemplaza los archivos generados. Si solo cambió la animación, puedes renderizar con el AEP existente. Ejecuta `bridge.py rodeo` y `portable.py` únicamente para reconstruir el proyecto a partir del JSX. Conserva una copia de cualquier edición manual antes de hacerlo.

```powershell
& .\studio\gente\originales.ps1
$blender = "C:/Program Files/Blender Foundation/Blender 5.1/blender.exe"
$env:SAMPLES = '17'
& $blender -b --factory-startup --python-exit-code 1 -P studio/gente/actores.py -- --cine
& $blender -b --factory-startup studio/blender/bravio.blend --python-exit-code 1 -P studio/ae/camera.py
& $py studio/ae/encode.py source
& $py studio/ae/bridge.py render
& $py studio/ae/encode.py web
```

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

Las cinco animaciones de la galería horizontal se generan desde los SVG originales de `public/art`. El script [carteles.py](carteles.py) separa papel, rayos, destellos e ilustraciones. Para regenerar los JSON ejecuta `python studio/ae/carteles.py`. [motion.js](../../src/motion.js) sincroniza los 91 cuadros de cada cartel con su posición horizontal mediante `goToAndStop`. Los AEP contienen la composición del video y las tres animaciones de la sección de montaje. Los carteles tienen su propia fuente en Python y SVG.
