# Bravío · Renta de toro mecánico

[Visitar la web](https://alexis01001415-oss.github.io/bravio-rodeo/) · [Montaje 3D](https://alexis01001415-oss.github.io/bravio-rodeo/#toro) · [La estrella del rodeo](https://alexis01001415-oss.github.io/bravio-rodeo/#peques) · [Cámara](https://alexis01001415-oss.github.io/bravio-rodeo/#accion) · [Cotizador](https://alexis01001415-oss.github.io/bravio-rodeo/#cotizar) · [Preguntas](https://alexis01001415-oss.github.io/bravio-rodeo/#preguntas)

Bravío es una marca ficticia de Ciudad de México. El sitio funciona sin sonido. Pasa el puntero por el toro del encabezado y baja lentamente hasta el plano azul. Puedes arrastrar el modelo para verlo desde otro ángulo. Al llegar al teléfono, prueba invertir el desplazamiento a mitad de la toma. En [el turno de los peques](https://alexis01001415-oss.github.io/bravio-rodeo/#peques) gira la placa de sheriff con el desplazamiento de la página. La [pregunta sobre el espacio](https://alexis01001415-oss.github.io/bravio-rodeo/#lugar) conserva las medidas de la cama.

[![Portada de Bravío](studio/portada.jpg)](https://alexis01001415-oss.github.io/bravio-rodeo/)

El paisaje se dibuja en tres capas con ruido procedural. Puedes regenerarlas con `node studio/atardecer.mjs`. La posición del puntero mueve los cerros y la luz del atardecer. Las motas se proyectan en el espacio de la máquina, así que la montura oculta las que pasan por detrás. La última vista recupera ese horizonte detrás del logotipo.

La [guía de referencias](studio/referencias.md) reúne las nueve webs estudiadas, los artículos del equipo de Oryzo y varios ejercicios para experimentar con la puesta en escena.

El [recorrido de cámara](studio/recorrido.md) relaciona 18 secuencias de Oryzo con los cambios en Bravío. Incluye las fuentes de Lusion, cómo ajustar el encuadre y cómo comprobar la ida y la vuelta.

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
| [Header.jsx](app/Header.jsx) | Menú con Anime.js, cabecera fija y llamas del toro. |
| [Fiesta.jsx](app/Fiesta.jsx) y [verbena.css](src/verbena.css) | Escena de familias, paisaje de cierre y vistas de los perfiles sociales ficticios. |
| [family.js](src/family.js) y [star.js](src/star.js) | Sello de sheriff en relieve, reflejos sobre metal y mensajes para familias. |
| [intro.js](src/intro.js), [Motion.jsx](app/Motion.jsx) y [rancho.css](src/rancho.css) | Firma animada, ojos y llamas del toro, cartel y botones de cuero con costuras. |
| [Telefono.jsx](app/Telefono.jsx), [iphone.js](src/iphone.js) y [hand.js](src/hand.js) | Gesto de desbloqueo, verificación simulada, cámara, giro y reencuadre de video. |
| [assembly.js](src/assembly.js) | Secuencia de GSAP que sincroniza el cartel, la cámara, los materiales y las explicaciones. |
| [camera-rail.mjs](src/camera-rail.mjs) | Los 36 encuadres y la curva que enlaza sus posiciones, óptica e inclinación. |
| [drawing.js](src/drawing.js) | Retícula del suelo y transición entre el dibujo y el material de cada pieza. |
| [atardecer.mjs](studio/atardecer.mjs), [air.js](src/air.js) y [ocaso.css](src/ocaso.css) | Texturas del paisaje, partículas WebGL, portada, tipografía y dirección de arte. |
| [model.js](src/model.js) | Iluminación, cámara de perspectiva, sombreado del plano, piezas y giro. |
| [motion.js](src/motion.js) y [polvo.js](src/polvo.js) | Álbum de carteles, ilustraciones Lottie y partículas interactivas del paisaje. |
| [cotizador.jsx](src/cotizador.jsx), [pdf.js](src/pdf.js) y [cotizador.css](src/cotizador.css) | Tarifas en MXN, pliegues del boleto y PDF vectorial generado en el navegador con jsPDF. |
| [contacto.jsx](src/contacto.jsx) | Cómo se convierte la cotización en un mensaje editable y un enlace de correo. |
| [Blender](studio/blender/README.md) | Escena editable, pivotes, materiales, generador en Python y exportación a GLB. |
| [After Effects](studio/ae/README.md) | Proyectos AEP, cámara, edición, animaciones vectoriales y puente local MCP. |

## Del sello a la portada

[La entrada](src/intro.js) dibuja las letras con GSAP, enciende los ojos del toro y traslada el mismo SVG del centro de la pantalla a la izquierda de la cabecera. La cifra centrada sustituye la barra de carga. El porcentaje representa la animación de entrada. Cerca del final espera la tipografía y el primer encuadre, con tiempo máximo para redes lentas. WebGL y el video se cargan aparte. La tecla Escape, el acceso directo a una sección y la preferencia del sistema de reducir movimiento permiten omitirla.

El visor se inicia durante la presentación. El cartel y el lienzo ascienden juntos. El cambio de capa solo ocurre al presentar el primer cuadro 3D. La cámara parte del mismo encuadre que el fotograma. Prueba avanzar dos alturas de pantalla. El titular sale del encuadre, la luz recorre el lomo y la cámara rodea al toro. Al abrirse el encuadre, la retícula aparece en el suelo del ruedo. Al invertir el desplazamiento, el recorrido vuelve al cartel. Puedes cambiar la duración relativa de cada paso en [assembly.js](src/assembly.js).

## Del plano a la montura

El escenario permanece fijo con CSS `sticky`. ScrollTrigger controla los primeros 8.45 pasos del montaje. La salida hacia el álbum lleva la cámara hasta 8.94. En [camera-rail.mjs](src/camera-rail.mjs) cada fila de `path` describe un encuadre. Prueba cambiar el azimut de la fila 1.93 para ver el motor desde otro ángulo.

La función `blue` modifica el sombreado de los materiales de Three.js. Combina una cuadrícula sobre el objeto, la luz del contorno y un corte ascendente. Al cruzar el corte aparece el material de cada pieza. El inflable aparece desde el eje hacia los bordes, el toro y la montura bajan hasta el eje y los controles y las bocinas entran por los lados. La palanca y las bocinas tienen su propio plano. El motor, la montura y la cámara comparten el reloj del recorrido. El arrastre modifica el ángulo de cámara. Las flechas del teclado funcionan con el visor enfocado.

![Montaje del equipo](public/3d/bravio.webp)

El archivo GLB del equipo pesa 2,30 MB y usa Meshopt. Las cuatro patas, el motor y las sombras mantienen el contacto con el suelo durante el giro inicial. La sombra combina iluminación direccional y oclusión bajo cada apoyo. En la portada hay movimiento al ralentí. En los planos siguientes el render se detiene al soltar el puntero y parar el desplazamiento. El visor también descansa cuando sale de la pantalla. Sin WebGL 2 se muestra una imagen de Cycles. Si el sistema pide reducir el movimiento, el equipo aparece montado, se pueden leer los detalles por separado y el video se reproduce al tocar la imagen o al pulsar Intro.

### Cómo se mantiene la unión

El nodo Motor se queda en el suelo. Rotor gira y Cabezal dirige el apoyo de la montura. El desplazamiento de la montura se calcula en el espacio local de la articulación y después se transforma al espacio de la escena. El mismo cálculo se usa para animar el [video en Blender](studio/ae/camera.py). Consulta la [guía del equipo](studio/blender/README.md) para ver las fuentes y los límites de este modelo.

La función `drive` de [model.js](src/model.js) compone giro, balanceo y cabeceo en orden YZX. Durante el acercamiento la cámara ajusta su centro al desplazamiento de la trenza. Ejecuta `npm run test:ruedo` para comprobar las nueve piezas del equipo, los huesos de los dedos y la reversibilidad de 2451 posiciones del eje. La misma prueba revisa 33 puntos de la trayectoria de la yema sobre el cristal.

Los [carteles de eventos](studio/ae/carteles.py) se separan en papel, rayos, destellos y motivos. La posición de cada cartel en pantalla determina el fotograma de Lottie. En el cierre, el formulario usa `position: sticky` y el pie sube por encima. El límite de desplazamiento de la sección tiene en cuenta los formularios más altos que la ventana.

## Del teléfono al ruedo

El teléfono y su interfaz se dibujan con React y CSS. Al acercarse a menos de 1450 px de la sección, `IntersectionObserver` inicia las mediciones de la pantalla, solicita el video y, con movimiento habilitado, prepara la mano. La portada puede animarse sin calcular la posición de cada icono del teléfono. En [iphone.js](src/iphone.js), una línea de tiempo de GSAP proyecta el origen de la [mano 3D](studio/mano/README.md) sobre la barra de inicio y el icono de la cámara. Ese origen coincide con la yema del índice. Three.js evalúa un clip de tres poses en un esqueleto de 21 huesos. La presión y el giro de la muñeca controlan la articulación de los dedos. El puño y la manga acompañan a la muñeca. Sin WebGL queda un indicador de contacto. La función `unlock` sincroniza el gesto con el reconocimiento facial simulado. La función `record` gira el marco, compensa el giro del video, dibuja el indicador de grabación y amplía la pantalla. En vertical el encuadre conserva el objetivo centrado y se abre para mostrar la cama desde arriba. El teléfono es una simulación y no accede a la cámara ni al micrófono.

La [toma de 6 segundos](public/media/rodeo.mp4) se produjo a 1920 × 1080 y 24 fps. Blender genera el recorrido nocturno alrededor del mismo modelo que se usa en la web. After Effects añade zoom, partículas y ondas. El MP4 tiene fotogramas clave cada cinco cuadros. Mientras se decodifica un cuadro, el navegador conserva la última posición solicitada para poder invertir la dirección del recorrido.

El último fotograma se encoge sobre papel fotográfico. Su fondo naranja continúa bajo las ilustraciones del servicio. Al regresar al video, el recorte se abre y se recupera la toma completa.

Sombrero, bota y herradura son animaciones de capas de forma de After Effects. Los [JSON de Lottie](public/lottie) se cargan al acercarse a la vista. Los scripts de producción permiten reconstruir la animación y sus curvas.

## Probar la cotización

Selecciona un evento infantil de cinco horas con luces y animador. El boleto, el PDF y el borrador deben indicar $8,000 MXN. Los precios y condiciones son ilustrativos. El formulario genera un borrador local para copiar o abrir en el cliente de correo. El destinatario queda libre. La dirección, el correo bajo el dominio reservado .example y las redes del pie son ficticios. Las redes abren publicaciones de muestra y permiten copiar la URL de la web. El sitio carece de servidor de reservas y de pasarela de pago.

Con Chrome instalado y el servidor de vista previa en el puerto 4173, ejecuta `npm test`. También puedes ejecutar `npm test -- https://alexis01001415-oss.github.io/bravio-rodeo/`. [Playwright](tests/smoke.mjs) prueba dos tamaños de pantalla, el giro, el video en ambos sentidos, las animaciones, la descarga del PDF, el borrador, los enlaces y la alternativa sin WebGL. El comando `npm run test:portada` compara las siluetas del cartel inicial y el lienzo WebGL en varios tamaños y comprueba que la tipografía no invada el modelo. Encontrarás las capturas y PDF de prueba en `tmp/qa`.

## Créditos

- La portada combina el modelo de Blender con letras vectoriales. Los cinco carteles de eventos son SVG originales. El paisaje incluye gráficos vectoriales y texturas procedurales. La maquinaria es una interpretación visual del equipo y carece de especificaciones para construir u operar una atracción real. El video privado de referencia queda fuera del repositorio.
- La mano se obtuvo de la malla y el esqueleto de [MPFB, MakeHuman Team](https://github.com/makehumancommunity/mpfb2/blob/33c2ef9af463d4e3c245026dfb5e27902584102c/LICENSE.md), con el [paquete oficial de texturas](https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html). Los recursos usados son CC0. [Pose, licencia y proceso](studio/mano/README.md).
- La guía para familias toma como referencia las restricciones de uso en la [Gaceta Oficial de la Ciudad de México](https://www.proteccioncivil.cdmx.gob.mx/storage/app/uploads/public/682/4ee/0d9/6824ee0d97ce9009250605.pdf#page=8). No hay límites universales incluidos en la demo. Para un evento real se deben confirmar las indicaciones específicas del equipo instalado.
- El logotipo es un trazado SVG. Anton, DM Sans e IBM Plex Mono se incluyen localmente mediante Fontsource.
- Para el equipo se consultaron [GS Engineering](https://www.rodeosales.co.uk/pages/gs-engineering), [U-Rides](https://rodeobull.en.made-in-china.com/product/joMJXANgAect/China-Rodeo-Bull-Amusement-Royal-Mechanical-Bull-Rodeo-From-Party-Fun.html) y [Galaxy Multi Rides](https://galaxymultirides.com/buy-rides-games/deluxe-mechanical-bull/).
- Para el ritmo de las escenas se estudiaron los recorridos de producto de [Apple](https://www.apple.com/iphone-18-pro/) y las galerías de [Three.js](https://www.awwwards.com/websites/three-js/) y [scroll](https://www.awwwards.com/websites/scrolling/) de Awwwards.
