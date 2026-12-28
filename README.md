# Bravío · Renta de toro mecánico

[Visitar la web](https://alexis01001415-oss.github.io/bravio-rodeo/) · [Montaje 3D](https://alexis01001415-oss.github.io/bravio-rodeo/#toro) · [Cámara](https://alexis01001415-oss.github.io/bravio-rodeo/#accion) · [Cotizador](https://alexis01001415-oss.github.io/bravio-rodeo/#cotizar) · [Preguntas](https://alexis01001415-oss.github.io/bravio-rodeo/#preguntas)

Bravío es una marca ficticia de Ciudad de México. El sitio funciona sin sonido. Espera a que se dibuje la marca, pasa el puntero por el toro del encabezado y baja lentamente hasta el plano azul. Puedes arrastrar el modelo para verlo desde otro ángulo. Al llegar al teléfono, prueba invertir el desplazamiento a mitad de la toma. El menú y el pie esconden un reto de ocho segundos.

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
| [style.css](src/style.css), [sections.css](src/sections.css) y [mobile.css](src/mobile.css) | Tipografías, colores, encuadres y ajustes para móvil. |
| [main.js](src/main.js), [shared.js](src/shared.js) y [game.js](src/game.js) | Menú con Anime.js y reto de ocho segundos. |
| [intro.js](src/intro.js) y [rancho.css](src/rancho.css) | Firma animada, ojos y llamas del toro, cartel y botones de cuero con costuras. |
| [iphone.js](src/iphone.js) y [iphone.css](src/iphone.css) | Gesto de desbloqueo, verificación simulada, cámara, giro y reencuadre de video. |
| [assembly.js](src/assembly.js) | Textos y conversión de la distancia recorrida en etapas del montaje. |
| [model.js](src/model.js) | Iluminación, cámara de perspectiva, sombreado del plano, piezas y giro. |
| [motion.js](src/motion.js) y [polvo.js](src/polvo.js) | Álbum de carteles, ilustraciones Lottie y partículas interactivas del paisaje. |
| [cotizador.js](src/cotizador.js) y [cotizador.css](src/cotizador.css) | Tarifas en MXN, pliegues del boleto y PDF vectorial generado en el navegador con jsPDF. |
| [contacto.js](src/contacto.js) | Cómo se convierte la cotización en un mensaje editable y un enlace de correo. |
| [Blender](studio/blender/README.md) | Escena editable, pivotes, materiales, generador en Python y exportación a GLB. |
| [After Effects](studio/ae/README.md) | Proyectos AEP, cámara, edición, animaciones vectoriales y puente local MCP. |

## Del sello a la portada

El sello del preloader es el mismo SVG que luego queda fijo en la cabecera. GSAP recorre los contornos de cada letra con `strokeDashoffset` y devuelve el grupo a su escala y posición naturales. El porcentaje estima la preparación de la primera vista según el avance del GLB, la carga tipográfica, las letras y el primer fotograma. Con una red lenta, la portada puede aparecer con un render de respaldo mientras termina de descargarse el modelo. Los enlaces internos y el modo de movimiento reducido omiten la introducción.

En las primeras dos alturas de pantalla, el objeto de la portada realiza un giro completo. El fondo de papel se recoge en un círculo y el plano se dibuja por altura. El mismo círculo aparece al desbloquear el teléfono. El cielo del fondo de pantalla vuelve a aparecer a gran escala en el pie.

## Del plano a la montura

La sección combina un escenario fijo con CSS `sticky` y una trayectoria que ScrollTrigger convierte en valores entre 0 y 5.65. En [model.js](src/model.js) cada fila de `keys` describe un encuadre. Prueba cambiar el azimut de la fila 1.96 para ver el motor desde otro ángulo.

La función `blue` modifica el sombreado de los materiales de Three.js. Combina una cuadrícula sobre el objeto, la luz del contorno y un corte ascendente. Al cruzar el corte aparece el material de cada pieza. El inflable crece, el toro y la montura bajan hasta el eje y los controles y las bocinas entran por los lados. El arrastre modifica el ángulo de cámara. Las flechas del teclado funcionan con el visor enfocado.

![Montaje del equipo](public/3d/bravio.webp)

El GLB de 4.95 MB se solicita al abrir la página. En la portada el toro oscila con suavidad y sigue el puntero. Al salir del visor se detiene el renderizado. Sin WebGL 2 se muestra una imagen de Cycles. Si el sistema pide reducir el movimiento, el equipo aparece montado, se pueden leer los detalles por separado y el video se reproduce al tocar la imagen o al pulsar Intro.

## Del teléfono al ruedo

El teléfono y su interfaz son elementos HTML y CSS. En [iphone.js](src/iphone.js), la tabla `points` sitúa el índice de la [mano](studio/mano/README.md) sobre la barra de inicio y la cámara. La función `unlock` sincroniza el gesto con el reconocimiento facial simulado. La función `record` gira el marco, compensa el giro del video, dibuja el indicador de grabación y amplía la pantalla. En vertical el encuadre sigue la cabeza del toro y se abre para mostrar la cama desde arriba. El teléfono es una simulación y no accede a la cámara ni al micrófono.

La [toma de 6 segundos](public/media/rodeo.mp4) se produjo a 1920 × 1080 y 24 fps. Blender genera el recorrido nocturno alrededor del mismo modelo que se usa en la web. After Effects añade zoom, partículas y ondas. El MP4 tiene fotogramas clave cada cinco cuadros. Mientras se decodifica un cuadro, el navegador conserva la última posición solicitada para poder invertir la dirección del recorrido.

Sombrero, bota y herradura son animaciones de capas de forma de After Effects. Los [JSON de Lottie](public/lottie) se cargan al acercarse a la vista. Los scripts de producción permiten reconstruir la animación y sus curvas.

## Probar la cotización

Selecciona un evento infantil de cinco horas con luces y animador. El boleto, el PDF y el borrador deben indicar $8,000 MXN. Los precios y condiciones son ilustrativos. El formulario genera un borrador local para copiar o abrir en el cliente de correo. El destinatario queda libre. El sitio carece de servidor de reservas y de pasarela de pago.

Con Chrome instalado y el servidor de vista previa en el puerto 4173, ejecuta `npm test`. También puedes ejecutar `npm test -- https://alexis01001415-oss.github.io/bravio-rodeo/`. [Playwright](tests/smoke.mjs) prueba dos tamaños de pantalla, el giro, el video en ambos sentidos, las animaciones, la descarga del PDF, el borrador, los enlaces y la alternativa sin WebGL. Encontrarás las capturas y PDF de prueba en `tmp/qa`.

## Créditos

- La portada combina el modelo de Blender con letras vectoriales. Los cinco carteles de eventos y el paisaje son SVG originales. La maquinaria es una interpretación visual del equipo y carece de especificaciones para construir u operar una atracción real. El video privado de referencia queda fuera del repositorio.
- La [fotografía de la mano](https://pixabay.com/photos/hand-finger-contact-man-mans-hand-3065664/) es de Bru-nO. [Tratamiento y créditos](studio/mano/README.md).
- El logotipo es un trazado SVG. Anton, Fraunces, DM Sans e IBM Plex Mono se incluyen localmente mediante Fontsource.
- Para el equipo se consultaron [GS Engineering](https://www.rodeosales.co.uk/pages/gs-engineering), [U-Rides](https://rodeobull.en.made-in-china.com/product/joMJXANgAect/China-Rodeo-Bull-Amusement-Royal-Mechanical-Bull-Rodeo-From-Party-Fun.html) y [Galaxy Multi Rides](https://galaxymultirides.com/buy-rides-games/deluxe-mechanical-bull/).
- Para el ritmo de las escenas se estudiaron los recorridos de producto de [Apple](https://www.apple.com/iphone-18-pro/) y las galerías de [Three.js](https://www.awwwards.com/websites/three-js/) y [scroll](https://www.awwwards.com/websites/scrolling/) de Awwwards.
