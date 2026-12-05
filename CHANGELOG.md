# Cambios de Mediarium

Todas las versiones de Mediarium, de la más nueva a la más antigua. Cada versión explica qué cambió para quien lo usa y, al final, los detalles técnicos.

## 1.7.36 — 2026-12-05

Menos marcas por error: el botón del siguiente episodio se mantiene presionado y cada marca manual se puede deshacer.

### Qué cambia

- **Botón ✓ T1 E1 (siguiente episodio):** ahora hay que **mantenerlo presionado** un momento (unos 0,7 segundos). Mientras lo sostienes, el botón se va **llenando de izquierda a derecha**, con su misma forma; al llenarse, marca el episodio. Si lo sueltas antes no pasa nada, y un toque rápido solo muestra el aviso "Mantén presionado para marcarlo como visto". Lo mismo en la cápsula flotante del celular.
- **"Deshacer"** en el aviso que aparece al marcar un episodio a mano (desde el botón grande o desde la ventana de Episodios), durante unos 8 segundos:
  - borra **por completo** esa visualización, como si nunca se hubiera marcado: no queda en el historial, ni en tus estadísticas, ni en el resumen del Año;
  - el aviso sigue teniendo "Cambiar fecha" (y "Ponerse al día" cuando hay episodios anteriores sin ver).
- **Lo que registra Plex o Jellyfin no cambia:** esas visualizaciones son reales y se guardan solas en tu historial.
- **Avisos con más presencia:** los avisos que salen abajo ("Visto T1 E1", "No visto", errores…) ahora son tarjetas de vidrio más grandes, con el ícono en un círculo de color (amarillo si salió bien, rojo si hubo un error), el título en negrita y botones redondeados ("Cambiar fecha", "Deshacer") más fáciles de tocar.
- **Hojas de abajo estilo iPhone** ("¿Cuándo lo viste?" y las opciones de un episodio visto):
  - se **deslizan hacia abajo con el dedo** desde la rayita o el título para cerrarlas, y siguen al dedo mientras las arrastras; si la sueltas a medio camino, vuelve a su sitio;
  - también se cierran **tocando fuera**, aunque estén abiertas sobre la ventana de Episodios;
  - aparecen con la misma curva suave de iOS;
  - si la cierras sin elegir nada, la marca se queda con la fecha y hora en que tocaste el botón.
- **"¿Cuándo lo viste?"** tiene más presencia: opciones más grandes, cada una con su ícono y, a la derecha, la fecha que representa (por ejemplo "Ayer · 4 dic").
- **"Elegir fecha y hora":** ahora puedes poner también la **hora**, en dos campos grandes lado a lado (fecha y hora), con la hora actual ya escrita.
- **Recomendaciones de animes y series animadas:** ahora solo recomiendan títulos **animados**. Antes, en Bakugan por ejemplo, aparecía Battlestar Galactica (de imagen real) porque TMDB la sugería. Si TMDB no tiene ninguna sugerencia animada para ese título, se muestran las que haya. Las recomendaciones que ya tenías guardadas de títulos animados se vuelven a pedir solas la próxima vez que abras cada uno.
- Recordatorio: una marca manual equivocada también se borra después desde **Episodios → ✓ verde del episodio → "Eliminar esta visualización"**. "Cancelar" solo cierra la hoja, no borra nada.

### Detalles técnicos

- `next-episode-action.tsx`: `useHold` (pointer y teclado, `HOLD_MS = 700`) y `HoldFill`, un relleno que crece de 0 a 100 % dentro del botón (`overflow-hidden`, misma forma). La acción se guarda en `markRef`, actualizado en un efecto antes del `return` temprano.
- `use-title-actions.ts`: `undoEpisodeWatch` lee `episodeLog` al día (`fetchQuery`, `staleTime: 0`) y llama a `tracking.deleteWatch` con el `lastWatchId`; se ofrece como `cancel`/`action` "Undo" en los avisos de `handleWatchEpisode` (duración 8 s).
- Nuevo `components/ui/bottom-sheet.tsx` (`BottomSheet`): Base UI Dialog con `Backdrop forceRender` (se dibuja aunque esté anidado), cerrar al tocar el fondo, arrastrar para cerrar con eventos de puntero (distancia 90 px o velocidad 0,5 px/ms; arriba con resistencia) y salida desde la posición del dedo (`.sheet-swiped`). `.sheet-mobile[data-open]` pasa a `animation-fill-mode: backwards` para que el arrastre pueda mover la hoja. `watch-sheets.tsx` lo usa.
- `ui/sonner.tsx`: `toastOptions.unstyled` con clases propias (vidrio, ícono en círculo por tipo con `group-data-[type=…]`, botones de acción y cancelar en píldora), `--width: 25rem`.
- `WatchDateSheet`: íconos y fecha de cada opción (`When`), elegir fecha y hora (`type="time"`, nunca en el futuro).
- `refreshRecommendations`: si el título tiene el género Animación (16), filtra `recommendations` y `similar` por `genre_ids` con 16 (si no queda ninguno, usa la lista completa). Migración `20261205170000_animated_recommendations`: borra las recomendaciones guardadas de títulos animados y pone `recommendationsCheckedAt` en NULL para que se vuelvan a pedir.
- Traducciones nuevas en `en.po`/`es.po`.

## 1.7.35 — 2026-12-05

Limpieza del código: la revisión automática de GitHub vuelve a pasar.

### Qué cambia

- **Nada que se vea distinto.** Es una versión de orden interno: se corrigieron los 63 avisos que hacían fallar la revisión automática ("Test") en GitHub cada vez que se subía una versión, y que te llegaban como notificación con una ❌.
- De paso, pequeñas mejoras que sí se notan poco:
  - la **lista de "Explorar"** ya no se vuelve a calcular en cada redibujado (un poco más ligera);
  - los lectores de pantalla anuncian mejor el botón de tipo de contenido.

### Detalles técnicos

- Lingui (`no-expression-in-message`): los textos traducibles ya no llevan `${objeto.propiedad}` ni llamadas a funciones; se pasan por variables con nombre (`{activeLabel}`, `{version}`, `{timeLeft}`…). Los catálogos `en.po`/`es.po` se renombraron igual para no perder traducciones.
- React Compiler (`purity`): `new Date()` / `Date.now()` salen del render a `lib/clock.ts` (`currentDate`, `nowMs`, `todayIso`, `currentYear`).
- React Compiler (`set-state-in-effect`): los ajustes de estado al cambiar datos pasan al patrón "valor anterior" durante el render (paleta de comandos, integraciones, Sonarr, modo cine del héroe, tráiler de fondo, apertura automática de la temporada).
- `explore-list-page`: `pages` memorizado con `useMemo` sobre `query.data`.
- Accesibilidad: `aria-label` en el botón de tipo de contenido, y comentarios `oxlint-disable` justificados donde el rol es intencional (radios con estilo, logo SVG, clic del héroe, botones sobre el tráiler).
- Código sin usar eliminado: `ExploreHome` (en `routes/_app/explore.tsx`) y `EpisodeBadge`.

## 1.7.34 — 2026-12-05

Marcar el siguiente episodio con un toque, temporadas con tu avance, una ficha técnica más completa y un "Dónde ver" más claro.

### Qué cambia

- **Botón "Marcar siguiente"** en las series: junto a los botones de la serie aparece **✓ T3 E05** (el episodio que te toca). Un toque y queda visto; el aviso trae **"Cambiar fecha"** por si lo viste otro día. Cuando ya estás al día, el botón desaparece.
  - **En el celular**, si bajas por la página y el botón queda fuera de la vista, aparece una **cápsula flotante** sobre la barra de abajo con el episodio y su nombre, para marcarlo sin volver arriba.
- **Ventana de Episodios:**
  - Arriba, una **barra de avance por tramos** (un tramo por temporada) con cuántos episodios llevas del total y el **porcentaje**.
  - Cada temporada en la fila de arriba muestra **tu porcentaje** (o ✓ si la terminaste).
  - Un botón claro **"Marcar los N episodios emitidos como vistos"** en la temporada que estás mirando (solo cuenta los que ya salieron; pide confirmación).
- **Ficha técnica** más completa:
  - **Clasificación por país** (por ejemplo 🇺🇸 TV-14, 🇲🇽 B, 🇪🇸 12), con la bandera de cada país.
  - **Tiempo total** de la serie (suma de todos los episodios, sin especiales).
  - **Tipo** de serie (Ficción, Documental, Miniserie, Reality…).
  - Enlace al **sitio oficial**, junto a IMDb, TMDB, Letterboxd y Trakt.
  - La primera vez que abras una ficha guardada de antes, Mediarium vuelve a pedir sus datos para sumar lo nuevo.
- **Dónde ver:**
  - Muestra **el país** de la lista con su bandera; si eres administrador, un engranaje te lleva directo a cambiarlo.
  - Nuevo grupo **"Gratis con anuncios"** (servicios gratuitos), separado de las suscripciones y de compra o alquiler.
  - **"Otros países"**: abre una lista de los países donde está disponible el título ("Disponible en N países") con sus servicios.
  - Crédito **"Datos de JustWatch"**, de donde salen estos datos.
  - Si no está disponible en tu país, lo dice claramente.
- **App móvil:** los servicios gratuitos siguen apareciendo con los de streaming.

### Detalles técnicos

- Nuevo `next-episode-action.tsx` (`NextEpisodeAction`): usa `findNextEpisode`, marca con `handleWatchEpisode` (con `onChangeDate` hacia `WatchDateSheet`); un `IntersectionObserver` muestra la cápsula flotante (portal, `sm:hidden`). `TitleActions` recibe la prop `next`.
- `title-seasons.tsx`: porcentaje en los chips, botón de marcar emitidos (`airedLeft`, reutiliza la confirmación de temporada). `title-tabs.tsx`: barra segmentada en la cabecera de `EpisodesDialog`.
- Ficha técnica: `getTitleExtras` agrega `release_dates` (películas) o `content_ratings` (series) al `append_to_response`; `TitleFacts` suma `certifications`, `homepage` y `showType` (esquema y prueba actualizados). Las copias sin `certifications` se vuelven a pedir una vez. El tiempo total se calcula en el cliente con `runtimeMinutes`.
- Disponibilidad: `readAvailability` emite `offerType: "free"` para `free`/`ads` (solo si el servicio no está ya como suscripción). El detalle devuelve `availabilityRegion`. Nueva ruta `titles.availabilityCountries` (`GET /titles/{id}/availability/countries`, caché en memoria de 12 h) con `getAvailabilityCountries` en core.
- Traducciones nuevas en `en.po`/`es.po`.

## 1.7.33 — 2026-12-05

Ventanas que aparecen con suavidad, al estilo iOS.

### Qué cambia

- **Todas las ventanas flotantes** (Episodios, Saga, Ficha técnica, confirmaciones, Cambiar fecha…) aparecen ahora con una animación suave en vez del "zoom" brusco de antes:
  - el **fondo** se oscurece y se difumina con un desvanecido;
  - la **ventana** crece levemente, sube un poquito y se desvanece al entrar, con la curva de animación tipo Apple (arranca rápido y frena suave); al cerrarse hace lo contrario, un poco más rápido;
  - unos 0,3 segundos al abrir y 0,2 al cerrar: rápido, pero sin brusquedad.
- **En el celular**, la ventana de Episodios y las hojas de opciones de un episodio (Ver de nuevo, Cambiar fecha…) **suben deslizándose desde abajo** y bajan al cerrarse, como en iOS. La ventana de Episodios ahora sale pegada al borde inferior, como una hoja.
- Si tu sistema tiene activado "reducir movimiento", las hojas aparecen sin animación.

### Detalles técnicos

- `dialog.tsx` y `alert-dialog.tsx`: `duration-300` (`data-closed:duration-200`), `ease-[cubic-bezier(0.32,0.72,0,1)]`, `slide-in-from-bottom-2`, fondo `bg-black/65` con `backdrop-blur-md`.
- `globals.css`: animaciones `mediarium-sheet-in/out` para la clase `.sheet-mobile` en pantallas de menos de 640 px (fuera de las capas de utilidades para ganarle al zoom), sin animación con `prefers-reduced-motion`.
- `watch-sheets.tsx` y `EpisodesDialog` usan `.sheet-mobile`; la ventana de Episodios en celular va anclada abajo.

## 1.7.32 — 2026-12-05

La fila de temporadas se mueve sola hasta tu temporada.

### Qué cambia

- **Ventana de Episodios:** al abrirse, la fila de temporadas se desplaza sola hasta **tu temporada** (por ejemplo **T23** en One Piece) y la deja **centrada**, igual que la lista baja hasta tu episodio. Antes podía quedarse al principio (T1) porque se movía mientras la ventana todavía estaba apareciendo con su animación; ahora lo vuelve a confirmar cuando termina de abrirse.

- **Sin el ojo general** junto a la fila de temporadas: cada episodio ya tiene el suyo en la miniatura (el de "mostrar todos los títulos" sigue en el cuadro de progreso del Resumen).

### Detalles técnicos

- `title-seasons.tsx`: en la ventana (`picker`) no se muestra el botón de mostrar todos los títulos. El chip elegido se centra con `scrollTo` sobre la fila (`chipRowRef`, con `relative` para que `offsetLeft` sea relativo a ella), al montar y otra vez a los 120 y 450 ms.

## 1.7.31 — 2026-12-05

Episodios más rápidos de marcar, al estilo de las apps de seguimiento: un botón, un aviso con "Cambiar fecha" y hojas que suben desde abajo.

### Qué cambia

- **Cada episodio, más limpio:**
  - Miniatura a la izquierda, **sin la píldora E05**. Abajo a la izquierda de la miniatura, el **ojo de spoiler** como botón de vidrio (solo en episodios sin ver); al tocarlo se ilumina y aparecen título y sinopsis.
  - **Título más chico** con su número delante: en animes largos el **número absoluto** resaltado (**#1160 Encuentro en un campo nevado…**), en series normales el número de episodio (**5. Tu acero**).
  - Debajo, en gris: **E05 · 3 may 2026 · 24 min** (en animes; la temporada ya está marcada arriba) o **4 may 2019 · 24 min** (en series normales).
  - Si ya lo viste, una línea verde: **Visto · 5 dic 2026**.
  - **En el celular solo el título**, sin sinopsis, para ahorrar espacio; **en la computadora** la sinopsis aparece en dos líneas cuando ya lo viste o lo destapaste con el ojo.
- **Un solo botón redondo grande a la derecha:**
  - Sin ver: un toque y queda **marcado al instante como visto ahora**. Abajo aparece el aviso **"Marcado como visto · ahora"** con el botón **"Cambiar fecha"**.
  - Ya visto: muestra ✓ (o **2x, 3x…** si lo viste varias veces) y al tocarlo sube una hoja con **Ver de nuevo**, **Cambiar fecha** y **Eliminar esta visualización** (en rojo).
  - Se fueron el cuadrito de la izquierda y el calendario de la derecha: sus funciones pasaron a estas hojas.
- **"Cambiar fecha"** abre una hoja que **sube desde abajo** en el celular (ventana centrada en la computadora), con la página difuminada: **Ahora · Hoy · Ayer · Fecha de estreno · La semana pasada · El mes pasado · Elegir una fecha**. Mueve la última visualización a esa fecha.

### Detalles técnicos

- `getUserTitleInfo` devuelve `episodeLog` (por episodio: `count`, `lastWatchId`, `lastWatchedAt`) desde la misma consulta de visualizaciones; `UserInfo.episodeLog` en la API. Prueba nueva en `tracking.test.ts`.
- Web: `watch-sheets.tsx` (`WatchDateSheet`, `EpisodeWatchedSheet`, hoja inferior en celular con `max-sm:`); `title-seasons.tsx` con la fila nueva, "ver de nuevo" (`logWatch`), "eliminar esta visualización" (`deleteWatch`, o desmarcar si era la única) y cambio de fecha (`deleteWatch` + `logWatch`, pidiendo al servidor el ID de la última visualización si aún no se conoce). `handleWatchEpisode` acepta `onChangeDate` para el aviso y escribe la visualización de forma optimista.

## 1.7.30 — 2026-12-05

Ventana de Episodios más grande.

### Qué cambia

- **La ventana de Episodios ocupa casi toda la pantalla:** más ancha (hasta unos 1100 px) y casi todo el alto, con un margen chico. Entran muchos más episodios a la vista sin desplazarse.
- **Al tocar el ojo de un episodio**, si su sinopsis queda por debajo del borde, la lista baja sola lo justo para mostrarlo completo.

### Detalles técnicos

- `title-tabs.tsx`: `EpisodesDialog` con `sm:h-[calc(100dvh-3rem)]` y `sm:max-w-[min(calc(100%-3rem),70rem)]`.
- `title-seasons.tsx`: `toggleRevealed` hace `scrollIntoView({ block: "nearest" })` del episodio al mostrarlo.

## 1.7.29 — 2026-12-05

Episodios en una ventana flotante, al estilo de las apps de streaming.

### Qué cambia

- **Episodios se abre en una ventana**, igual que la Saga de las películas: la ficha queda siempre en el Resumen y la ventana aparece encima, con el fondo difuminado.
  - Se abre desde el botón **Episodios** de la fila de botones, desde la pestaña **Episodios** de la barra de arriba, desde la tarjeta "Te toca" del Resumen y desde Continuar viendo o Próximos episodios.
  - Arriba, el nombre de la serie y una **fila de temporadas** para elegir (T1, T2… y "SP" para especiales). En series largas como One Piece la fila se desliza de lado; las temporadas ya completas llevan un ✓. Si la serie tiene una sola temporada, la fila no aparece.
  - Se abre **en tu temporada**, con el episodio que te toca a la vista e iluminado (o el próximo estreno, si estás al día).
  - Debajo, **solo los episodios de esa temporada**, con su propia barra para bajar; la fila de temporadas queda fija arriba.
  - Cada episodio funciona igual que antes: marcar visto, ojo para mostrar título y sinopsis, calendario, y marcar o desmarcar la temporada entera. Arriba a la derecha siguen el ojo general, el orden y el menú (marcar toda la serie, agrupar temporadas como TVDB).
  - En el celular la ventana ocupa casi toda la pantalla, y **el botón Atrás la cierra** (no te saca de la ficha). Lo mismo con la ventana de la Saga.

### Detalles técnicos

- `title-tabs.tsx`: la página siempre muestra el Resumen; `useTitleTabs` abre `episodes` / `saga` como ventanas guardadas en la dirección (`?tab=…`) con una entrada nueva en el historial (`onTabChange(tab, { push: true })`), y al cerrarlas desde la ventana vuelve atrás. Nuevo `EpisodesDialog`; `TitleTabPanels` solo con el Resumen.
- `title-seasons.tsx`: `layout="picker"` (fila de temporadas fija con desplazamiento lateral y solo la temporada elegida, sin plegar); `layout="accordion"` sigue disponible.
- `titles.$id.tsx`: `replace: !options?.push`.

## 1.7.28 — 2026-12-05

Arreglos en Resumen | Episodios de las series.

### Qué cambia

- **Resumen siempre te sube al póster:** las pestañas aparecen en la barra de arriba un poco antes de lo que el código consideraba "ya bajaste"; en esa franja, pulsar Resumen no hacía nada. Ahora ambos usan el mismo punto, en todas las series y películas.
- **Episodios se abre donde estás aunque estés al día:** si ya viste todo lo emitido (por ejemplo Ranma ½ esperando el próximo episodio), antes no se desplegaba ninguna temporada. Ahora se abre la temporada del **próximo estreno** (o la del último episodio emitido) y te lleva a ese episodio.
- **Botón Episodios más simple:** dice solo **"Episodios"** (sin "3 T · 36 EP"), y mientras ves los episodios cambia a **"Resumen"** para volver. En la barra de arriba, la pestaña también dice solo "Episodios".

### Detalles técnicos

- `title-tabs.tsx`: `NAV_TABS_OFFSET = 68` compartido por el `IntersectionObserver` y `select()`; `EpisodesActionButton` alterna entre "Episodios" y "Resumen"; sin contadores en las pestañas.
- `title-seasons.tsx`: `focusTarget` usa el próximo episodio o, al día, `findAiringEpisodes` (próximo estreno o último emitido).

## 1.7.27 — 2026-12-05

La barra de arriba de vidrio, más ancha y asentada.

### Qué cambia

- **Más ancha:** la cápsula de la barra de arriba ocupa casi todo el ancho de la ventana, con un margen chico a los lados.
- **Ya no "flota" sobre el contenido cortado:** el espacio de arriba de la cápsula tiene ahora una base oscura (sólida arriba y que se desvanece hacia abajo, con un leve difuminado). Las portadas e imágenes que suben al bajar por la página ya no se ven cortadas por encima de la barra.

### Detalles técnicos

- `nav-bar.tsx`: capa de fondo `from-background via-background/85 to-transparent` con `backdrop-blur-md` y máscara en degradado detrás de la cápsula; la cápsula ya no usa el ancho máximo del contenido. Esqueleto de `_app.tsx` acorde.

## 1.7.26 — 2026-12-05

Barra de abajo del celular de vidrio líquido.

### Qué cambia

- **Barra de abajo del celular (Siguiendo, Descubrir, Buscar, Perfil) con liquid glass:** ahora es una **cápsula flotante** separada de los bordes, con las esquinas muy redondeadas, que deja ver la página por detrás difuminada. La pestaña activa tiene una **burbuja de vidrio** del color del tema que se desliza de una a otra.
- Los avisos (los mensajes que aparecen abajo) ahora salen **por encima de la barra** en el celular, para que no la tapen.
- El contenido de las páginas deja un poco más de espacio abajo, para que lo último no quede detrás de la barra.
- Los **números del Top 10** se alinearon de nuevo con el borde inferior del póster, que con las tarjetas nuevas quedó más abajo.

### Detalles técnicos

- `nav-bar.tsx` (`MobileTabBar`): cápsula `rounded-[1.75rem] bg-background/50 backdrop-blur-2xl backdrop-saturate-150` con margen y área segura; el indicador pasa de línea superior a burbuja `w-16` (`MOBILE_INDICATOR_WIDTH = 64`).
- `_app.tsx`: `pb-[calc(5.5rem+env(safe-area-inset-bottom))]` en celular. `__root.tsx`: `mobileOffset` del `Toaster`.
- `top-ten-section.tsx`: número a `bottom-[3.5rem]`.

## 1.7.25 — 2026-12-05

Barra de arriba de vidrio líquido, "Continuar viendo" cinematográfico y el marco de los pósters arreglado.

### Qué cambia

- **Barra de arriba "liquid glass":** deja de ser una franja pegada al borde y pasa a ser una **cápsula flotante de vidrio**, separada un poco de los bordes, con las esquinas redondeadas. Lo que pasa por detrás se ve difuminado y con más color, y tiene un brillo fino en el borde superior, al estilo de iOS 26. En el celular igual, con un margen más chico.
- **"Continuar viendo" con diseño propio**, más cinematográfico:
  - La tarjeta es **toda imagen**, más grande, sin el bloque de abajo.
  - Arriba a la izquierda, una **pastilla de vidrio**: "Te toca", "Continuar · quedan 12 min" o "Película".
  - Abajo, sobre la imagen: el **nombre en letra grande**, el episodio (**S23 E1160 · Encuentro en un campo…**) y cuántos llevas (1159/1180 episodios).
  - Abajo a la derecha, un **anillo de progreso** que se llena según lo que llevas, con ▶ en el centro; al pasar el mouse se ilumina con el color del tema, igual que el marco de la tarjeta.
  - Si dejaste algo a medias en Plex o Jellyfin, una **línea luminosa** en el borde inferior muestra cuánto viste.
- **Pósters:**
  - Al pasar el mouse **ya no se corta el borde de arriba**: se quitó el pequeño salto (las filas que se deslizan de lado cortaban lo que sobresalía) y el marco ahora se dibuja por dentro del póster.
  - **Marco un poco más grueso** (fino pero notorio), que se ilumina con el color del tema al pasar el mouse.

### Detalles técnicos

- `nav-bar.tsx`: el `header` es transparente y contiene una cápsula `rounded-2xl bg-background/55 backdrop-blur-2xl backdrop-saturate-150 ring-white/10` con sombras internas y un brillo `before:` en degradado. Esqueleto de `_app.tsx` acorde. Observadores de las pestañas y las píldoras ajustados a la nueva altura (`-68px`, `-72px`).
- `continue-watching-card.tsx`: tarjeta `aspect-[16/10]` `w-72`/`w-80`, texto sobre la imagen, anillo SVG de progreso; esqueleto acorde.
- `title-card.tsx`: sin `-translate-y-1`; el marco es una capa `ring-inset` (`ring-[1.5px]`, `ring-2` al pasar el mouse) encima de la imagen.

## 1.7.24 — 2026-12-05

Tarjetas de póster con diseño propio y un Resumen más compacto.

### Qué cambia

- **Tarjetas de póster nuevas** (Descubrir, Top 10, biblioteca, recomendaciones, filmografías, perfil):
  - **El póster es el protagonista:** sin el bloque con fondo debajo, con esquinas más redondeadas.
  - La **nota** va en una **pastilla de vidrio** sobre la esquina inferior izquierda del póster, con una sombra suave para que siempre se lea.
  - Tu **estado** (viendo / completado) es un **punto brillante** en la esquina inferior derecha.
  - El **progreso de episodios** es una **línea luminosa** en el borde inferior del póster.
  - Debajo, solo el **título** y **"2026 · Anime"** en texto fino. Se fue la píldora "PELÍCULA".
  - Al pasar el mouse, el póster **se eleva** con un brillo del color de la página y el título se ilumina.
- **Resumen más compacto:**
  - Menos espacio entre la sinopsis, las tarjetas de episodios, Reparto y el resto de secciones.
  - El botón **"Mostrar títulos"** deja de ocupar una fila sola: ahora es un **ojito** en la esquina del cuadro de progreso.

### Detalles técnicos

- `title-card.tsx`: `CardInner` rediseñado (póster `rounded-2xl` con `group-hover:-translate-y-1` y sombra `shadow-primary/50`, nota y punto de estado sobre el póster, `ProgressBar` con degradado y brillo, textos sin píldora de tipo). `TitleCardSkeleton` acorde.
- `title-overview.tsx`: `space-y-8` (antes 12) y el botón de mostrar títulos dentro del cuadro de progreso.

## 1.7.23 — 2026-12-05

La cabecera de la ficha, bien distribuida.

### Qué cambia

- **"Dónde ver" al ras del borde inferior del póster**, de verdad: debajo quedaba un marcador invisible (el que hace aparecer las pestañas en la barra de arriba al bajar) que sumaba 20 px de espacio y empujaba los íconos de streaming hacia arriba.
- **Más aire entre la línea de datos** (Serie · TV-14 · 1999 · Animación) **y la de calificaciones** (IMDb · AL · TMDB).

### Detalles técnicos

- `title-hero.tsx`: sin botones de pestañas, el contenedor del marcador lleva `-mt-5` para anular el `gap-5` de la columna; el marcador (`title-tabs.tsx`) usa `h-px -mb-px`.
- `title-scores.tsx`: `mt-4`.

## 1.7.22 — 2026-12-05

La ficha técnica se queda con los logos de cadenas y estudios y los enlaces a otros sitios; el final del Resumen deja solo las palabras clave.

### Qué cambia

- **Ficha técnica (ⓘ) más completa:**
  - **Cadenas y estudios con su logo**, como antes al final del Resumen. Si son muchos (algunos animes tienen más de 30 cadenas), se ven los 8 primeros y un botón **"+N más"** para mostrar el resto.
  - **Enlaces con los colores de cada sitio:** IMDb (amarillo), TMDB (con su logo), Letterboxd (con sus tres círculos, en películas) y Trakt (rojo).
  - **"1 temporadas" → "1 temporada"**: las temporadas y episodios ahora respetan el singular y el plural.
- **Final del Resumen más limpio:** se quitaron "Cadenas y estudios" y "Más en" (IMDb / TMDB), que ahora están en la ficha técnica. Queda solo **Palabras clave**. Vale para películas, series y animes.

### Detalles técnicos

- `title-info-dialog.tsx`: bloque de marcas (`networks` + `companies` sin repetir, `BRANDS_SHOWN = 8`), enlaces con estilos propios (`TmdbLogo` en TMDB) y `plural()` para temporadas y episodios.
- `title-overview.tsx`: `Details` solo con palabras clave (no se muestra si no hay).

## 1.7.21 — 2026-12-05

Series y animes con la misma cabecera que las películas, episodios mejor ordenados en el celular y la barra de arriba del celular con el logo.

### Qué cambia

- **Cabecera de series y animes igual que la de películas:**
  - Desaparece la barra grande **Resumen | Episodios** de la cabecera.
  - El botón **Episodios (23 T · 1179 EP)** sube a la fila de **Viendo · ♥ · ⓘ**. Al pulsarlo se abre la lista de episodios (el botón queda iluminado) y, pulsado otra vez, vuelve al Resumen.
  - **"Dónde ver" baja al borde inferior del póster**, como en las películas.
  - Al bajar por la página, **Resumen | Episodios** siguen apareciendo arriba, en la barra de navegación.
- **Lista de episodios:**
  - En el celular, el **cuadrito de visto va en la esquina superior izquierda** de la miniatura y la píldora **E25 en la esquina inferior derecha**, así no se tapan.
  - El **ojo de cada episodio pasa a la derecha, junto al calendario**, del mismo tamaño y alineados (uno sobre otro en el celular, uno al lado del otro en la computadora).
  - Ojo y calendario **se iluminan con el color de la ficha** al pasar el mouse, y el ojo queda iluminado mientras ese episodio está a la vista.
- **Barra de arriba en el celular:**
  - Ahora muestra el **logo M** (también al bajar en una ficha, un poco más chico) y la **lupa de búsqueda**.
  - Se quitó la letra de tu perfil ("J"): Perfil ya está en la barra de abajo.
  - Al bajar en una ficha queda: ← · M · Resumen | Episodios · ⚙.

### Detalles técnicos

- `title-tabs.tsx`: `TitleTabBar` ya no pinta pestañas en la cabecera (solo el marcador para la barra de arriba y la ventana de Saga); nuevo `EpisodesActionButton`. `title-detail-content.tsx` lo pasa a `TitleActions`; `TitleHero` alinea "Dónde ver" con el póster en todos los casos.
- `title-seasons.tsx`: botón de visto `start-1.5 top-1.5` y píldora `end-1.5` en celular; ojo por episodio como `Button` fantasma junto a `LogWatchDialog`, con `hover:text-primary` y estado activo `bg-primary/15`, y un hueco del mismo tamaño cuando no hay ojo.
- `nav-bar.tsx`: logo siempre visible (`size-6` en modo compacto en celular), lupa visible en celular salvo en modo compacto, sin avatar móvil.

## 1.7.20 — 2026-12-05

Ficha técnica en una ventana, la cabecera de las películas reordenada, íconos de Rotten Tomatoes al estilo Plex y el póster en español de vuelta.

### Qué cambia

- **Ficha técnica:** un botón nuevo (ⓘ) junto al corazón abre una ventana con los datos del título:
  - **título original** y **título oficial en inglés** (también en animes y películas japonesas);
  - estado (Estrenada, En emisión, Finalizada…), fecha de estreno o primera y última emisión;
  - duración, o temporadas y episodios;
  - clasificación, idioma original y **país de producción con su bandera**;
  - estudios y cadenas, **presupuesto y recaudación** (películas);
  - enlaces a **TMDB, IMDb, Letterboxd y Trakt**.
- **Cabecera de las películas reordenada:**
  - Ya no hay pestañas Resumen | Saga debajo de "Dónde ver". El botón **Saga 4/6** (con trofeo dorado si está completa) va en la misma fila que "Lista" y "Marcar como visto", y abre la ventana de la saga.
  - **"Dónde ver" baja hasta el borde inferior del póster** en todas las películas, tengan saga o no.
  - Al bajar por la página, **Resumen | Saga** siguen apareciendo arriba, en la barra de navegación.
  - **"Registrar visionado…" es ahora un botón redondo con un calendario**, junto al corazón.
  - Las series y animes no cambian: siguen con Resumen | Episodios.
- **Calificaciones:**
  - Más espacio entre la línea de datos (Película · PG · 2021…) y la de calificaciones.
  - Rotten Tomatoes con íconos al estilo Plex: **tomate rojo** o **mancha verde** para los críticos (según pase o no del 60 %), y **palomitas llenas** o **palomitas volcadas** para el público. Se fue el emoji 🤢.
- **Póster en español otra vez:** TMDB a veces marca como principal el póster en inglés aunque se le pida en español, y desde la 1.7.17 las listas usaban el de la ficha (por eso "La galerista" salía como "The Gallerist"). Ahora, al cargar un título, Mediarium pide sus pósters y **elige el que está en español (primero el latino)**. Los títulos de tu biblioteca se actualizan esta noche en la tarea de las 3:00; los demás, al abrirlos.

### Detalles técnicos

- Ficha técnica: `title-info-dialog.tsx` (`TitleInfoButton`). `TitleExtras.facts` nuevo (`countries`, `languages`, `budget`, `revenue`, `seasons`, `episodes`, `lastAirDate`) desde los detalles de TMDB; columna `titleExtras.facts` (migración `20261205160000_title_extras_facts`); las copias sin `facts` se vuelven a pedir una vez. `TitleExtrasOutput.facts`.
- Películas: `TitleTabBar` deja un marcador invisible (para la barra de arriba) y `SagaActionButton` va en `TitleActions` (prop nueva `saga`, y `title` para la ficha). `TitleHero` recibe `headerTabs`: sin pestañas, el hueco que alinea con el póster va antes de "Dónde ver". `LogWatchDialog` de películas: botón redondo con `IconCalendarPlus`.
- `title-scores.tsx`: íconos SVG propios (tomate, mancha, palomitas, palomitas volcadas) y `mt-2.5`.
- Pósters: `getMovieDetails`/`getTvDetails` piden `images` con `include_image_language=<idioma>,null` y `pickLocalizedPoster` elige el póster del idioma (región primero, nunca España para Latinoamérica si hay otro). Migración `20261205150000_refetch_library_posters` (marca los títulos de la biblioteca para refrescarse).
- Pruebas: `localized-poster.test.ts`, hechos en `title-extras.test.ts`.

## 1.7.19 — 2026-12-05

Calificaciones de IMDb y AniList automáticas para todos, en una línea limpia al estilo Plex, y la duración de las películas.

### Qué cambia

- **IMDb automático, sin claves ni cuentas:** IMDb publica gratis un archivo oficial con las notas de todas sus películas y series (permitido para uso personal). Mediarium lo descarga **una vez por semana** (unos 8 MB) y guarda solo los títulos con más de 1.000 votos. Así cada ficha muestra su nota de IMDb **al instante, sin hacer ninguna consulta** por título. La primera descarga se hace sola al arrancar esta versión.
- **AniList para anime:** las fichas de anime muestran la nota de AniList (gratis, sin clave), buscada por su título original japonés y comprobando el año, para no confundirla con un remake. Se guarda una semana.
- **Rotten Tomatoes 🍅 🍿 y Metacritic** siguen siendo un extra opcional con la clave gratuita de MDBList (Ajustes → Metadatos). El texto de esa sección ahora lo explica.
- **Línea de calificaciones al estilo Plex:** sin burbujas, solo el logo chico y el número en negrita, uno al lado del otro: `IMDb 8.4 · 🍅 94% · 🍿 96% · AL 86% · TMDB 82%`. Al pasar el mouse por IMDb se ven sus votos, y IMDb y TMDB abren su página.
- **Arreglado el logo de TMDB invisible:** la ficha tiene la línea de datos dos veces (una para celular, oculta en computadora) y el logo usaba un identificador repetido que apuntaba a la copia oculta. Por eso se veía solo "82%" en una burbuja vacía.
- **Duración en las películas:** la línea de datos muestra cuánto dura, por ejemplo "3 h 1 min".

### Detalles técnicos

- Tabla nueva `imdbRatings` (`imdbId`, `rating`, `votes`; migración `20261205140000_imdb_ratings`). `packages/core/src/imdb-ratings.ts`: `refreshImdbRatings()` descarga `datasets.imdbws.com/title.ratings.tsv.gz` en streaming (`DecompressionStream`), filtra `MIN_VOTES = 1000` y reemplaza la tabla en una transacción; `refreshImdbRatingsIfStale()` al arrancar; también en el trabajo semanal `optimizeDb`. Marca `imdbRatingsUpdatedAt` en ajustes.
- `ratings.ts`: `getTitleRatings` une IMDb del archivo (sin red), AniList (`graphql.anilist.co`, `pickAnilistScore` por año ±1) para anime (idioma `ja` + género 16, `titleHasGenre`) y MDBList si hay clave. `TitleRatingsOutput.anilist` nuevo.
- Web: `title-scores.tsx` en línea sin bordes, insignia AniList; `TmdbLogo` con `useId` para el degradado; `title-hero.tsx` muestra `runtimeMinutes` en películas.
- Pruebas: `imdb-ratings.test.ts` (`parseRatingLine`) y `pickAnilistScore`.

## 1.7.18 — 2026-12-05

Episodios sin spoilers pero con el título del que te toca, un ojito por episodio, el ✓ sobre la miniatura en el celular y tarjetas del Resumen más compactas.

### Qué cambia

- **El episodio que te toca muestra su título**, sea el 1 (si no empezaste) o por donde vayas. Solo el título: **nunca su resumen**. Vale en el Resumen ("Empieza aquí" / "Te toca") y en la lista de Episodios. Los demás episodios sin ver siguen ocultos como "Episodio N".
- **Un ojito por episodio:** cada episodio oculto tiene su propio 👁 al lado. Al tocarlo se muestran **su título y su sinopsis, solo de ese episodio**, y con otro toque se vuelven a ocultar. El ojo de arriba ("Mostrar títulos") sigue sirviendo para mostrar todos de una vez.
- **Celular:** el cuadrito para marcar visto pasa a ir **sobre la esquina de la miniatura**, así la lista ya no pierde una columna. En la computadora sigue a la izquierda.
- **Pestaña Resumen siempre te sube:** al bajar en una ficha, pulsar **Resumen** (en la barra de arriba) no hacía nada si ya estaba marcada, y en las películas siempre lo está. Ahora pulsar la pestaña abierta te lleva arriba (Resumen) o al inicio de la lista (Episodios), en películas, series y animes.
- **Resumen de series más compacto en la web:** las tarjetas "Empieza aquí / Te toca" y "Último episodio / Próximo" ahora son horizontales (imagen chica al costado y los datos al lado), una debajo de la otra, junto al cuadro de progreso, también más compacto. Mismos datos, la mitad de alto.

### Detalles técnicos

- `title-seasons.tsx`: `revealedIds` (estado local) con un botón de ojo por episodio; `showName` incluye el próximo episodio (`nextEpisode`) y `showOverview` no. Botón de visto duplicado sobre la miniatura (`sm:hidden`), el de la izquierda queda `hidden sm:flex` cuando hay miniatura.
- `title-tabs.tsx`: `select()` también desplaza cuando la pestaña ya está abierta.
- `title-overview.tsx`: `EpisodeCard` horizontal (miniatura `w-32`–`w-40`, `min-h-[5.5rem]`); la tarjeta del próximo episodio ya no oculta el nombre. Rejilla `lg:grid-cols-[1.4fr_1fr]` con las tarjetas apiladas.

## 1.7.17 — 2026-12-05

Vuelven las pestañas Resumen | Saga, la ventana de Saga se adapta a su tamaño, el corazón se mantiene presionado y se acaban los pósters guardados de más.

### Qué cambia

- **Pestañas de las películas:** vuelven **Resumen | Saga** junto al póster, y al bajar suben a la barra de arriba como antes. Ahora **Saga abre la ventana flotante** (con el fondo difuminado) y Resumen queda marcado.
- **Ventana de Saga a la medida:** crece según cuántas películas tenga la saga, hasta casi el alto de la pantalla, y solo entonces aparece la barra para bajar. Una saga de 2 o 3 películas queda compacta.
- **Corazón: se mantiene presionado**, igual que el ✓ de las tarjetas. Al presionarlo se llena un **anillo rosa** alrededor; si lo sueltas antes, no cambia nada y te avisa "Mantén presionado un poco más". Vale para agregar y para quitar, en la cabecera del tráiler y en la fila de botones.
- **Un solo póster por título:** las listas (Top 10, Descubrir, recomendaciones) ahora muestran el **mismo póster que la ficha** del título (antes podía salir uno en español en la lista y otro en inglés en la ficha).
- **Mucho menos espacio en pósters:** para cada película recomendada o de una lista, Mediarium calculaba su "huella de color" (el difuminado que se ve mientras carga la imagen) **descargando y guardando el póster completo para siempre**, aunque nunca abrieras ese título. Por eso se acumulaban decenas de miles de pósters. Ahora usa una **miniatura de 92 px que no se guarda**. Los pósters que sobran se van borrando solos con la limpieza semanal de imágenes que no están en ninguna biblioteca.

### Detalles técnicos

- `title-tabs.tsx`: vuelve la pestaña `saga` (con `CollectionTabLabel`); `select("saga")` abre `SagaDialog` en vez de cambiar de panel. El diálogo usa `max-h-[calc(100dvh-2.5rem)]` y altura según su contenido.
- `favorite-button.tsx`: mantener presionado 700 ms con anillo SVG (mismo patrón que `HoldToConfirmButton`), con aviso al soltar antes; se quitó el diálogo de confirmación.
- `image-cache.ts`: `loadImageForPreview()` lee la copia guardada o baja un tamaño mínimo (pósters w92, fondos w300, episodios w92, fotos w45) **sin guardarlo**; `generateThumbHash` lo usa. `fetchRemoteImage` acepta un tamaño.
- `ensureBrowseTitlesTransaction` devuelve el `posterPath` guardado de los títulos ya completos y `withTitleIds` lo usa en las listas.
- Pruebas nuevas en `image-cache.test.ts` y `metadata.test.ts`; mocks de `image-cache` actualizados.

## 1.7.16 — 2026-12-05

Calificaciones de IMDb y Rotten Tomatoes, Saga en una ventana, corazón con ruedita y un caché de imágenes mucho más liviano.

### Qué cambia

- **Calificaciones de varios sitios en cada ficha**, en una fila de "pastillas" debajo del año y los géneros:
  - **IMDb** (con su número de votos al pasar el mouse, y enlace a su página), **Rotten Tomatoes** 🍅 de críticos (🤢 si baja de 60 %), el **Popcornmeter** 🍿 del público, **Metacritic** (con su color verde, amarillo o rojo) y **TMDB** en porcentaje, con enlace.
  - TMDB sale siempre. Las demás necesitan una **clave gratuita de MDBList**, que se pone en **Ajustes → Metadatos** (o con `MDBLIST_API_KEY`). La clave se comprueba antes de guardarla y luego solo se muestran sus últimos 4 caracteres.
  - Cada título se consulta **como máximo una vez por semana** y se guarda en tu servidor. Si MDBList falla, se reintenta al día siguiente, no en cada visita. La clave gratuita da 1.000 consultas al día.
  - La estrella con la nota de TMDB y el logo de TMDB de la línea de datos pasan a esta fila.
- **Saga en una ventana flotante:** en las películas de una saga ya no hay pestañas Resumen | Saga. Donde iban las pestañas aparece un **botón con el nombre de la saga**, el progreso (4/4) y un trofeo dorado si está completa. Al pulsarlo, la saga se abre en una **ventana centrada con el fondo difuminado**, como el buscador, con su propia barra para bajar si es larga.
  - Las series y animes mantienen sus pestañas **Resumen | Episodios**.
  - Una dirección con `?tab=saga` abre directamente la ventana.
- **Corazón:** al marcarlo ahora se ve una **ruedita circular** girando un momento mientras se guarda, como en los demás botones.
- **Caché de imágenes más liviano** (bueno para cualquier servidor con Mediarium):
  - Las **imágenes de episodios** se guardan en **500 px de ancho en vez de 1280**. Se ven igual de nítidas (en la app se muestran en 128–400 px), pero pesan unas 4 veces menos.
  - Al instalar esta versión, Mediarium **borra una sola vez** las imágenes de episodios grandes. Las que abras vuelven al momento en el tamaño nuevo, y el resto se repone en la tarea nocturna de imágenes.
  - Cada domingo, en el mantenimiento de la base de datos, se borran las imágenes de títulos que **no están en la biblioteca de nadie** (cosas que solo miraste en Descubrir o en la búsqueda), si tienen más de un mes. Si vuelves a abrir ese título, se descargan otra vez.
  - Pósters, fondos, fotos del reparto y logos de tus títulos no se tocan.

### Detalles técnicos

- Calificaciones: tabla nueva `titleRatings` (JSON + `fetchedAt`, migración `20261205130000_title_ratings`), `packages/core/src/ratings.ts` (`getTitleRatings`, `mapMdblistRatings`, clave `mdblistApiKey` en ajustes o `MDBLIST_API_KEY`, `testMdblistApiKey`), endpoint `titles.ratings` (`GET /titles/{id}/ratings`) y `admin.settings.testMdblist`. `AdminSettingsOutput.mdblist` y `AdminSettingsUpdateInput.mdblist`. Consulta `https://api.mdblist.com/tmdb/{movie|show}/{id}`. Web: `title-scores.tsx` y `mdblist-key-section.tsx`. Pruebas en `ratings.test.ts`.
- Saga: `useTitleTabs` ya no ofrece la pestaña `saga`; `SagaButton` (en `title-tabs.tsx`) abre `CollectionPanel` (prop nueva `bare`) dentro de un `Dialog` con desplazamiento interno. Se quitó `CollectionTabLabel`.
- Corazón: `FavoriteButton` muestra un anillo girando y espera al menos 650 ms.
- Imágenes: `IMAGE_CATEGORY_SIZES.stills` = `w500`. `shrinkCachedStillsOnce()` (core/cache) se ejecuta al arrancar y deja la marca `imageCacheStillsSize` en ajustes. `sweepUnusedImages()` se ejecuta en el trabajo semanal `optimizeDb`, usando `getImageFilenamesForTitles(getLibraryTitleIds())` como lista de imágenes a conservar.
- `.env.example` y `docker-compose.yml`: `MDBLIST_API_KEY`.

## 1.7.15 — 2026-12-05

Ajustes con panel lateral, corazón más seguro, tráileres con un solo criterio (latino, subtitulado u original) y portada con capturas reales.

### Qué cambia

- **Ajustes rediseñados, con un panel a la izquierda** (como BookOrbit). Antes era una sola página larga; ahora cada cosa tiene su sección y se llega con un clic:
  - **Tú:** Perfil, Plataformas de streaming, Apariencia (idioma, tamaño del texto y tráiler de fondo).
  - **Conexiones:** Servidores multimedia (Plex, Jellyfin, Emby, Sonarr, Radarr) e Importar.
  - **Servidor** (solo administradores): Estado del sistema, Metadatos (idioma de la información, país y tráileres latinos), Sonarr, Usuarios y acceso, Actualizaciones.
  - **Mantenimiento** (solo administradores): Copias de seguridad y Caché.
  - Arriba del panel hay un **buscador de ajustes**; abajo, **Cerrar sesión** y la versión.
  - Cada sección abre con una cabecera: ícono, ruta (Ajustes › grupo), título y una frase de qué hace.
  - **En el celular** se ve primero la lista de secciones; al tocar una se abre, con una flecha para volver.
  - Cada sección tiene su propia dirección (por ejemplo `/settings?section=backups`), así que el botón Atrás del navegador funciona y se puede guardar en favoritos.
- **Corazón (favoritos):**
  - Al marcarlo muestra una **ruedita mientras se guarda** y no se puede pulsar dos veces seguidas.
  - Para **quitar** un favorito ahora **pide confirmación**, igual que quitar un título de la biblioteca. Así un clic sin querer no lo borra.
  - Vale para el corazón del tráiler y el de la fila de botones.
- **Tráileres: un solo criterio, sin botón de subtítulos.** El tráiler de fondo siempre se ve a pantalla completa en la cabecera, sin achicarse. Se quitó el botón CC y ya no se piden subtítulos automáticos a YouTube (se veían mal o quedaban tapados). En su lugar se elige mejor el tráiler, en este orden:
  1. el tráiler oficial **doblado al español latino**;
  2. si no hay, un tráiler oficial **subtitulado al español** (con los subtítulos ya grabados en el video);
  3. si tampoco hay, el **tráiler oficial original**.
  - Con la clave de YouTube puesta, si TMDB solo tiene el subtitulado, Mediarium igual busca el doblaje latino en los canales oficiales (y lo vuelve a intentar cada semana).
  - Todos los tráileres guardados se vuelven a elegir con este criterio la próxima vez que abras cada título.
- **"Tu año en Mediarium":** el contador de series decía "37 Serie" en singular. Ahora dice **"37 Series"**.
- **Portada en GitHub (README):** la galería muestra Siguiendo en grande y, debajo, la ficha de una película con el tráiler de fondo, el Resumen de una serie, Episodios, Tu año, Descubrir y la Saga. En inglés y en español.

### Detalles técnicos

- `routes/_app/settings.tsx` reescrito: `validateSearch` con `section` (12 secciones), barra lateral `sticky` con grupos, filtro local, cabecera por sección y `SectionContent` que monta solo la sección abierta. En móvil, sin `section` se muestra la lista y con `section` el contenido. Las secciones de administrador no se muestran (y no se abren por URL) a usuarios normales. Se borró `settings-shell.tsx`.
- `components/titles/favorite-button.tsx` nuevo: estado `pending` con `IconLoader`, `disabled` mientras guarda y `AlertDialog` para quitar. Lo usan `title-actions.tsx` y `TrailerControls`.
- Tráileres: `pickTrailer` separa los tráileres latinos en doblados y subtitulados (`isSubtitledName`: "subtitulado", "subs", "VOS"). `refreshTrailer` guarda `trailerLanguage` como `es` (doblaje) o `es-sub` (subtitulado), y busca el doblaje en YouTube también cuando solo hay subtitulado. `scoreLatamTrailer` ya no descarta los subtitulados latinos (−2 en vez de −4) y `findLatamTrailer` devuelve `{ key, subtitled }`. Migración `20261205120000_repick_trailers_subtitled` (vuelve a elegir los tráileres guardados). Pruebas nuevas.
- Web: fuera el botón CC, `applyCaptions`, la prop `subtitles` de `BackdropTrailer`, `TrailerControls`, `TrailerDialog` y `VideoDialog`, y `lib/youtube.ts` (`cc_load_policy`).
- `year.tsx`: la etiqueta del contador usa `t({ message: "Series", context: "count of TV series" })`, con `msgctxt` en `en.po` y `es.po`.
- Capturas nuevas en `branding/screenshots/` y galería nueva en `README.md` y `README.es.md`.
- Textos nuevos traducidos en `en.po` y `es.po`.

## 1.7.14 — 2026-12-04

Top 10 de anime con lo de ahora, y el número del Top 10 se esconde detrás del póster.

### Qué cambia

- **Top 10 anime con anime actual:** antes salían los más populares de todos los tiempos en TMDB (Pokémon, Doraemon, Naruto, One Piece), porque son famosos desde hace años. Ahora el Top 10 muestra el **anime nuevo que está en emisión esta temporada**: series que empezaron en los últimos 5 años y tienen un episodio salido en las últimas 3 semanas o por salir la próxima, ordenadas por popularidad actual.
  - Lo mismo en "Ver todo" → **Tendencias** de anime.
  - Los clásicos siguen en **Populares** y **Mejor valoradas**.
- **Número del Top 10:** al pasar el mouse por una portada, el número se desvanece y **se desliza detrás del póster**, en vez de quedarse encima transparente. Al quitar el mouse vuelve adelante.

### Detalles técnicos

- `discover.browse` acepta `airingNow` (series con `air_date` entre hace 21 días y dentro de 7); el Top 10 y Tendencias de anime lo combinan con `yearMin` = año actual − 5.
- Top 10: el póster va en una capa `z-10` y el número pasa de `z-20` a `z-0` con `opacity` y `translate` (500 ms).
- Versión 1.7.14.

## 1.7.13 — 2026-12-04

Barra de arriba ordenada en el celular y lista de episodios más compacta.

### Qué cambia

- **Resumen | Episodios centrados en la barra de arriba** (celular y computadora) al bajar en una ficha. En el celular ya no empujan fuera el engranaje ⚙️ y tu perfil (J): quedan **Volver** a la izquierda, los botones al centro y ⚙️ y J a la derecha. En el celular los botones son un poco más chicos y sin ícono, para que entre todo.
- **Episodios en el celular:** la imagen de cada episodio ya no ocupa todo el ancho. Ahora es una **miniatura a la izquierda** con el número encima, y el nombre y los datos al lado, como en las apps de series. Caben muchos más episodios en la pantalla.

### Detalles técnicos

- `NavBar`: las pestañas del título van en un contenedor absoluto centrado (`left-1/2 -translate-x-1/2`); `TabButtons` tamaño "nav" sin íconos en celular.
- `TitleSeasons`: se quita la imagen grande de celular; la miniatura (`h-16 w-28`, `sm:h-[4.5rem] sm:w-32`) se muestra en todos los tamaños.
- Versión 1.7.13.

## 1.7.12 — 2026-12-04

### Qué cambia

- **Cambiar de pestaña sin saltos:** si bajaste en la ficha (con Resumen | Saga arriba, en la barra) y tocas **Saga** o **Episodios**, la página se queda en su lugar: la lista empieza justo debajo de la barra y los botones siguen arriba. Antes, como la Saga es más corta que el Resumen, la página "rebotaba" hacia la cabecera.

### Detalles técnicos

- `TitleTabPanels` con alto mínimo de una pantalla (`min-h-[calc(100dvh-5rem)]`), para que el navegador no recorte el desplazamiento al pasar a una pestaña más corta.
- Versión 1.7.12.

## 1.7.11 — 2026-12-04

Cabecera de la ficha alineada.

### Qué cambia

- **Resumen | Episodios / Saga** tienen ahora la **misma altura** que los botones de arriba (En la lista, Marcar como visto, ❤️).
- **Siempre al borde del póster:** cuando los datos son cortos (por ejemplo una película que todavía no se estrena, sin "Dónde ver"), los botones bajan hasta quedar alineados con el borde de abajo del póster, en vez de quedarse arriba.

### Detalles técnicos

- `TitleHero`: se mide la altura de los datos sin el espacio agregado y se calcula el ancho del póster (200–300 px, 2:3) y el espacio sobre las pestañas para que su borde inferior coincida con el del póster, sin bucles de medida.
- Pestañas de 36 px en total (`h-[30px]` + `p-0.5` + borde).
- Prueba de `youtube-trailer` corregida (choque de nombres con la tabla `titles`).
- Versión 1.7.11.

## 1.7.10 — 2026-12-04

La clave de YouTube se pone desde Ajustes.

### Qué cambia

- **Ajustes → Servidor → Tráileres latinos (YouTube)** (solo para el administrador):
  - Pegas tu clave y pulsas **Comprobar y guardar**. Mediarium le pregunta a YouTube si funciona antes de guardarla; si no, te dice por qué (por ejemplo, que la API no está habilitada).
  - Después solo se muestran los **últimos 4 caracteres** (••••1234), nunca la clave completa.
  - **Quitar** la borra.
  - Incluye una guía corta para crear la clave, con el enlace directo a Google Cloud.
- Al guardar una clave nueva, todos los tráileres que no están en español se vuelven a buscar al abrir cada título.
- Cada persona que instale Mediarium usa su propia clave gratis. Sin clave, todo funciona con los tráileres de TMDB.
- La variable `YOUTUBE_API_KEY` del `.env` sigue funcionando; la de Ajustes tiene prioridad.

### Detalles técnicos

- Core: `getYoutubeApiKey` (ajuste `youtubeApiKey`, luego entorno), `describeYoutubeApiKey`, `setYoutubeApiKey` (borra `trailerLanguage` de los tráileres que no están en español) y `testYoutubeApiKey` (`videos.list`, 1 unidad). Pruebas en `youtube-trailer.test.ts`.
- API: `admin.settings.get` incluye `youtube { configured, source, last4 }`; `admin.settings.update` acepta `youtube.apiKey`; nuevo `admin.settings.testYoutube` (`POST /admin/settings/youtube/test`).
- Web: `YoutubeKeySection`.
- Versión 1.7.10.

## 1.7.9 — 2026-12-04

Tráileres latinos desde YouTube y botón de subtítulos.

### Qué cambia

- **Tráiler latino desde YouTube:** cuando TMDB no tiene el tráiler doblado al latino, Mediarium lo busca **una sola vez por título** en YouTube, en los **canales oficiales latinoamericanos** (Sony Pictures México, Warner Bros. Latinoamérica, Universal Pictures México, Paramount, Disney Studios LA, Netflix Latinoamérica, Prime Video, Max, Crunchyroll en Español…).
  - Prefiere los videos que dicen "doblado" o "latino" y descarta los subtitulados de España, reacciones, reseñas y videos de fans.
  - Además revisa que el video sea de esa película o serie (por su nombre en español o el original).
  - Si no encuentra uno bueno, se queda con el de TMDB (idioma original con subtítulos).
  - **Necesita una clave de YouTube** (gratis), que pones tú en el archivo `.env` como `YOUTUBE_API_KEY`. Sin clave todo funciona como antes.
  - Los títulos que todavía no tienen tráiler latino lo vuelven a buscar al abrirlos, como mucho una vez por semana (así, si un estudio sube el doblaje después, aparece solo).
- **Botón de subtítulos (CC)** junto a ⏸, sonido y pantalla completa, con un menú: **Español**, **Inglés** o **Sin subtítulos**. Si el video no trae subtítulos en español, YouTube los traduce desde los que tenga. Empieza en español cuando el tráiler está en otro idioma.

### Detalles técnicos

- `packages/core/src/youtube-trailer.ts`: `findLatamTrailer` (YouTube Data API v3 `search`, `relevanceLanguage=es`, `regionCode=MX`, 15 resultados, 8 s de espera máxima) y `scoreLatamTrailer` (canal oficial +5, doblado/latino +3, tráiler +1, subtitulado/España −4, reacciones/reseñas −6; mínimo 4; el nombre del título es obligatorio). Pruebas en `youtube-trailer.test.ts`.
- `refreshTrailer` lo usa solo con la app en español, fuera de España, si la película no es española y TMDB no dio un tráiler en español.
- `YOUTUBE_API_KEY` en `@mediarium/config`, `.env.example`, `docker-compose.yml` y los README.
- Web: `applyCaptions` usa la API del reproductor de YouTube (`loadModule`, `tracklist`, `translationLanguage`); `TrailerControls` con el botón CC.
- Versión 1.7.9.

## 1.7.8 — 2026-12-04

El español de España solo para películas de España.

### Qué cambia

- **Tráiler en español de España solo si la película o serie es de España** (su idioma original es el español). Para todo lo demás, con un país latinoamericano:
  1. Doblaje **latino**.
  2. Si no hay: el tráiler en su **idioma original** con **subtítulos en español**.
  3. Si tampoco hay: el tráiler en inglés, o cualquier otro, **pero nunca el doblaje de España**.
- Si tu país es España, se sigue usando primero el doblaje de España.
- Los tráileres se vuelven a elegir una vez más con esta regla, al abrir cada título.

### Detalles técnicos

- `pickTrailer`: fuera de España, el español con país ES solo entra como versión original (`originalLanguage = "es"`); el último recurso lo excluye. Nueva función `pickFromGroups`. Prueba actualizada.
- Migración `20261204160000_repick_trailers_spain` (vuelve a elegir los tráileres).
- Versión 1.7.8.

## 1.7.7 — 2026-12-04

Tráiler latino primero, botones como Netflix y la cabecera más cerca de la barra.

### Qué cambia

- **Tráiler en latino, o en su idioma original con subtítulos:**
  - Si tu país es latinoamericano (Perú, México…), primero el **doblaje latino**.
  - Si no hay doblaje latino, ya no se usa el de España: sale el tráiler en el **idioma original** de la película o serie (inglés, japonés…) con **subtítulos en español**.
  - El doblaje de España solo se usa si tu país es España, o como último recurso si no hay nada más.
  - Todos los títulos vuelven a elegir su tráiler con esta regla, una vez, al abrirlos.
- **Botones como Netflix:** se quita el botón ▶ grande del centro. Abajo a la derecha hay una fila de botones redondos con borde:
  - **▶ / ⏸**: reproduce o pausa el tráiler de fondo. Donde no arranca solo (celular con datos, iPhone, ahorro de datos), al tocarlo **empieza igual**, porque lo pediste tú.
  - **Sonido**: activar o silenciar.
  - **Pantalla completa**: abre el tráiler en grande y con sonido.
  - Arriba a la derecha siguen ❤️ y ⋯.
- **Menos espacio arriba:** el póster y el título quedan más cerca de la barra superior.

### Detalles técnicos

- `pickTrailer`: para español fuera de España, doblaje latino (español sin país España), luego idioma original (`originalLanguage`), luego inglés, luego España; `getVideos` pide también el idioma original. Migración `20261204150000_repick_trailers` borra `trailerLanguage` para que todos se vuelvan a elegir. Pruebas actualizadas.
- `BackdropTrailer`: props `paused` y `start`, informa `{ shown, playing }`; `TrailerControls` con fila de botones (reproducir/pausar, sonido, pantalla completa).
- Cabecera de 24 rem en computadora (antes 28).
- Versión 1.7.7.

## 1.7.6 — 2026-12-04

Tráileres en tu idioma, y el tráiler de fondo ahora sí arranca.

### Qué cambia

- **Arreglo: el tráiler de fondo no arrancaba.** Los navegadores solo reproducen solos los videos que están en silencio, y el silencio no se aplicaba a tiempo. Por eso el video nunca empezaba y el botón ▶ seguía en su lugar. Ahora Mediarium silencia el video y lo arranca él mismo.
- **Tráiler en tu idioma y según tu región:**
  - En Latinoamérica (Perú, México…), primero el **tráiler doblado al español latino**.
  - En España, el **doblado de España**.
  - Si no hay doblaje, cualquier tráiler en español.
  - Si no hay en español, el **tráiler en inglés con subtítulos en español**, activados solos (si YouTube los tiene).
  - Con la app en inglés, el tráiler en inglés.
- Los títulos que ya tenías vuelven a elegir su tráiler con esta regla **una sola vez**, al abrirlos. La primera vez que abres un título puede mostrar todavía el tráiler anterior; desde la siguiente visita aparece el nuevo.

### Detalles técnicos

- `pickTrailer` (core) ordena por idioma y país (`iso_639_1`, `iso_3166_1`, lista de países hispanos de América y "419"), usando el idioma de metadatos y la región del servidor; `pickBestTrailer` lo usa (inglés primero si no se indica nada). Pruebas nuevas en `metadata.test.ts`.
- `getVideos` pide `include_video_language` con el idioma de la app, inglés y sin idioma.
- Base de datos: columna `titles.trailerLanguage` (migración `20261204140000_trailer_language`); los títulos con tráiler pero sin idioma se vuelven a revisar una vez.
- Web: `lib/youtube.ts` (`trailerSubtitles`, `youtubeConfig` con `cc_load_policy` y `cc_lang_pref`), usado por el tráiler de fondo, el ▶ y "Ver tráiler con sonido". `BackdropTrailer` fija `muted` y llama a `play()` al encontrar el video.
- Versión 1.7.6.

## 1.7.5 — 2026-12-04

Modo cine más limpio.

### Qué cambia

- **Modo cine sin atenuar:** al tocar el tráiler, el póster y los datos ya no se vuelven transparentes. Ahora **bajan juntos hasta debajo del video**, con una animación suave, y el tráiler se ve entero, sin nada encima. Otro toque los sube de nuevo.
- **Botón de sonido más abajo:** queda en la esquina de abajo a la derecha del video (en modo cine, pegado al borde inferior).
- **Sin franja negra arriba:** muchos tráileres vienen en formato de cine, con barras negras dentro del propio video. Ahora el video se acerca un poco para recortarlas, y la imagen llega hasta la barra de arriba, en la computadora y en el celular.

### Detalles técnicos

- `TitleHero`: en modo cine el bloque de datos pasa de `-mt-36/-mt-48` a `mt-4/mt-6` (transición de `margin`), sin cambiar su opacidad; alto del video 26/38 rem.
- `TrailerControls` acepta `cinema` para colocar el sonido; `BackdropTrailer` con `scale-[1.34]`.
- Versión 1.7.5.

## 1.7.4 — 2026-12-04

El tráiler de fondo ahora se controla como en las apps de streaming.

### Qué cambia

- **Botones sobre el tráiler** mientras se reproduce:
  - Arriba a la derecha: **❤️ favorito** y **⋯ más opciones**, con **Compartir** (o copiar el enlace), **Ver tráiler con sonido** (en grande) y **Abrir en TMDB**.
  - Abajo a la derecha: **sonido**, para activarlo o silenciarlo.
  - El botón ▶ del centro se quita mientras el tráiler se reproduce solo.
- **Modo cine:** al tocar o hacer clic en el tráiler, se agranda y se ve con más color (se aclaran las sombras). El título, el póster y los datos bajan y se atenúan. Los botones aparecen y a los 2–3 segundos se desvanecen para ver el tráiler limpio; vuelven al mover el mouse. Otro clic lo deja como estaba.
- **Sin franja negra:** el tráiler se funde con la página con un degradado largo y suave, sin un borde marcado entre el video y el póster.
- **Celular:** el tráiler también se reproduce en el celular, pero **solo si el navegador confirma que estás en wifi** (Chrome en Android). En el iPhone no se puede confirmar, así que ahí no se reproduce. La barra de arriba del teléfono (hora, señal, batería) nunca queda encima del video: el tráiler empieza debajo de la barra de Mediarium.
- Se mantiene: nunca con datos móviles ni con "ahorro de datos", y se apaga en Ajustes → Tráiler de fondo.

### Detalles técnicos

- `TrailerControls` (en `backdrop-trailer.tsx`): favorito (`useTitleActions`), menú (`DropdownMenu`, `navigator.share`/portapapeles, `VideoDialog`) y sonido; `BackdropTrailer` acepta `muted`.
- `TitleHero`: modo cine (alto 28→42 rem en computadora, 20→28 rem en celular, sombras al 25 %, transición de 700 ms), botones que se ocultan a los 2,5 s, degradado inferior fijo.
- `canPlayBackdropTrailer`: en celulares solo con `connection.type === "wifi"`.
- Versión 1.7.4.

## 1.7.3 — 2026-12-04

La ficha se ve más de cine: tráiler de fondo, póster a la medida y los botones en la barra de arriba.

### Qué cambia

- **Póster a la medida (computadora):** el póster crece para que su borde de arriba quede a la altura del título y el de abajo a la altura de los botones **Resumen | Episodios**. Ya no queda la raya cortando los botones.
- **Botones en la barra de arriba al bajar:** al bajar la página, Resumen | Episodios suben a la barra de arriba, al lado de Siguiendo, Descubrir y Perfil. Para hacer espacio, esos enlaces quedan **solo con su ícono**, y **Volver** queda solo con la flecha. Al volver arriba todo regresa como estaba. Se quita la barra que bajaba y se quedaba fija.
- **Tráiler de fondo:** en la computadora, a los 2–3 segundos de abrir una ficha, el tráiler se reproduce **sin sonido** detrás de la cabecera, en lugar de la imagen fija. Aparece con un fundido suave.
  - **Solo con wifi o cable.** Nunca con datos móviles ni con el "ahorro de datos" activado, y nunca en el celular.
  - Al **pasar el mouse por el tráiler**, el título, el póster y los datos se vuelven casi transparentes para verlo entero. Al quitar el mouse vuelven.
  - Se **pausa** si bajas y deja de verse, o si cambias de pestaña, y sigue al volver.
  - El botón ▶ del centro sigue abriendo el tráiler completo con sonido.
  - **Ajustes → Tráiler de fondo** para apagarlo (solo en ese navegador).
  - Al NAS no le pesa: el video llega directo de YouTube al navegador.
- **Más arriba:** el título y el póster suben un poco, para no dejar tanto espacio vacío arriba.

### Detalles técnicos

- `BackdropTrailer` (`components/titles/backdrop-trailer.tsx`): `youtube-video-element` en silencio y en bucle, cargado tras 2,5 s; `canPlayBackdropTrailer` revisa pantalla ancha con mouse, `prefers-reduced-motion` y la Network Information API (`saveData`, `type` wifi/ethernet, `effectiveType` 4g); pausa por `IntersectionObserver` y `visibilitychange`. Ajuste `backdropTrailerAtom` y `BackdropTrailerSection`.
- `TitleHero`: póster con ancho calculado desde la altura de los datos (`ResizeObserver`, 200–300 px) y `peer-hover` para el fundido.
- `TitleTabBar` publica sus botones en `navTitleTabsAtom`; `NavBar` los muestra y pliega enlaces y Volver (`BackButton iconOnly`).
- Versión 1.7.3.

## 1.7.2 — 2026-12-04

La cabecera de la ficha queda más ordenada.

### Qué cambia

- **Botones Resumen | Episodios junto al póster:** ahora están en la cabecera, a la derecha del póster y alineados con su borde de abajo. Al bajar la página aparece una copia que se queda fija bajo la barra de arriba, con una animación suave, y desaparece al volver arriba.
- **"Dónde ver" vuelve a la cabecera**, debajo de los botones de estado, ❤️ y estrellas. En **Resumen** quedan arriba la frase y la sinopsis.
- **Fecha del próximo episodio siempre visible** bajo tu progreso:
  - Con fecha: **"Próximo episodio: 12 dic · en 8 días"** o **"La temporada 24 se estrena…"**, en verde.
  - Si la serie sigue pero todavía no hay fecha: **"Próximo episodio: fecha por confirmar"**, en verde.
  - Si terminó o la cancelaron: **"La serie terminó"** o **"La serie fue cancelada"**.

### Detalles técnicos

- `title-tabs.tsx` se divide en `useTitleTabs`, `TitleTabBar` (en `TitleHero`, con copia flotante por `IntersectionObserver` y `createPortal`) y `TitleTabPanels`; `TitleBody` en `title-detail-content.tsx` los une.
- `TitleHero` acepta `tabs` (al final de la columna, con `md:mt-auto`).
- Versión 1.7.2.

## 1.7.1 — 2026-12-04

Ajustes a la ficha: sin spoilers, el resumen dentro de Resumen y la fecha del próximo estreno.

### Qué cambia

- **Sin spoilers:** los episodios que todavía no viste ya no muestran su nombre ni su sinopsis. En su lugar dice **Episodio 25**, en Resumen (Te toca, Último episodio, Próximo estreno) y en la lista de Episodios. Los que ya viste se muestran completos.
  - Botón **Mostrar títulos** (ojo) en Resumen y en Episodios para verlos si quieres. Se recuerda en ese navegador, y **Ocultar títulos** los vuelve a esconder.
- **La cabecera queda solo con lo esencial:** póster, título, datos (año, géneros, nota) y los botones (estado, ❤️, estrellas). La **frase en dorado, la sinopsis y "Dónde ver"** pasan a ser lo primero de **Resumen**, como en las apps de series. Debajo sigue lo demás (Te toca, reparto, galería…).
- **Próximo estreno en verde:** debajo de tu progreso (por ejemplo 1158 / 1179) aparece, si ya tiene fecha, **"La temporada 24 se estrena el 5 ene · en 32 días"** o **"Próximo episodio: 12 dic · en 8 días"**.
- **Botón Episodios:** "23 T · 1179 EP" ya no se parte en dos líneas; la barra es un poco más ancha y, en celulares muy angostos, esa cuenta se oculta.

### Detalles técnicos

- `revealEpisodeTitlesAtom` (jotai con `localStorage`, `lib/atoms/spoilers.ts`), compartido por `TitleOverview` y `TitleSeasons`; los nombres ocultos tampoco van en el texto alternativo de las imágenes.
- `TitleHero` acepta `hideSynopsis`; `TitleOverview` acepta `about` (frase, sinopsis y `TitleAvailability`).
- `NextAirDate` en la tarjeta de progreso.
- Versión 1.7.1.

## 1.7.0 — 2026-12-04

**Resumen completo:** la pestaña Resumen de cada ficha ahora trae todo lo importante del título, en el celular y en la computadora.

### Qué cambia

- **Frase del título** en dorado, arriba de la sinopsis (por ejemplo "El mal ha tenido muchos nombres"), en español cuando existe.
- **Dónde vas (series):**
  - **Te toca:** el próximo episodio que te falta, con su imagen, código, duración y fecha. Al tocarlo se abre Episodios justo en ese episodio. Si no has empezado dice **Empieza aquí**, y si ya viste todo, **Estás al día**.
  - **Próximo estreno** (con "en N días") o **Último episodio**, con etiquetas **Estreno de temporada** y **Final de temporada**.
  - **Tu progreso:** episodios vistos de los emitidos, porcentaje, cuánto tiempo te falta para ponerte al día, y cuándo empezaste y cuándo viste el último.
- **Películas:** cuándo la viste, cuántas veces y la primera vez.
- **Reparto** y debajo **Creado por** (series) o **Dirigido por** (películas), con foto. Si esa persona ya está en Mediarium, al tocarla abre su página.
- **Galería:** imágenes del título (primero las que no tienen texto). Al tocar una se abre en grande, con flechas (también con el teclado) y "3 / 16".
- **Videos:** tráileres, avances, clips y detrás de cámaras. Se reproducen dentro de Mediarium.
- **Recomendado** sigue igual.
- **Detalles al final:**
  - Cadenas y estudios con su logo (Prime Video, Amazon Studios, New Line Cinema…).
  - Botones **IMDb** y **TMDB** para abrir el título allí.
  - **Palabras clave** (#elfos, #magia…). Al tocar una se abre una página nueva con las películas o series que la tienen, las más populares primero, con un botón para cambiar entre Películas y Series.
- **Ligero:** la frase, los creadores, cadenas, imágenes, videos y palabras clave se piden a TMDB en **una sola consulta**, la primera vez que abres el Resumen de un título, y se guardan 30 días. Lo de "dónde vas" sale de tus datos, sin consultas externas.

### Detalles técnicos

- Base de datos: tabla nueva `titleExtras` (frase y listas en JSON, con fecha), migración `20261204130000_title_extras`.
- TMDB: `getTitleExtras` con `append_to_response=keywords,images,videos` e idiomas de imágenes y videos (`null`, idioma de la app, inglés).
- Core: `title-extras.ts` (`mapTitleExtras` ordena y recorta; `getTitleExtras` usa la copia guardada si es reciente y, si TMDB falla, la anterior). `browse` acepta `keywordId` (`with_keywords`).
- API: `titles.extras` (`GET /titles/{id}/extras`); `tracking.userInfo` suma `firstWatchedAt`, `lastWatchedAt` y `watchCount`; `discover.browse` suma `keywordId`.
- Web: `TitleOverview` y `TitleTagline` (`components/titles/title-overview.tsx`), `lib/next-episode.ts` compartido con Episodios, `VideoDialog`, y la ruta `/keywords/$id`.
- Pruebas nuevas: `title-extras.test.ts` y fechas de visto en `tracking.test.ts`.
- Versión 1.7.0.

## 1.6.4 — 2026-12-04

Siguiendo se ordena en secciones, sin botones grandes.

### Qué cambia

- **Vuelve "Continuar viendo"** a Siguiendo, con las tarjetas grandes de siempre: la imagen del episodio, "Continuar · quedan N min" o "A continuación", la barra de avance y el ✓ de mantener presionado. Muestra solo el tipo de la píldora (en Películas, las que dejaste a medias; en Series, las series; en Anime, el anime).
- **Se quitan los botones grandes** "Viendo ahora / Próximos episodios" y "Por ver / Próximos estrenos". Ahora Siguiendo se lee de arriba abajo, sin tener que elegir:
  1. **Continuar viendo**.
  2. **Próximos episodios** (o **Próximos estrenos** en Películas): los 6 más cercanos de lo que sigues, con "Ver todo" para el calendario completo. Si no hay nada próximo, esta parte no aparece.
  3. **Tu biblioteca** con buscador, Filtros, Ordenar y los botones de estado. En Películas empieza en **En la lista** (lo que tienes por ver), y también tiene Vistas y Todas.

### Detalles técnicos

- `routes/_app/following.tsx`: sin `?view=`; secciones `ContinueWatchingSection`, `ComingUpPreview` y `FollowingLibrary`.
- Se quitan `WatchingNow`, `MoviesToWatch`, `ComingUp` y `watching-row.tsx`.
- Versión 1.6.4.

## 1.6.3 — 2026-12-04

**Siguiendo es ahora el inicio**, y las píldoras de tipo se guardan en la barra de arriba al bajar.

### Qué cambia

- **Siguiendo es la página principal:** al abrir Mediarium, al iniciar sesión, al tocar el logo **M** y al usar el atajo `G H`, llegas a Siguiendo. El menú queda **Siguiendo · Descubrir · Perfil** (y en el celular, Siguiendo · Descubrir · Buscar · Perfil). La app instalada también abre en Siguiendo.
- **Descubrir ya no muestra "Continuar viendo":** eso es lo tuyo y ya está en Siguiendo. Descubrir queda solo para encontrar cosas nuevas (Top 10, novedades, más esperadas y populares).
- **Píldoras en la barra de arriba:** en Descubrir y en Siguiendo, al bajar la página y dejar de ver las píldoras (Películas, Series, Anime…), aparece en la barra de arriba una **píldora pequeña con el tipo activo** (por ejemplo **Películas ▾**), con una animación suave.
  - Al pasar el mouse por encima (o al tocarla en el celular) se abre un menú con **Películas, Series, Anime, Libros, Juegos, Cómics y Manga** (los que vienen con "Pronto").
  - Al elegir uno, cambia de tipo y vuelve arriba de la página.
  - Al subir y volver a ver las píldoras, la pequeña se va de la barra.
  - No usa memoria ni procesador mientras bajas: el navegador avisa solo cuando las píldoras salen o entran en pantalla.

### Detalles técnicos

- Inicio: `/`, `/dashboard`, inicio de sesión, onboarding, errores, el botón Atrás sin historial y la paleta de comandos llevan a `/following`. `manifest.webmanifest` abre en `/following`.
- `DiscoverPills` observa su propia fila con `IntersectionObserver` y publica `{ page, kind }` en `kindPillAtom` (jotai); `NavKindPill` (en `NavBar`) la muestra con transición CSS y un `DropdownMenu` que abre al pasar el mouse (`openOnHover`).
- `useKindPills` y `rememberKind` compartidos entre las píldoras y el menú de la barra.
- Versión 1.6.3.

## 1.6.2 — 2026-12-04

Más arreglos pequeños en Siguiendo, la ficha y las pantallas grandes.

### Qué cambia

- **Siguiendo → Tu biblioteca:** "Más filtros" ya no te lleva a otra página. Ahora están ahí mismo los mismos botones que en la Biblioteca:
  - **Filtros** abre la barra con Género, Valoración, Año, Edad y "En mis servicios" (y Limpiar), debajo del buscador.
  - **Ordenar** abre el menú: fecha de adición, título A-Z y Z-A, fecha de estreno, tu valoración, valoración de TMDB, visto por última vez y popularidad. Empieza en "visto por última vez".
  - Los botones de estado (Todo, Viendo, Al día, Completado, En la lista) siguen debajo.
- **Pantallas grandes:** en un monitor ancho, Mediarium usa más espacio y ya no deja franjas vacías a los lados. La parrilla de portadas pasa a 6 columnas en pantallas grandes y 7 en las muy grandes, y las filas de "Viendo ahora" y "Próximos" a 3 columnas.
- **Ficha:** los botones Resumen | Episodios son más pequeños, del tamaño de los demás botones de la ficha, y van alineados a la izquierda en vez de quedar grandes al centro.
- **Arreglo:** al entrar a una serie desde el buscador (o desde cualquier lado) y tocar **Episodios**, ahora baja sola hasta el episodio que te toca y lo ilumina. Antes solo pasaba al entrar desde Siguiendo.
- **El "episodio que te toca" es más listo:** es el siguiente después del último que viste. Si en temporadas viejas quedó algún episodio sin marcar, ya no te manda de vuelta a la temporada 1 (útil en animes largos como One Piece).

### Detalles técnicos

- `LibraryToolbar` y `LibraryFilters` aceptan `hideType`, `hideStatus`, `hideCount` y `searchPlaceholder`; `FollowingLibrary` los usa con su propio estado de filtros y orden.
- Ancho del contenido: `max-w-6xl xl:max-w-7xl 2xl:max-w-[110rem]` en la barra superior, el contenido y el pie; `TitleGrid` con `xl:grid-cols-6 2xl:grid-cols-7`.
- `TitleSeasons`: `focusNext` activo por defecto; el siguiente episodio se calcula después del último visto.
- Versión 1.6.2.

## 1.6.1 — 2026-12-04

Tres mejoras pequeñas.

### Qué cambia

- **Ficha de una serie:** si estás abajo en Episodios y tocas **Resumen**, la página sube hasta arriba del todo (portada, título y botones), y ya no se queda en el reparto. Al tocar Episodios o Saga sigue empezando justo debajo de los botones.
- **Siguiendo ya no queda vacío:** debajo de "Viendo ahora" (o de "Por ver" en Películas) aparece **Tu biblioteca** de ese tipo, directo en la página, con:
  - un buscador,
  - botones para filtrar: **Todas, Viendo, Al día, Terminadas y En la lista** (en Películas: **Vistas** y **Todas**),
  - el número de títulos, y lo último que viste primero,
  - Series y Anime van separados también aquí.
  - "Más filtros" abre la Biblioteca completa (géneros, años, puntajes…). Se quita la tarjeta "Toda tu biblioteca, con filtros".
- **Top 10:** al pasar el mouse por una portada, su número grande se vuelve casi transparente y baja un poco, para ver la portada entera. Al quitar el mouse vuelve.

### Detalles técnicos

- `library.list` acepta `anime` (`true`: solo anime; `false`: sin anime), con la misma regla que el resto de la app (idioma japonés y género Animación). Prueba nueva en `packages/core/test/library.test.ts`.
- `FollowingLibrary` en `components/following/following-lists.tsx`; `TitleTabs` sube al inicio con `window.scrollTo` al volver a Resumen.
- Top 10: `group-hover` y `group-focus-within` en el número (`opacity` y `translate`, 300 ms).
- Versión 1.6.1.

## 1.6.0 — 2026-12-04

**Favoritos**, **Tu año en Mediarium**, Mediarium como app en el celular y la portada del proyecto en inglés.

### Qué cambia

- **Favoritos ❤️:** en cada ficha, junto a las estrellas, hay un corazón. Al tocarlo, el título va a tus favoritos y aparece en una fila nueva **Favoritos** en tu Perfil (lo último que marcaste, primero). Tocarlo otra vez lo quita.
- **Tu año en Mediarium:** una página con el resumen de todo lo que viste en el año. Se abre desde la tarjeta morada y naranja **"Tu 2026 en Mediarium"** de tu Perfil (en enero muestra el año anterior). Incluye:
  - **Horas vistas** en grande, cuántos días completos son, y tus series, episodios, películas y tu mejor racha del año.
  - **Mes a mes:** barras con las horas de cada mes, con tu mes con más horas en naranja.
  - **Serie del año** en grande, con su imagen, y las 4 siguientes.
  - **Tus películas del año:** primero las que mejor puntuaste.
  - **Tus géneros** (sin contar "Animación", que no dice mucho de tus gustos).
  - Datos curiosos: días en que viste algo, tu día favorito de la semana y lo primero que viste en el año.
  - Botones con los otros años que tienen algo visto, y **Compartir mi año**, que comparte un resumen en texto o lo copia.
  - Todo se calcula en tu servidor con tus datos, sin consultas externas.
- **Usa Mediarium como una app:** al final de tu Perfil hay una tarjeta que te explica cómo ponerlo en la pantalla de inicio, según tu teléfono:
  - **iPhone:** en Safari, Compartir y luego "Agregar a inicio".
  - **Android y computadora:** botón **Instalar app**. Ese botón solo aparece si abres Mediarium con **https** (tu dominio). Con `http://qnap:7341` el navegador solo crea un acceso directo.
  - Instalada, se abre a pantalla completa con su propio ícono, y al mantener presionado el ícono tienes accesos directos a Siguiendo y Descubrir. La tarjeta se puede cerrar con ×.
- **Portada del proyecto en inglés:** `README.md` ahora está en inglés, para que más gente lo encuentre y lo entienda, con un enlace a la versión en español (`README.es.md`). Las dos están al día con Descubrir, Siguiendo, Favoritos y Tu año.

### Detalles técnicos

- Base de datos: tabla nueva `userFavorites` (usuario, título, fecha), migración `20261204120000_user_favorites`. Se aplica sola al iniciar, después de la copia de seguridad automática.
- API: `tracking.favorite` (`PUT /tracking/titles/{id}/favorite`), `library.favorites` (`GET /library/favorites`) y `library.yearReview` (`GET /library/year/{year}`). `tracking.userInfo` ahora incluye `favorite`.
- Core: `favorites.ts` y `year-review.ts` (las vistas del año, en hora local, se agrupan en un solo paso; los títulos se leen una sola vez). Pruebas nuevas en `packages/core/test/year-review.test.ts`.
- Web: ruta `/year?year=2026` (`routes/_app/year.tsx`); `InstallAppCard` y `lib/install-prompt.ts` (guarda el aviso `beforeinstallprompt` desde que abre la página); `manifest.webmanifest` con `id`, descripción, íconos "any" y "maskable", y accesos directos.
- Textos nuevos traducidos al español.
- Versión 1.6.0.

## 1.5.0 — 2026-12-04

**Siguiendo** llega al lado de Descubrir, y la ficha de cada serie se ordena en dos botones: **Resumen** y **Episodios**.

### Qué cambia

- **Menú más corto:** Descubrir · Siguiendo · Perfil en la computadora (con la lupa y el engranaje a la derecha), y **Descubrir · Siguiendo · Buscar · Perfil** en la barra de abajo del celular.
  - Biblioteca, Próximamente e Historial ya no tienen botón propio: Biblioteca y Próximamente están dentro de Siguiendo, e Historial dentro de Perfil. Siguen funcionando y tienen botón Atrás.
- **Siguiendo** es tu lugar: Descubrir sirve para encontrar cosas nuevas, y Siguiendo para lo que ya ves. Usa las mismas píldoras (Películas, Series, Anime y, muy pronto, Libros, Juegos, Cómics y Manga) y recuerda la última que usaste.
  - **Series y Anime:** dos botones, **Viendo ahora** (cada serie en una fila ancha con la imagen del siguiente episodio, "S01 E02 · nombre", una barra de avance con 1/24 y el ✓ de mantener presionado) y **Próximos episodios** (lo que se estrena de lo que sigues, por día, para los próximos 90 días). Anime y Series van separados.
  - **Películas:** **Por ver** (las que dejaste a medias en Plex/Jellyfin y luego tu lista, solo las ya estrenadas) y **Próximos estrenos** (las de tu lista que todavía no salen).
  - Abajo hay un acceso a **toda tu biblioteca con filtros**, para lo terminado o en pausa.
- **Ficha de una serie:** debajo de la portada hay dos botones grandes, **Resumen** (reparto y recomendaciones) y **Episodios · 3 T · 24 EP**. Al bajar se quedan pegados arriba.
  - Si entras desde Siguiendo, Continuar viendo o Próximos, la ficha se abre directo en **Episodios**, con la temporada abierta y **bajando sola hasta el episodio que te toca**, que se ilumina unos segundos.
  - Al entrar en Episodios desde Resumen, la temporada del siguiente episodio ya está abierta.
- **Ficha de una película con saga** (El Señor de los Anillos, Avengers…): los botones son **Resumen** y **Saga 2/3**. En Saga ves todas las películas en orden, numeradas, con su ✓ para marcarlas, la barra de avance y "Marcar todas como vistas". Al completar la saga, el botón muestra un trofeo dorado y dice **¡Saga completa!**. Esto reemplaza la ventanita del botón "Colección".
- Los textos nuevos están en inglés y en español latino, como el resto de la app.

### Detalles técnicos

- Ruta nueva `/following?type=…&view=next` (`routes/_app/following.tsx`), con `WatchingNow`, `MoviesToWatch` y `ComingUp` (`components/following/following-lists.tsx`) y la fila `WatchingRow`. `routeTree.gen.ts` actualizado.
- `DiscoverPills` sirve para las dos páginas (`page="discover" | "following"`), y cada una guarda su última píldora (`createKindStore` en `lib/discover-kinds.ts`).
- `library.upcoming` ahora dice si cada título es anime (`isAnime`), igual que `library.continueWatching`.
- Ficha: `TitleTabs` (`components/titles/title-tabs.tsx`) con `?tab=episodes|saga` en la dirección; `TitleSeasons` abre la temporada del siguiente episodio y, con `focusNext`, baja hasta él y lo resalta.
- `title-collection.tsx`: el diálogo pasa a ser `useCollection`, `CollectionTabLabel` y `CollectionPanel`.
- Las tarjetas de Continuar viendo y Próximos abren las series con `?tab=episodes`.
- Barra de abajo del celular: Buscar es un botón que abre la búsqueda; la lupa de arriba en el celular se quita porque ya está abajo.
- Versión 1.5.0.

## 1.4.0 — 2026-12-04

**Descubrir** reemplaza a Inicio y Explorar: un solo lugar para todo lo nuevo, separado por tipo de contenido.

### Qué cambia

- **Menú nuevo:** Descubrir · Biblioteca · Próximamente · Historial · Perfil, en la computadora y en la barra de abajo del celular. Inicio y Explorar ya no existen. Los enlaces viejos te llevan a Descubrir.
- **Píldoras de tipo** arriba de Descubrir: **Películas, Series, Anime, Libros, Juegos, Cómics y Manga**.
  - La activa es morada y muestra su nombre. En el celular las demás solo muestran el ícono y se deslizan de lado; en la computadora muestran también el nombre.
  - Descubrir recuerda la última píldora que usaste.
- **Cada tipo (Películas, Series, Anime) muestra:**
  1. **Continuar viendo**, solo de ese tipo (en Anime, solo anime; en Series, las series sin el anime).
  2. **Top 10 de hoy**, con los números con borde, **solo con lo ya estrenado**: *Avengers: Doomsday* ya no aparece en el Top antes de estrenarse. En Anime es el Top 10 de los más populares.
  3. **Novedades:** lo recién estrenado de este año y el anterior, lo más nuevo primero (solo títulos con suficientes votos, para que sean reales).
  4. **Próximos estrenos más esperados:** lo que la gente ya está buscando pero todavía no sale (aquí van *Avengers: Doomsday* y *Duna: Parte tres*), con la fecha y "en N días" en vez de un número.
  5. **Populares**, con botones de género para filtrar.
- **Libros, Juegos, Cómics y Manga** tienen su píldora con una pantalla **"Muy pronto"** que cuenta qué podrás hacer y en qué etapa llega. En la computadora llevan la etiqueta "PRONTO".
- "Ver todo" sigue abriendo la lista completa, y el botón Atrás vuelve a Descubrir.

### Detalles técnicos

- Ruta nueva `/discover?type=movie|tv|anime|books|games|comics|manga` (`routes/_app/discover.tsx`); `/dashboard` redirige ahí y `/explore` sin lista también. `routeTree.gen.ts` actualizado.
- `library.continueWatching` ahora dice si cada título es anime (`isAnime`: idioma japonés y género Animación de TMDB, con una consulta para toda la lista).
- `TopTenSection` acepta `anime` y quita lo que aún no se estrena; nuevos `NewReleasesRow`, `MostAnticipatedRow`, `DiscoverPills` y `ComingSoon` (`components/discover/`).
- Explorar ya no precarga sus 5 listas de TMDB al abrir un "Ver todo".
- Textos nuevos traducidos al español.
- Versión 1.4.0.

## 1.3.2 — 2026-12-04

### Qué cambia

- **Cerrar sesión** está ahora **arriba en Ajustes**, a la derecha del título, y es lo primero que ves al entrar. Sale del recuadro de la cuenta, donde estaba escondido entre otras opciones.

### Detalles técnicos

- `settings-shell.tsx`: botón "Cerrar sesión" en el encabezado; `account-section.tsx` ya no lo tiene.
- Versión 1.3.2.

## 1.3.1 — 2026-12-04

Barra superior más limpia en la computadora.

### Qué cambia

- **Búsqueda:** el recuadro "Buscar… ⌘K" pasa a ser **solo una lupa**, del mismo tamaño que el engranaje. ⌘K sigue abriendo el buscador, y al pasar el mouse lo recuerda.
- **Perfil** es ahora un botón más del menú de arriba (Inicio · Biblioteca · Explorar · Próximamente · Historial · **Perfil**), en lugar del círculo con tu inicial.
- **Cerrar sesión** queda en Ajustes → Cuenta, donde ya estaba.
- En el celular no cambia nada: lupa, engranaje y tu círculo con la inicial, que abre el Perfil.

### Detalles técnicos

- `nav-bar.tsx`: se quita el menú desplegable de la cuenta en la computadora. La lupa es un botón de 36 px con aviso al pasar el mouse y `aria-keyshortcuts`. "Perfil" se suma a los enlaces principales.
- Versión 1.3.1.

## 1.3.0 — 2026-12-04

El Perfil completo, al estilo de las apps de seguimiento, con datos reales de tu Mediarium.

### Qué cambia

- **Engranaje de Ajustes ⚙️** en la barra de arriba, junto a la búsqueda: en la computadora al lado de "Buscar…" y en el celular al lado de la lupa. También está arriba a la derecha de la portada del Perfil.
- **Perfil nuevo:**
  - **Portada** con el fondo de la serie de la que más episodios has visto, que se funde con la página.
  - **Foto, nombre y @usuario** (la parte de tu correo antes de la @).
  - **Nivel de espectador** según tus horas vistas, con un medidor en degradado morado → naranja que se llena hacia el siguiente nivel: 1 Novato (0 h), 2 Espectador (10 h), 3 Aficionado (50 h), 4 Cinéfilo (150 h), 5 Maratonista (400 h), 6 Experto (800 h), 7 Leyenda (1500 h), 8 Inmortal (3000 h). Al pasar el mouse dice cuántas horas faltan.
  - **Números rápidos:** horas vistas, **días seguidos** viendo algo (con tu récord) y títulos completados.
  - **Estadísticas:** series, películas y episodios vistos, y **tiempo visto** total (p. ej. "2 m 5 d"). "Ver todo" abre el Historial.
  - **Actividad reciente:** los cuadros con gráfico que antes estaban en Inicio.
  - **Mi lista de pendientes:** lo que tienes por ver, lo último que agregaste primero, con un recuadro "+ Añadir a pendientes" que lleva a Explorar.
- "Perfil" también en el título de la pestaña del navegador.
- Sin seguidores ni comentarios: no aplican a un servidor propio.

### Detalles técnicos

- Nuevo `library.profile` (`GET /library/profile`), que sale solo de datos locales:
  - películas y episodios distintos vistos,
  - series con al menos un episodio visto,
  - minutos vistos (las películas con su duración; los episodios con la suya, o la típica de la serie si falta; las repeticiones suman),
  - racha actual y récord de días seguidos (la racha de hoy no se corta hasta que termina el día),
  - nivel,
  - portada.
- `packages/db/src/queries/profile.ts` y `packages/core/src/profile.ts` (`levelForHours`, `computeStreaks`, `getProfileOverview`), con pruebas en `packages/core/test/profile.test.ts`: niveles, rachas (incluido el cambio de mes y de año) y totales.
- Textos nuevos traducidos al español (niveles, estadísticas, pendientes).
- Versión 1.3.0.

## 1.2.1 — 2026-12-04

Ajustes de diseño sobre la 1.2.

### Qué cambia

- **Logo de la barra superior:** ahora es la "M" de cinta de película en **un solo color** (morado; naranja al pasar el mouse), simple y fácil de reconocer, como lo era el sofá. El ícono a color se sigue usando en la pantalla de inicio del celular, la pestaña del navegador y la pantalla de entrada.
- **Números del Top 10:** ahora van **encima del póster**, en la esquina de abajo a la izquierda, y son **solo el borde** (en degradado morado → naranja). Por dentro se ve el póster.
- **Espacio del Top 10:** los pósteres quedan más juntos que antes (el número ya no ocupa un hueco entero) y tienen el mismo tamaño que los de las otras filas.
- **Continuar viendo:** el ✓ ya no marca con un toque. Hay que **mantenerlo presionado** mientras se llena el círculo, igual que en las tarjetas de películas. Si sueltas antes, no pasa nada y te avisa "Mantén presionado hasta que se llene el círculo".
- **Películas a medio ver** (como Street Fighter) ahora también tienen su ✓ en Continuar viendo.
- La barra de progreso de Continuar viendo pasa de morado liso al **degradado morado → naranja**.

### Detalles técnicos

- `MediariumMark` (`components/mediarium-mark.tsx`): SVG de un color (`currentColor`) con las perforaciones de la película hechas con máscara.
- `HoldToConfirmButton` (`components/hold-to-confirm-button.tsx`): el botón de mantener presionado (900 ms, anillo que se llena) sale de `title-card.tsx` como componente propio y lo usan las tarjetas de películas y Continuar viendo.
- `useQuickWatchEpisode` suma `watchMovie` (marca una película por su ID).
- Números del Top: texto SVG con borde de 7 px enmascarado por la propia cifra, así solo queda la mitad de afuera. Evita las costuras internas que tienen las cifras de la letra variable.
- Texto nuevo traducido: "Mantén presionado para marcar T{n} E{n} como visto".
- Versión 1.2.1.

## 1.2.0 — 2026-12-04

Inicio más limpio, una página de perfil propia y el Top 10 con números grandes.

### Qué cambia

- **Top 10 de hoy en Inicio:** dos filas nuevas, **Top 10 películas de hoy** y **Top 10 series de hoy**, con el número de cada puesto en grande y en el degradado morado → naranja del logo, detrás del póster. Por ahora es el Top mundial de TMDB. En la 1.3 será el de tu país.
- **Perfil:** página nueva con tu foto, tu nombre y tus números (películas del mes, episodios de la semana, títulos en la biblioteca y completados). Esos cuadros **ya no salen en Inicio**. Desde el Perfil se llega a **Historial** y **Ajustes**.
- **En el celular:** la última pestaña de abajo ahora es **Perfil** (antes Ajustes). Arriba, la barra de búsqueda que ocupaba todo el ancho pasa a ser una **lupa** a la derecha que abre el buscador. Tu foto, junto a la lupa, también abre el Perfil.
- **En la computadora:** el menú de tu foto suma **Perfil**, encima de Ajustes. La barra de búsqueda de arriba sigue igual.
- Si TMDB no responde, Inicio carga igual. Solo no aparece el Top 10.

### Detalles técnicos

- Ruta nueva `/profile` (`apps/web/src/routes/_app/profile.tsx`) con `StatsSection`; `routeTree.gen.ts` actualizado.
- `TopTenSection` (`apps/web/src/components/dashboard/top-ten-section.tsx`): usa `discover.trending` (película o serie, página 1, primeros 10). Inicio lo precarga con `prefetchQuery`, que no bloquea ni rompe la página.
- Inicio deja de pedir las estadísticas (3 consultas menos al abrirlo).
- `nav-bar.tsx`: lupa redonda de 40 px en el celular (`aria-label` "Buscar"), pestaña Perfil (se mantiene encendida dentro de Ajustes) y entrada Perfil en el menú de la cuenta.
- Textos nuevos traducidos al español: "Perfil", "Top 10 películas de hoy", "Top 10 series de hoy".
- Versión 1.2.0.

## 1.1.0 — 2026-12-04

Primera parte de la identidad propia: el mismo diseño de siempre, con los colores y las letras de Mediarium. Nada cambia de lugar.

### Qué cambia

- **Colores del logo:** el fondo pasa de negro café a **negro morado**, y el color principal (botones, enlaces, selección, anillos de foco) pasa de ámbar a **morado** `#8F6CFF`.
- **Naranja** `#FF8A3D` para lo que estás **viendo** (estado "Viendo" y su progreso). Las sagas completas conservan su aspecto dorado.
- **Títulos con letra nueva:** Sora, la misma letra geométrica del logo, en lugar de la letra con serifas anterior. El texto normal y los datos no cambian.
- **iPhone y Android:** la barra de estado y la pantalla de inicio de la app instalada usan el nuevo negro morado.
- En la página de cada título, los colores se siguen tomando del póster, como antes.

### Detalles técnicos

- `apps/web/src/styles/globals.css`: nueva paleta (oklch); token nuevo `--highlight` (naranja) disponible como `text-highlight` / `bg-highlight`; `--status-watching` en naranja; selección de texto en morado.
- Contraste comprobado: texto oscuro sobre el morado 5,3:1 y morado sobre el fondo 5,3:1 (mínimo 4,5:1).
- Letra Sora variable (pesos 100–800) incluida en la app (`apps/web/src/assets/fonts/`, 52 KB, solo alfabeto latino), sin cargarla de Google: no hay consultas externas. Licencia SIL OFL en `Sora-OFL.txt`. Los títulos con `font-display` usan peso 600 por defecto.
- Se deja de cargar DM Serif Display.
- `theme-color` y `manifest.webmanifest`: `#0D0B14`.
- Versión 1.1.0 (paquetes, `bun.lock`, `APP_VERSION` del Dockerfile).

## 1.0.0 — 2026-12-04

Primera versión de Mediarium: un rastreador autoalojado de películas, series y anime, pensado en español latino.

### Lo esencial

- **Nombre y logo propios:** una "M" hecha de cinta de película, de morado a naranja. Se usa como ícono de la pestaña, de la pantalla de inicio del iPhone y Android, y en la barra de la app. El póster y el ícono originales están en `branding/`.
- **Licencia AGPL-3.0.** Los créditos y las licencias de terceros están en `NOTICE`.
- **Actualizaciones:** se buscan en las versiones de `Ares-JC/mediarium` en GitHub.
- **Privacidad:** no se envían estadísticas a ningún lado, salvo que configures tu propio `PUBLIC_API_URL`.
- **Copias de seguridad** (`mediarium-manual-…`, `mediarium-scheduled-…`) y **exportaciones** (`mediarium-export-….json`), compatibles con las de versiones anteriores.

### Temporadas y anime

- Temporadas como en TheTVDB a través de Sonarr, incluido un Sonarr solo de anime. Al refrescar, se rehace el orden.
- Especiales que solo existen en TheTVDB, con "Buscar película" cuando el especial es un filme.
- Extras y especiales marcados como EX / SP.
- Números absolutos (#20) en todo anime con más de una temporada.
- Grupos de episodios de TMDB y botón de orden de temporadas ↑↓.
- Temporadas con anillo de progreso, número de episodio resaltado (verde con ✓ si está visto) y nombres de arcos traducidos.
- Plex y Jellyfin registran episodios con la numeración de TheTVDB. Los episodios que solo están en TheTVDB no se registran sobre otro episodio por error.

### Títulos en tu idioma

- Prioridad: español latino; luego España (si el latino es una copia del inglés); luego inglés.
- Idioma de los datos a elegir: inglés, España o Latinoamérica.
- Títulos largos partidos en saga (pequeña, dorada) y nombre (grande), también con "y" (*Harry Potter* / *El cáliz de fuego*).
- El título en inglés de las películas hechas en inglés sale de su título original.
- Las listas muestran el mismo título que la página del título.

### Dónde ver

- País elegible (Perú por defecto) y enlaces directos a cada servicio vía JustWatch.
- La búsqueda de servicios usa el título en inglés sin signos de puntuación.

### Seguimiento, historial y registro

- Registro automático desde Plex, Jellyfin y Emby (webhooks). Eliges qué usuarios del servidor cuentan y ves la actividad reciente.
- Desmarcar y volver a marcar recupera el registro original de Plex/Jellyfin (fecha y origen).
- Historial como línea de tiempo, con edición: quitar una vista o registrarla en una fecha concreta.
- En Próximamente se pueden marcar episodios ya estrenados, con confirmación; los vistos salen de la lista. Vista "Recién estrenados".
- Películas y episodios a medio ver aparecen en Seguir viendo.

### Descubrir y recomendaciones

- Listas completas de Tendencias, Populares y Mejor valoradas, para películas, series y anime, con filtros de género (en español).
- Recomendaciones que se pueden ordenar, que ocultan lo ya visto y que muestran más.
- Opción para ocultar lo que ya está en tu biblioteca.
- Tarjetas con etiqueta Película / Serie / Anime y botón de mantener pulsado para marcar como vista.
- Ventana de colección para ver y marcar una saga entera, con aspecto dorado cuando está completa.
- Búsqueda también por ID de IMDb (`tt0133093`).
- Importación desde Trakt, Simkl y Letterboxd.

### Diseño y uso en el iPhone

- Tipografía grande y clara, con ajuste de tamaño de texto.
- Barra superior con botón Atrás.
- En el iPhone se instala como app a pantalla completa desde la pantalla de inicio.
- Si una pestaña quedó abierta durante una actualización, se recarga sola una vez.
- Se puede iniciar sesión desde cualquier dirección configurada (`TRUSTED_ORIGINS`), por ejemplo la de Tailscale y la de casa.
- Las listas largas cargan más rápido al desplazarse, sin títulos repetidos.

### Detalles técnicos

- Monorepo con paquetes `@mediarium/*` (servidor Hono + Bun, web Vite/React, SQLite con Drizzle).
- Copia de seguridad automática antes de cada actualización de la base de datos; cabeceras de seguridad y límites de tamaño.
- La imagen de Docker incluye `LICENSE` y `NOTICE`, con etiquetas OCI de Mediarium. La imagen usa `APP_VERSION=1.0.0` por defecto.
- App móvil (aún no se compila): esquema `mediarium://` e identificadores `com.aresjc.mediarium`. Se rehará en la etapa 6.
