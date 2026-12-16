# Auditoría de movimiento de El Flaco

## Parpadeo al cambiar de capítulo

El recorrido anterior alternaba el atributo `hidden` de las escenas y los barridos. En la primera transición, una imagen del valle cubría brevemente la cascada antes de revelar el sendero. Con un desplazamiento rápido se percibía como un destello. Volver a cruzar el límite invertía el cambio inmediatamente.

[El controlador](../src/scripts/stage.ts) conserva las seis escenas montadas y aplica un margen del 0,4 % del recorrido a cada lado de los límites. Los movimientos pequeños del trackpad dentro de ese margen mantienen la escena actual. Solo el capítulo activo admite interacción.

[Los estilos](../src/styles/stage.css) mantienen una foto opaca bajo la siguiente. El fundido dura 350 ms y termina aunque el usuario deje de desplazarse. El texto saliente se retira antes de que se lea el siguiente. El movimiento de la foto depende de la posición del usuario y se desactiva con movimiento reducido.

## Encuadre y descarga

[Las imágenes](../src/features/parallax/Plane.astro) usan las fotos completas del proyecto. Cada una conserva sus proporciones y tiene su propio punto de enfoque. La portada vertical usa la foto de la poza. En el segundo capítulo se ve el sendero en horizontal y el mono congo en vertical. El vaso y el fogón conservan su entorno original. Las imágenes de los barridos ya no se solicitan.

En la medición inicial de cinco escenas en Chromium a 1366 × 800 con densidad 1, las imágenes pasaron de 2320 a 1089 KiB de datos codificados. La cifra depende del tamaño de pantalla y de la densidad de píxeles.

## Medición y reproducción

Prueba original con cinco capítulos en Chromium a 1280 × 800 con una ralentización de CPU de 4×. Después de cargar las imágenes, se recorrió la página en 150 pasos uniformes de ida y 150 de vuelta, uno por fotograma. Se registraron los intervalos entre llamadas de `requestAnimationFrame` y las modificaciones de `hidden` dentro de `wf-stage`.

| Medida de una ejecución | Versión con barridos | Fundido final |
| --- | ---: | ---: |
| Cambios de `hidden` | 40 | 0 |
| Intervalos mayores de 26 ms | 29 | 0 |
| Intervalo medio | 18,28 ms | 16,67 ms |

La prueba mide la cadencia de las llamadas en ese navegador. El rendimiento de una GPU móvil y el de Safari requieren pruebas independientes.

1. Ejecutar `npm run build` y `npm run preview`. Abrir las rutas `/` y `/en/`.
2. Avanzar y retroceder con la rueda o el trackpad. Detenerse al cambiar la imagen y comprobar que queda una sola fotografía. Los seis capítulos actuales se reparten el recorrido en partes iguales.
3. Alternar ±0,3 puntos porcentuales alrededor de cada límite. El capítulo se mantiene. Al cruzar ±0,6 puntos, debe cambiar una vez. Repetir en sentido contrario.
4. Saltar al fogón y cambiar de idioma. Comprobar el capítulo, el carrusel de opiniones y el mapa del sexto capítulo. Abrir el panel de reserva y cerrarlo con Escape.
5. Activar movimiento reducido con el sitio abierto. Verificar que no haya desplazamientos de las fotos. Desactivar JavaScript y verificar que los seis capítulos y el enlace de WhatsApp estén disponibles.

En la prueba original se probaron 12 tamaños de pantalla en cada idioma, con anchos de 320 a 1920 px. El mapa y las reservas se probaron hasta sus enlaces, sin enviar mensajes ni hacer solicitudes externas.
