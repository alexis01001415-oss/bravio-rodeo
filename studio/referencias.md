# Bravío · Qué estudiar en las nueve referencias

## Oryzo, de Lusion

Abre [Oryzo](https://oryzo.ai/) y baja lentamente. Fíjate en el borde de corcho. El posavasos conserva el centro mientras desaparece el escritorio, la marca se reduce y la cámara se acerca. Al inclinarse la pieza, se distingue su espesor. El texto aparece a ambos lados y deja libre la silueta. Prueba el mismo tramo hacia atrás para apreciar la continuidad.

### Qué explican sus autores

1. **Dirección.** La broma consiste en dedicarle a un posavasos el rigor de un lanzamiento tecnológico. Lusion estudió cómo Apple presenta un producto y trabajó especialmente la continuidad de los encuadres. [Concepto y dirección creativa](https://blog.lusion.co/oryzo-bts-part-1-7-concept-and-creative-direction)
2. **Escena y materiales.** Lusion construyó escenas en Houdini y renderizó con Redshift. En el escritorio combinó geometría con texturas y *Gaussian splatting*, una reconstrucción por puntos que reservó para la utilería y los reflejos. Para capturar esas vistas le funcionó mejor distribuir cámaras alrededor del objeto que repetir el trayecto del scroll. El corcho de los acercamientos también se apoya en fotogrametría de corteza real. [Producción 3D y movimiento](https://blog.lusion.co/oryzo-bts-part-2-7-3d-design-and-motion-graphics)
3. **Interfaz.** Una familia tipográfica domina la página y cuatro colores sostienen la composición. El equipo usó Figma para la interfaz, Rive para prototipos y animaciones interactivas, y Procreate para dibujos a mano. [Diseño e ilustraciones](https://blog.lusion.co/oryzo-bts-part-3-7-website-ux-ui-and-illustrations)

El [índice del estudio](https://blog.lusion.co/) mostraba esas tres entregas al revisarlo. Las cuatro sobre técnicas WebGL figuraban pendientes. [Lusion](https://lusion.co/projects/oryzo_ai/) confirma el trabajo en WebGL. [Awwwards](https://www.awwwards.com/sites/oryzo-ai) identifica además Three.js y GSAP y reúne clips de la [transición entre 3D y 2D](https://www.awwwards.com/inspiration/3d-2d-3d-transition-oryzo-ai), la [galería](https://www.awwwards.com/inspiration/gallery-transition-oryzo-ai) y las [partículas del pie](https://www.awwwards.com/inspiration/footer-interactive-particles-oryzo-ai).

### Estudio de 24 capturas

Se recorrió [Oryzo](https://oryzo.ai/) con una ventana de 1366 × 768 y desplazamientos de longitud variable. Esta lectura se basa en lo que aparece en las capturas. Los archivos del estudio visual se conservan localmente.

| Capturas | Cambio observado | Decisión en Bravío |
| --- | --- | --- |
| 01–02 | El corcho mantiene su sitio en el escritorio mientras empieza el acercamiento. | El sello de la carga se encoge hasta ocupar la cabecera. El toro entra sobre las letras. |
| 03–05 | Desaparece el entorno de oficina y el texto se reparte a ambos lados. | Al avanzar, el fondo de papel se cierra como un iris sobre el cuerpo del toro. |
| 06–12 | El canto recibe la luz durante la vuelta completa. | Una sola cámara orbita el mismo modelo. El motor y el inflable llegan durante la vuelta. |
| 13–16 | El objeto retrocede y deja sitio a otro titular. | El equipo se abre en plano general antes de acercarse de nuevo al mecanismo. |
| 17–22 | Una mano entra por abajo hasta tocar el objeto. | La punta del dedo se alinea con la barra de inicio y el icono de cámara en dos momentos. |
| 23–24 | El borde de la imagen cambia de color sin desplazar la mano. | El círculo de papel se repite al abrir la cámara y el paisaje de bloqueo reaparece en el pie. |

## Ocho comparaciones para el rodeo

Las dos primeras columnas describen lo observado en Chrome. La última propone ejercicios de diseño para Bravío.

| Referencia | Detalle que conviene mirar | Prueba para Bravío |
| --- | --- | --- |
| [Death by Scroll](https://deathbyscroll.com/) | El símbolo de la cabecera reaparece en la escena. | Repite el arco de los cuernos como motivo gráfico. |
| [Rückerl Paletten](https://xn--rpal-0ra.de/en) | La tarima pasa de vista cenital a despiece en perspectiva. | Conserva el eje del motor mientras se separan las capas. |
| [Avata 2, página conceptual](https://dji-avata-2.openship.mdxcorp.net/) | Un acercamiento a la lente aísla su función. | Acerca la cámara a la biela cuando expliques el balanceo. |
| [8am Showcase](https://showcase.8am.com/) | La foto central gana luz y las vecinas se atenúan. | Destaca una fiesta por vez durante el recorrido horizontal. |
| [Jammie](https://jammie.ai/) | La cabecera compacta permanece visible al cambiar la perspectiva. | Mantén la cotización al alcance y despliega los demás enlaces bajo demanda. |
| [Rove](https://www.rovebeyond.com/) | Una palabra de otro color remata el titular sobre la ilustración. | Reserva el acento para el remate del doble sentido. |
| [Verdiqt](https://verdiqt.app/en) | El dispositivo tiene bisel, volumen y una pantalla propia. | Alinea los reflejos del teléfono con su giro antes de llenar el encuadre. |
| [Nesil Noble](https://nesilnoble.com/) | El personaje saluda y el fondo cambia de color al avanzar. | Deja que las ilustraciones entren con gestos breves y espaciados. |

## Prueba de continuidad

Usa [ScrollTrigger](https://gsap.com/docs/v3/Plugins/ScrollTrigger/) para medir el avance y [currentTime](https://developer.mozilla.org/en-US/docs/Web/API/HTMLMediaElement/currentTime) para ubicar el video. Detente cuando el teléfono llegue a horizontal y vuelve un poco hacia arriba. El mismo fotograma debe conservar su posición al cruzar el borde del dispositivo en ambos sentidos. Repite en vertical y comprueba que las astas sigan dentro del encuadre.

## Cambios de la cuarta iteración

- Para el giro de entrada, sigue el centro de la montura mientras cae la iluminación y aparece la cuadrícula. El eje permanece a la vista. Puedes estudiar la curva de cámara en [model.js](../src/model.js) y los tiempos en [assembly.js](../src/assembly.js).
- La [colección de tipos de madera de Hamilton](https://woodtype.org/blogs/news/76-the-first-familiar-faces-extended-families-letterpress-works) sirvió de referencia para combinar letras anchas y condensadas. «Cuernos» ocupa casi todo el ancho. El color y dos trazos cortos debajo de «sí» refuerzan el remate.
- En el teléfono, prueba detenerte en el instante en que se hunde el icono de cámara. La [línea de tiempo de GSAP](https://gsap.com/docs/v3/GSAP/Timeline/) recorre los puntos de apoyo y gira el modelo alrededor del índice. El gesto de la [mano](mano/README.md) se recalcula al cambiar de orientación.
- Para estudiar la carga, revisa el [HTML exportado de Next.js](https://nextjs.org/docs/app/guides/static-exports) y la [guía de LCP](https://web.dev/articles/optimize-lcp). En la pestaña de red puedes identificar el cartel de portada antes de que se solicite el GLB.

## Segunda visita completa a Oryzo

La nueva revisión se hizo con un visor de escritorio de 1366 × 768 y 257 capturas a lo largo de 47 950 píxeles de desplazamiento. Son muestras del recorrido. La velocidad de desplazamiento entre ellas es variable. Las capturas y su visor se conservan en local para no publicar material de terceros.

| Muestras | Qué se observa | Cómo se aplicó en Bravío |
| --- | --- | --- |
| 1–26 | La mesa se oscurece, la pieza gira y el titular deja paso al producto. | El logo del preloader viaja hasta el encabezado. El motor sigue centrado durante la entrada al plano. |
| 27–89 | Una mano sostiene el producto antes de que el encuadre se convierta en una galería. | El recorrido conecta los planos de mandos y altavoces con el detalle del agarre y el cabeceo del toro. |
| 90–145 | Una tarjeta se amplía, cambia la iluminación y reaparece el escritorio. | La pantalla del teléfono crece desde el icono de cámara. El video queda nivelado mientras gira el marco. |
| 146–196 | La cámara sigue el borde y se acerca a la textura. El mismo titular pasa de oscuro a claro. | Los materiales permanecen sobre la misma malla al cambiar del dibujo técnico al acabado físico. |
| 197–232 | La pieza vuelve al centro y enseguida comienza un carrusel de paneles. | El ruedo cede el encuadre al álbum y al sello infantil. |
| 233–257 | El nombre de marca y la pieza reaparecen antes de la ficha y el directorio final. | El pie recupera el paisaje y la marca por encima de los enlaces, el domicilio y las redes simuladas. |

Para los nuevos dibujos de la interfaz se consultaron las guías de Apple sobre [iconos de estado](https://support.apple.com/es-mx/guide/iphone/iphef7bb57dc/ios) y [grabación de video](https://support.apple.com/es-mx/guide/iphone/iph61f49e4bb/ios). Los iconos y la interfaz del sitio están hechos en SVG y CSS.

## Sexta revisión

- En la [página 26 del manual de Galaxy](https://www.interactiveplaygrounds.com/wp-content/uploads/2017/09/Mechanical-Bull-Manual.pdf#page=26) se ve el conjunto de la base. Se consultaron además las imágenes de montaje. La escena conserva las proporciones artísticas del toro de Bravío. Las adaptaciones se detallan en la [guía de Blender](blender/README.md).
- Para la narración infantil se revisaron las advertencias del [manual de Chile Inflable](https://chileinflable.cl/wp-content/uploads/2021/01/Manual-Toro-Mecanico-2020-min.pdf#page=4) y las restricciones de uso de la [Gaceta de CDMX](https://www.proteccioncivil.cdmx.gob.mx/storage/app/uploads/public/682/4ee/0d9/6824ee0d97ce9009250605.pdf#page=8). En la demo el adulto que acompaña al menor puede ser su responsable. Se conserva la supervisión y se evita prometer una edad universal o ausencia de riesgos.
- Se revisaron [ScrollReveal de React Bits](https://github.com/DavidHDev/react-bits/blob/main/src/content/TextAnimations/ScrollReveal/ScrollReveal.jsx), [GSAP para React](https://github.com/greensock/react), [ScrollTrigger](https://gsap.com/docs/v3/Plugins/ScrollTrigger/) y [Lottie Web](https://github.com/airbnb/lottie-web). El relleno por barrido usa una variable CSS en cada frase y conserva el texto accesible en el HTML. Hay una sola línea de tiempo por escena principal. Los detalles de las preguntas conservan los controles nativos del navegador.

## El atardecer de Bravío

Se tomaron como referencia las entradas públicas de siete sitios. Las capturas de Clean Room documentan su composición inicial. La órbita, el despiece y los gestos son propios de este proyecto.

| Referencia | Aplicación en Bravío |
|---|---|
| [PeachWeb](https://peachweb.io/) | Protagonista volumétrico, contraluz, suelo y profundidad desde el primer encuadre. |
| [USAviONIX](https://www.usavionix.com/) | Mantener libres el centro de la imagen técnica y los márgenes de lectura. |
| [Zero](https://why.zero.university/) | Una fuente de luz y un gesto de exploración para orientar la atención. |
| [MindMarket](https://mindmarket.com/) | Entrada del producto y cambios de color entre planos. |
| [Vizcom](https://vizcom.com/) | Material y dibujo sobre la misma silueta. |
| [Dropbox](https://www.dropbox.com/) | Controles estables en el cálculo de la renta. |
| [Awwwards](https://www.awwwards.com/) | Transiciones entre ilustración, escena 3D y tipografía. |

Para estudiar la profundidad, cambia los valores de `--pan` en [ocaso.css](../src/ocaso.css). Para ajustar la oscilación de la máquina, prueba otras amplitudes en `drive` en [model.js](../src/model.js). Revisa la escena con el desplazamiento en ambas direcciones y ejecuta las pruebas de cámara.
