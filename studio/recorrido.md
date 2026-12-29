# La cámara de Bravío

[Recorrer la portada](https://alexis01001415-oss.github.io/bravio-rodeo/) · [Ir al plano](https://alexis01001415-oss.github.io/bravio-rodeo/#toro) · [Ver el teléfono](https://alexis01001415-oss.github.io/bravio-rodeo/#accion)

Al avanzar desde la portada, sigue con la vista el apoyo del toro. La luz pasa por los cuernos, cambia el fondo y se abre la cámara. El mismo apoyo sigue ahí al aparecer el dibujo técnico. Más adelante, cuando la cámara cruza la valla para ver los mandos, el texto cambia de lado para dejar hueco al botón rojo.

## De la observación al código

Lusion explica cómo mantuvo una historia continua y trazó el recorrido de cámara de Oryzo sobre una curva. También documenta el reparto entre 3D, texturas e ilustraciones. [Dirección creativa](https://blog.lusion.co/oryzo-bts-part-1-7-concept-and-creative-direction) · [Escena y movimiento](https://blog.lusion.co/oryzo-bts-part-2-7-3d-design-and-motion-graphics) · [Interfaz](https://blog.lusion.co/oryzo-bts-part-3-7-website-ux-ui-and-illustrations)

Abrimos [Oryzo](https://oryzo.ai/) con Craft Anything en Clean room. A 1366 × 768 px medimos un documento de 48 718 px, con 47 950 px de recorrido. Sobre 257 capturas previas de ese tamaño comparamos 256 pares consecutivos con `web_pixels_compare`, a 342 × 192 px y con tolerancia 18. Entre las muestras 113 y 114 cambia casi toda la imagen al abandonar el tratamiento térmico. Ese dato permite localizar el corte. La velocidad de la cámara y el tiempo de reproducción dependen del gesto de cada visitante.

Los intervalos siguientes son una lectura propia de las capturas. El orden de la tabla sigue a Oryzo. Para Bravío elegimos dónde aporta más cada recurso según lo que está viendo la persona. Las imágenes de referencia se conservan en el estudio local.

| Muestras | Qué seguir en Oryzo | Dónde verlo en Bravío |
| --- | --- | --- |
| 000–004 | La mesa se retira alrededor del disco. | El cartel conserva el apoyo hasta la primera imagen WebGL. |
| 005–023 | La silueta se reconoce al contraluz. | La cámara da una vuelta y la luz recorre el lomo. |
| 024–037 | Los dedos encuentran el producto. | La yema y el icono de cámara comparten coordenadas al tocar la pantalla. |
| 038–047 | La luz cambia con la pieza a la vista. | El contraluz cálido da paso al dibujo azul del mismo equipo. |
| 048–059 | El producto queda enmarcado. | Al acabar la monta, el ruedo se convierte en una foto del álbum. |
| 060–090 | Los retratos cruzan a distintas escalas. | Los cinco carteles cambian de inclinación y la ilustración se desplaza dentro del papel. |
| 091–100 | El vaso permanece al desaparecer los márgenes. | Al girar el teléfono seguimos al toro. La imagen se mantiene nivelada. |
| 101–113 | La luz aísla una propiedad del producto. | El eje queda al descubierto antes de extender el inflable. |
| 114–122 | La vista superior se convierte en dibujo. | Las líneas del suelo comparten perspectiva con el mecanismo. |
| 123–140 | La geometría circular guía el cambio de forma. | La cama aparece desde el centro hacia el perímetro en una vista alta. |
| 141–150 | La cámara vuelve a la altura del objeto. | Bajamos para ver el cuerpo del toro llegar al soporte. |
| 151–164 | Un detalle ocupa el encuadre. | La montura, la cuerda, la palanca y la bocina tienen planos propios. |
| 165–180 | Una abertura descubre el siguiente titular. | La última ilustración del álbum da paso a una serie de 50 fotografías renderizadas del patio. |
| 181–193 | La luz deja sitio para leer. | El fondo amarillo queda quieto mientras cambian la perspectiva y las frases para las familias. |
| 194–203 | El texto rodea al producto. | El movimiento del toro ocupa el lado opuesto al texto. |
| 204–233 | Se alternan vistas completas y recortes. | Del detalle de la grabación pasamos a la foto impresa y las tres ilustraciones. |
| 234–247 | Se reduce el movimiento para elegir. | El boleto queda al lado de las opciones de la cotización. |
| 248–256 | El cierre recupera un motivo de la apertura. | El paisaje cubre el formulario y la marca permite regresar a la portada. |

## Modificar un plano

1. Abre [camera-rail.mjs](../src/camera-rail.mjs). La fila `1.93` encuadra el eje. Cambia su segundo valor, el azimut, de `-0.724` a `-0.60` para ver el motor desde un costado ligeramente distinto.
2. El azimut y la elevación se expresan en radianes. Siguen el ancho y el alto mínimos en metros, el centro de interés en orden **Y, X, Z**, el ángulo de visión vertical y el giro del horizonte en grados. La interpolación cúbica de Hermite suaviza las uniones. Ancho y alto se interpolan en escala logarítmica para que el acercamiento se perciba regular.
3. El reloj de [assembly.js](../src/assembly.js) tarda dos alturas de pantalla en completar la primera vuelta. `progressAt` convierte ese reloj en posición de cámara. La función `filmTime` reserva dos alturas de pantalla adicionales para el acercamiento a la cuerda y los cambios de dirección. El valor 8.45 cierra el movimiento del toro y `albumPosition` añade hasta 0.49 durante la salida al álbum.
4. En [model.js](../src/model.js) se adapta el encuadre al ancho disponible y se desplaza el centro óptico para dejar hueco al texto. [drawing.js](../src/drawing.js) controla el suelo y el paso del dibujo al material. La proyección usa la misma cámara que las piezas.
5. Comprueba [eventos](../src/motion.js), [familias](../src/family.js) y [teléfono](../src/iphone.js) al cambiar de dirección justo en el centro de cada transición. En el teléfono, el gesto de entrada y el video dependen de la misma posición de scroll. El navegador puede tardar en decodificar el último cuadro solicitado.

## Verificación

`npm run test:camara` comprueba la trayectoria en ambos sentidos, la continuidad de los 37 puntos y la salida al álbum con tres grados de avance. Esta prueba calcula los encuadres sin iniciar WebGL. Para verificar lo que se ve en pantalla, genera la exportación con `npm run build`, sirve el resultado con `npm run preview` y ejecuta `npm run test:portada` y `npm test` en otra terminal.

La escena se ejecuta en Three.js con modelos, animación del motor y video propios del proyecto. Los carteles usan Lottie. El teléfono simula una grabación y la página permanece en silencio. Con movimiento reducido, el equipo está montado desde el inicio y la reproducción del video es voluntaria.
