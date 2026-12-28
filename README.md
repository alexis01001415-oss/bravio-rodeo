# Bravío · Renta de toro mecánico

[Visitar la web](https://alexis01001415-oss.github.io/bravio-rodeo/) · [Montaje 3D](https://alexis01001415-oss.github.io/bravio-rodeo/#toro) · [Cámara](https://alexis01001415-oss.github.io/bravio-rodeo/#accion) · [Cotizador](https://alexis01001415-oss.github.io/bravio-rodeo/#cotizar) · [Preguntas](https://alexis01001415-oss.github.io/bravio-rodeo/#preguntas)

Bravío es una marca ficticia de Ciudad de México. Para probar el recorrido, baja lentamente hasta el plano azul, arrastra el toro para cambiar el punto de vista y sigue bajando. Al llegar al teléfono, prueba invertir el desplazamiento a mitad de la toma. El menú y el pie esconden un reto de ocho segundos.

[![Portada de Bravío](studio/portada.jpg)](https://alexis01001415-oss.github.io/bravio-rodeo/)

La [guía de referencias](studio/referencias.md) reúne las nueve webs estudiadas, los artículos del equipo de Oryzo y varios ejercicios para experimentar con la puesta en escena.

## Ejecutar localmente

Con Node.js 24 y npm, ejecuta estos comandos desde la raíz.

```sh
npm ci
npm run dev
```

Abre la dirección que imprime Vite. Para servir una compilación de producción, ejecuta `npm run build` y después `npm run preview`. Cada envío a `main` publica el contenido de `dist/` en GitHub Pages con [esta acción](.github/workflows/pages.yml). Los archivos de estudio quedan en el repositorio, fuera de la descarga de la web.

## Ruta de estudio

| Archivo | Qué puedes modificar |
|---|---|
| [index.html](index.html) | Contenido, anclas y preguntas de la página única. La antigua ruta `preguntas.html` redirige a la sección correspondiente. |
| [style.css](src/style.css), [sections.css](src/sections.css) y [mobile.css](src/mobile.css) | Tipografías, colores, botones recortados, encuadres y ajustes para móvil. |
| [main.js](src/main.js), [shared.js](src/shared.js) y [game.js](src/game.js) | Entradas con GSAP, menú con Anime.js, sonido opcional y reto. |
| [assembly.js](src/assembly.js) | Textos y conversión de la distancia recorrida en etapas del montaje. |
| [model.js](src/model.js) | Iluminación, cámara de perspectiva, sombreado del plano, piezas y giro. |
| [motion.js](src/motion.js) y [polvo.js](src/polvo.js) | Galería horizontal, teléfono, sincronía de video, ilustraciones Lottie y partículas del pie. |
| [cotizador.js](src/cotizador.js) y [cotizador.css](src/cotizador.css) | Tarifas en MXN, pliegues del boleto y PDF vectorial generado en el navegador con jsPDF. |
| [contacto.js](src/contacto.js) | Cómo se convierte la cotización en un mensaje editable y un enlace de correo. |
| [Blender](studio/blender/README.md) | Escena editable, pivotes, materiales, generador en Python y exportación a GLB. |
| [After Effects](studio/ae/README.md) | Proyectos AEP, cámara, edición, animaciones vectoriales y puente local MCP. |

## Del plano a la montura

La sección combina un escenario fijo con CSS `sticky` y una trayectoria que ScrollTrigger convierte en valores entre 0 y 5.65. En [model.js](src/model.js) cada fila de `keys` describe un encuadre. Prueba cambiar el azimut de la fila 1.96 para ver el motor desde otro ángulo.

La función `blue` modifica el sombreado de los materiales de Three.js. Combina una cuadrícula sobre el objeto, la luz del contorno y un corte ascendente. Al cruzar el corte aparece el material de cada pieza. El inflable crece, el toro y la montura bajan hasta el eje y los controles y las bocinas entran por los lados. El arrastre modifica el ángulo de cámara. Las flechas del teclado funcionan con el visor enfocado.

![Montaje del equipo](public/3d/bravio.webp)

El GLB de 4.95 MB se solicita al aproximarse al montaje. El renderizado se detiene al terminar el movimiento. Sin WebGL 2 se muestra una imagen de Cycles. Si el sistema pide reducir el movimiento, el equipo aparece montado, se pueden leer los detalles por separado y el video se reproduce al tocar la imagen o al pulsar Intro.

## Del teléfono al ruedo

El teléfono y su interfaz son elementos HTML y CSS. En [motion.js](src/motion.js) la función `record` gira el marco, compensa el giro del video, dibuja el indicador de grabación y amplía la pantalla. En vertical el encuadre sigue la cabeza del toro y se abre para mostrar la cama desde arriba. El teléfono es una simulación y no accede a la cámara ni al micrófono.

La [toma de 6 segundos](public/media/rodeo.mp4) se produjo a 1920 × 1080 y 24 fps. Blender genera el recorrido nocturno alrededor del mismo modelo que se usa en la web. After Effects añade zoom, partículas y ondas. El MP4 tiene fotogramas clave cada cinco cuadros. Mientras se decodifica un cuadro, el navegador conserva la última posición solicitada para poder invertir la dirección del recorrido.

Sombrero, bota y herradura son animaciones de capas de forma de After Effects. Los [JSON de Lottie](public/lottie) se cargan al acercarse a la vista. Los scripts de producción permiten reconstruir la animación y sus curvas.

## Probar la cotización

Selecciona un evento infantil de cinco horas con luces y animador. El boleto, el PDF y el borrador deben indicar $8,000 MXN. Los precios y condiciones son ilustrativos. El formulario genera un borrador local para copiar o abrir en el cliente de correo. El destinatario queda libre. El sitio carece de servidor de reservas y de pasarela de pago.

Con Chrome instalado y el servidor de vista previa en el puerto 4173, ejecuta `npm test`. También puedes ejecutar `npm test -- https://alexis01001415-oss.github.io/bravio-rodeo/`. [Playwright](tests/smoke.mjs) prueba dos tamaños de pantalla, el giro, el video en ambos sentidos, las animaciones, la descarga del PDF, el borrador, los enlaces y la alternativa sin WebGL. Encontrarás las capturas y PDF de prueba en `tmp/qa`.

## Créditos

- La portada y las escenas de eventos son imágenes generadas para esta marca. La maquinaria es una interpretación visual del equipo y carece de especificaciones para construir u operar una atracción real. El video privado de referencia queda fuera del repositorio.
- La pista instrumental original se generó con Sound y empieza al activar el botón de audio.
- El logotipo es un trazado SVG. Anton, Fraunces, DM Sans e IBM Plex Mono se incluyen localmente mediante Fontsource.
- Para el equipo se consultaron [GS Engineering](https://www.rodeosales.co.uk/pages/gs-engineering), [U-Rides](https://rodeobull.en.made-in-china.com/product/joMJXANgAect/China-Rodeo-Bull-Amusement-Royal-Mechanical-Bull-Rodeo-From-Party-Fun.html) y [Galaxy Multi Rides](https://galaxymultirides.com/buy-rides-games/deluxe-mechanical-bull/).
- Para el ritmo de las escenas se estudiaron los recorridos de producto de [Apple](https://www.apple.com/iphone-18-pro/) y las galerías de [Three.js](https://www.awwwards.com/websites/three-js/) y [scroll](https://www.awwwards.com/websites/scrolling/) de Awwwards.
