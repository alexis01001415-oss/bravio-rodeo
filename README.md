# Bravío · Renta de toro mecánico

[Visitar Bravío](https://alexis01001415-oss.github.io/bravio-rodeo/) · [Abrir el montaje 3D](https://alexis01001415-oss.github.io/bravio-rodeo/#toro) · [Ver el video](public/media/rodeo.mp4) · [Preguntas frecuentes](https://alexis01001415-oss.github.io/bravio-rodeo/preguntas.html)

Bravío es una marca ficticia de renta de toros mecánicos en la Ciudad de México. La página combina un cartel de rodeo, un montaje técnico en seis etapas, un recorrido de cámara, tres ilustraciones animadas y un cotizador que genera un PDF local. Los precios, medidas y condiciones son de ejemplo. No se recopilan solicitudes, pagos ni reservas. El modelo es visual y carece de especificaciones de ingeniería para construir u operar una atracción real.

![Montaje completo de Bravío](public/3d/bravio.webp)

## Ejecutar localmente

Con Node.js 24 y npm, ejecuta los siguientes comandos en la raíz.

```sh
npm ci
npm run dev
```

Abre la URL local que imprime Vite. Para probar la versión de producción, ejecuta `npm run build` y luego `npm run preview`. El sitio usa rutas relativas y se despliega desde `dist/` al hacer push a `main` mediante [GitHub Actions](.github/workflows/pages.yml). Las fuentes de producción de Blender y After Effects quedan disponibles en el repositorio y fuera de la descarga del sitio.

## Ruta de estudio

| Archivo | Qué puedes modificar |
|---|---|
| [index.html](index.html) y [preguntas.html](preguntas.html) | Orden de secciones, contenido, anclas y preguntas |
| [style.css](src/style.css), [sections.css](src/sections.css) y [mobile.css](src/mobile.css) | Colores, tipografía, grano de impresión, escenarios fijos y adaptación móvil |
| [main.js](src/main.js), [shared.js](src/shared.js) y [game.js](src/game.js) | Entradas con GSAP, navegación con Anime.js, música opcional y reto de ocho segundos |
| [assembly.js](src/assembly.js) | Textos, botones y conversión del desplazamiento en seis etapas |
| [model.js](src/model.js) | Luces, cámara ortográfica, malla de dibujo, interpolación de piezas y giro mediante puntero o teclado |
| [motion.js](src/motion.js) | Sincronización de video, reproducción manual y animaciones Lottie |
| [cotizador.js](src/cotizador.js) | Tarifas en MXN, desglose y PDF vectorial con jsPDF |
| [studio/blender](studio/blender/README.md) | Escena editable, siete piezas, pivotes, materiales, generador en Python y exportación a GLB |
| [studio/ae](studio/ae/README.md) | Proyectos de After Effects, cámara, edición, animaciones vectoriales y puente local MCP |

### Cómo se arma

La sección usa una escena fija con CSS `sticky`. ScrollTrigger convierte la distancia recorrida en un número entre 0 y 5. Cada pieza tiene una copia en líneas azules y otra con materiales. En [model.js](src/model.js), la curva de cada etapa reduce la opacidad de la primera y coloca la segunda. Las listas de ángulo, altura y encuadre controlan la cámara. Los botones permiten saltar entre etapas y las flechas izquierda y derecha giran la escena cuando tiene foco.

El GLB de 3.65 MB se solicita al aproximarse al montaje. El renderizado descansa cuando termina el movimiento. Sin WebGL 2 se muestra un render de Cycles. Con movimiento reducido se cambia de etapa manualmente y se conserva el reproductor de video.

### Cómo se mueve la cámara

El video de seis segundos consta de 144 fotogramas a 24 fps. El pase orbital se genera en Blender y se termina en After Effects con zoom, partículas y ondas. Para que la búsqueda bidireccional sea rápida, el MP4 tiene fotogramas clave cada cuatro cuadros. Al hacer scroll se conserva la última posición solicitada mientras el navegador termina de decodificar la anterior. El botón de reproducción y la barra funcionan independientemente del scroll.

Las ilustraciones de sombrero, bota y herradura se dibujaron y animaron con capas de forma en After Effects y se exportaron a Lottie mediante scripts específicos del proyecto. Las curvas se guardan en los [JSON](public/lottie). La guía de After Effects explica cómo regenerarlos.

### Pruebas

Con Chrome instalado y el servidor de vista previa en el puerto 4173, ejecuta `npm test`. También puedes ejecutar `npm test -- https://alexis01001415-oss.github.io/bravio-rodeo/`. Playwright revisa dos tamaños de pantalla, las interacciones, el giro y los pasos, el video en ambos sentidos, los tres Lottie, los importes, la descarga del PDF y la navegación de preguntas. Guarda capturas y PDF de prueba en `tmp/qa`.

## Dirección visual y referencias

- El cartel de portada y la fotografía de eventos se generaron para esta marca. La portada es arte promocional. El objeto manipulable y el video usan la [misma escena tridimensional original](studio/blender/bravio.blend).
- La pista instrumental original fue generada con Sound y empieza únicamente al activar el botón de audio.
- El sistema tipográfico combina Anton, Alfa Slab One, DM Sans e IBM Plex Mono. Las fuentes se incluyen localmente mediante Fontsource.
- Para la forma del equipo se consultaron [GS Engineering](https://www.rodeosales.co.uk/pages/gs-engineering), [U-Rides](https://rodeobull.en.made-in-china.com/product/joMJXANgAect/China-Rodeo-Bull-Amusement-Royal-Mechanical-Bull-Rodeo-From-Party-Fun.html) y [Galaxy Multi Rides](https://galaxymultirides.com/buy-rides-games/deluxe-mechanical-bull/).
- Para el ritmo del desplazamiento y la puesta en escena se tomaron como referencia los [recorridos de producto de Apple](https://www.apple.com/iphone-18-pro/) y las galerías de [Three.js](https://www.awwwards.com/websites/three-js/) y [scroll](https://www.awwwards.com/websites/scrolling/) de Awwwards.
