# Bravío · Renta de toro mecánico

[Visitar la web](https://alexis01001415-oss.github.io/bravio-rodeo/) · [Montaje 3D](https://alexis01001415-oss.github.io/bravio-rodeo/#toro) · [Cámara](https://alexis01001415-oss.github.io/bravio-rodeo/#accion) · [Cotizador](https://alexis01001415-oss.github.io/bravio-rodeo/#cotizar) · [Preguntas](https://alexis01001415-oss.github.io/bravio-rodeo/#preguntas)

Bravío es una marca ficticia de Ciudad de México. El sitio funciona sin sonido. Pasa el puntero por el toro del encabezado y baja lentamente hasta el plano azul. Puedes arrastrar el modelo para verlo desde otro ángulo. Al llegar al teléfono, prueba invertir el desplazamiento a mitad de la toma. El menú y el pie esconden un reto de ocho segundos.

[![Portada de Bravío](studio/portada.jpg)](https://alexis01001415-oss.github.io/bravio-rodeo/)

La [guía de referencias](studio/referencias.md) reúne las nueve webs estudiadas, los artículos del equipo de Oryzo y varios ejercicios para experimentar con la puesta en escena.

## Ejecutar localmente

Con Node.js 24 y npm, ejecuta estos comandos desde la raíz.

```sh
npm ci
npm run dev
```

Abre la dirección que indica Next.js. En producción se genera HTML estático con el App Router de Next.js 16 y React 19. Ejecuta `npm run build` y después `npm run preview` para revisar la exportación en [localhost](http://127.0.0.1:4173/). El servidor de desarrollo usa el puerto 3000 por defecto.

La [acción de GitHub](.github/workflows/pages.yml) establece `NEXT_PUBLIC_BASE_PATH=/bravio-rodeo` y publica `out/` en Pages cuando se actualiza `main`. El directorio `studio/` queda en el repositorio para estudiar las fuentes. Los modelos, tipografías, carteles, animaciones y video se sirven desde el propio proyecto.

## Ruta de estudio

| Archivo | Qué puedes modificar |
|---|---|
| [page.jsx](app/page.jsx) y [layout.jsx](app/layout.jsx) | Contenido, anclas y preguntas de la página única. La antigua ruta `preguntas.html` redirige a la sección correspondiente. |
| [style.css](src/style.css), [sections.css](src/sections.css) y [mobile.css](src/mobile.css) | Tipografías, colores, encuadres y ajustes para móvil. |
| [Header.jsx](app/Header.jsx) | Menú con Anime.js y reto de ocho segundos. |
| [Motion.jsx](app/Motion.jsx) y [rancho.css](src/rancho.css) | Firma animada, ojos y llamas del toro, cartel y botones de cuero con costuras. |
| [Telefono.jsx](app/Telefono.jsx), [iphone.js](src/iphone.js) y [hand.js](src/hand.js) | Gesto de desbloqueo, verificación simulada, cámara, giro y reencuadre de video. |
| [assembly.js](src/assembly.js) | Secuencia de GSAP que sincroniza el cartel, la cámara, los materiales y las explicaciones. |
| [model.js](src/model.js) | Iluminación, cámara de perspectiva, sombreado del plano, piezas y giro. |
| [motion.js](src/motion.js) y [polvo.js](src/polvo.js) | Álbum de carteles, ilustraciones Lottie y partículas interactivas del paisaje. |
| [cotizador.jsx](src/cotizador.jsx), [pdf.js](src/pdf.js) y [cotizador.css](src/cotizador.css) | Tarifas en MXN, pliegues del boleto y PDF vectorial generado en el navegador con jsPDF. |
| [contacto.jsx](src/contacto.jsx) | Cómo se convierte la cotización en un mensaje editable y un enlace de correo. |
| [Blender](studio/blender/README.md) | Escena editable, pivotes, materiales, generador en Python y exportación a GLB. |
| [After Effects](studio/ae/README.md) | Proyectos AEP, cámara, edición, animaciones vectoriales y puente local MCP. |

## Del sello a la portada

La portada muestra de inmediato el titular y un fotograma transparente de la escena. El navegador elige entre dos tamaños de WebP. La animación del sello, las letras y el subrayado de «sí» se superpone a la lectura. El porcentaje es una indicación visual de la entrada y espera a que se decodifique el cartel para marcar el 100 %. El GLB se carga por separado.

Al interactuar en la portada se inicia el visor. La cámara parte del mismo encuadre que el fotograma. Prueba avanzar dos alturas de pantalla. El cartel se abre por capas, se atenúa la luz, el soporte se extiende y la cuadrícula aparece durante la órbita. Al invertir el desplazamiento, el recorrido vuelve al cartel. Puedes cambiar la duración relativa de cada paso en [assembly.js](src/assembly.js).

## Del plano a la montura

La sección combina un escenario fijo con CSS `sticky` y una trayectoria que ScrollTrigger convierte en valores entre 0 y 5.65. En [model.js](src/model.js) cada fila de `keys` describe un encuadre. Prueba cambiar el azimut de la fila 1.96 para ver el motor desde otro ángulo.

La función `blue` modifica el sombreado de los materiales de Three.js. Combina una cuadrícula sobre el objeto, la luz del contorno y un corte ascendente. Al cruzar el corte aparece el material de cada pieza. El inflable crece, el toro y la montura bajan hasta el eje y los controles y las bocinas entran por los lados. El arrastre modifica el ángulo de cámara. Las flechas del teclado funcionan con el visor enfocado.

![Montaje del equipo](public/3d/bravio.webp)

El archivo GLB pesa 1,60 MB y usa Meshopt. La placa de apoyo, el motor y la silueta de sombra mantienen el contacto con el suelo durante el giro inicial. La sombra combina iluminación direccional y oclusión bajo la placa. El render se detiene cuando la cámara y el puntero se quedan quietos o el visor sale de pantalla. Sin WebGL 2 se muestra una imagen de Cycles. Si el sistema pide reducir el movimiento, el equipo aparece montado, se pueden leer los detalles por separado y el video se reproduce al tocar la imagen o al pulsar Intro.

## Del teléfono al ruedo

El teléfono y su interfaz se dibujan con React y CSS. En [iphone.js](src/iphone.js), una línea de tiempo de GSAP proyecta el origen de la [mano 3D](studio/mano/README.md) sobre la barra de inicio y el icono de la cámara. Ese origen coincide con la yema del índice. La mano conserva una pose fija de Blender mientras cambia la inclinación de la muñeca, la distancia al cristal y la sombra. Sin WebGL queda un indicador de contacto. La función `unlock` sincroniza el gesto con el reconocimiento facial simulado. La función `record` gira el marco, compensa el giro del video, dibuja el indicador de grabación y amplía la pantalla. En vertical el encuadre sigue la cabeza del toro y se abre para mostrar la cama desde arriba. El teléfono es una simulación y no accede a la cámara ni al micrófono.

La [toma de 6 segundos](public/media/rodeo.mp4) se produjo a 1920 × 1080 y 24 fps. Blender genera el recorrido nocturno alrededor del mismo modelo que se usa en la web. After Effects añade zoom, partículas y ondas. El MP4 tiene fotogramas clave cada cinco cuadros. Mientras se decodifica un cuadro, el navegador conserva la última posición solicitada para poder invertir la dirección del recorrido.

Sombrero, bota y herradura son animaciones de capas de forma de After Effects. Los [JSON de Lottie](public/lottie) se cargan al acercarse a la vista. Los scripts de producción permiten reconstruir la animación y sus curvas.

## Probar la cotización

Selecciona un evento infantil de cinco horas con luces y animador. El boleto, el PDF y el borrador deben indicar $8,000 MXN. Los precios y condiciones son ilustrativos. El formulario genera un borrador local para copiar o abrir en el cliente de correo. El destinatario queda libre. El sitio carece de servidor de reservas y de pasarela de pago.

Con Chrome instalado y el servidor de vista previa en el puerto 4173, ejecuta `npm test`. También puedes ejecutar `npm test -- https://alexis01001415-oss.github.io/bravio-rodeo/`. [Playwright](tests/smoke.mjs) prueba dos tamaños de pantalla, el giro, el video en ambos sentidos, las animaciones, la descarga del PDF, el borrador, los enlaces y la alternativa sin WebGL. El comando `npm run test:portada` mide el espacio entre la base y el titular en ocho tamaños, con el cartel inicial y con el lienzo WebGL. Encontrarás las capturas y PDF de prueba en `tmp/qa`.

## Créditos

- La portada combina el modelo de Blender con letras vectoriales. Los cinco carteles de eventos y el paisaje son SVG originales. La maquinaria es una interpretación visual del equipo y carece de especificaciones para construir u operar una atracción real. El video privado de referencia queda fuera del repositorio.
- La mano se adaptó del [modelo de WillItBlender](https://willitblender.dev/assets/1fda09d0-bcdd-4696-a555-aff3022443ea), con licencia CC0. [Pose, licencia y proceso](studio/mano/README.md).
- El logotipo es un trazado SVG. Anton, DM Sans e IBM Plex Mono se incluyen localmente mediante Fontsource.
- Para el equipo se consultaron [GS Engineering](https://www.rodeosales.co.uk/pages/gs-engineering), [U-Rides](https://rodeobull.en.made-in-china.com/product/joMJXANgAect/China-Rodeo-Bull-Amusement-Royal-Mechanical-Bull-Rodeo-From-Party-Fun.html) y [Galaxy Multi Rides](https://galaxymultirides.com/buy-rides-games/deluxe-mechanical-bull/).
- Para el ritmo de las escenas se estudiaron los recorridos de producto de [Apple](https://www.apple.com/iphone-18-pro/) y las galerías de [Three.js](https://www.awwwards.com/websites/three-js/) y [scroll](https://www.awwwards.com/websites/scrolling/) de Awwwards.
