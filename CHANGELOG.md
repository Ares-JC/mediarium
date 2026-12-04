# Cambios de Mediarium

Todas las versiones de Mediarium, de la más nueva a la más antigua. Cada versión explica qué cambió para quien lo usa y, al final, los detalles técnicos.

## 1.0.0 — 2026-12-04

Primera versión de Mediarium. Parte de una copia de Sofa (de Jake Jarvis, licencia MIT) con meses de mejoras propias, y ahora es un proyecto independiente.

### Nuevo nombre y licencias

- El proyecto se llama **Mediarium**: nombre, pestaña del navegador, ícono de la pantalla de inicio y textos de la app.
- **Logo nuevo:** una "M" hecha de cinta de película, de morado a naranja. Se usa como ícono de la pestaña, de la pantalla de inicio del iPhone y Android, y en la barra de la app. El póster y el ícono originales están en `branding/`.
- Licencia **AGPL-3.0**. El código heredado de Sofa conserva su licencia MIT (`LICENSE-SOFA-MIT` y `NOTICE`).
- Ya no se usa el nombre ni el logo de Sofa.

### Independiente de los servicios de Sofa

- **Actualizaciones:** se buscan en las versiones de `Ares-JC/mediarium` en GitHub, no en las de Sofa.
- **Estadísticas:** no se envían a ningún lado, salvo que configures tu propio `PUBLIC_API_URL`.
- **Copias de seguridad:** las nuevas se llaman `mediarium-manual-…` y `mediarium-scheduled-…`. Las antiguas `sofa-…` se siguen viendo, restaurando y limpiando.
- **Exportaciones:** se llaman `mediarium-export-….json`. Al importar se aceptan exportaciones de Mediarium y de Sofa.

### Mejoras propias (antes en "mi Sofa")

**Temporadas y anime**

- Temporadas como en TheTVDB a través de Sonarr, incluido el Sonarr de anime (`http://sonarr-anime:8989`). Al refrescar, se rehace el orden.
- Especiales que solo existen en TheTVDB, con "Buscar película" cuando el especial es un filme.
- Extras y especiales marcados como EX / SP.
- Números absolutos (#20) en todo anime con más de una temporada.
- Grupos de episodios de TMDB y botón de orden de temporadas ↑↓.
- Rediseño de temporadas: anillo de progreso, número de episodio resaltado (verde con ✓ si está visto) y nombres de arcos traducidos.
- Plex y Jellyfin registran episodios con la numeración de TheTVDB. Los episodios que solo están en TheTVDB no se registran sobre otro episodio por error.

**Títulos**

- Prioridad: español latino; luego España (si el latino es una copia del inglés); luego inglés.
- Idioma de los datos a elegir: inglés, España o Latinoamérica.
- Títulos largos partidos en saga (pequeña, dorada) y nombre (grande), también con "y" (*Harry Potter* / *El cáliz de fuego*).
- El título en inglés de las películas hechas en inglés sale de su título original.
- Las listas muestran el mismo título que la página del título.

**Dónde ver**

- País elegible (Perú por defecto) y enlaces directos a cada servicio vía JustWatch.
- La búsqueda de servicios usa el título en inglés sin signos de puntuación.

**Próximamente, historial y registro**

- En Próximamente se pueden marcar episodios ya estrenados, con confirmación; los vistos salen de la lista.
- Fechas en Próximamente e historial como línea de tiempo.
- Desmarcar y volver a marcar recupera el registro original de Plex/Jellyfin (fecha y origen).
- Películas y episodios a medio ver aparecen en Seguir viendo.
- Elegir qué usuarios de Plex/Jellyfin/Emby cuentan, y ver la actividad reciente de los webhooks.
- Registrar un episodio en una fecha concreta.

**Explorar y recomendaciones**

- Las filas de Explorar abren listas completas: Tendencias, Populares y Mejor valoradas, para películas, series y anime.
- La fila de anime tiene filtros de género; las filas de series dejan fuera el anime; géneros de TV en español.
- Recomendaciones que se pueden ordenar, que ocultan lo ya visto y que muestran más.
- Opción para ocultar en Explorar lo que ya está en tu biblioteca.
- Tarjetas con etiqueta Película / Serie / Anime, pósteres más grandes y botón de mantener pulsado para marcar como vista.
- Ventana de colección para ver y marcar una saga entera, con aspecto dorado cuando está completa.

**Diseño y uso en el iPhone**

- Tipografía más grande y clara, con ajuste de tamaño de texto.
- Barra superior con botón Atrás.
- En el iPhone se instala como app a pantalla completa desde la pantalla de inicio, con la barra de estado del mismo color.
- Si una pestaña quedó abierta durante una actualización, se recarga sola una vez.
- Se puede iniciar sesión desde cualquier dirección configurada (`TRUSTED_ORIGINS`), por ejemplo la de Tailscale y la de casa.
- Explorar y Biblioteca cargan más rápido al desplazarse, sin títulos repetidos.

### Incluido desde Sofa

Funciones que ya tenía Sofa antes de la separación:

- Historial de vistas con edición: quitar una vista o registrarla en una fecha.
- Vista "Recién estrenados" en Próximamente y marcado rápido desde Seguir viendo.
- Búsqueda por ID de IMDb (`tt0133093`).
- Importaciones más fiables desde Trakt y Simkl.
- Copia de seguridad automática antes de cada actualización de la base de datos.
- Refrescos de datos más ligeros.
- Refuerzos de seguridad, como cabeceras de seguridad y límites de tamaño.

### Detalles técnicos

- Paquetes internos renombrados de `@sofa/*` a `@mediarium/*` (código, `package.json`, `bun.lock`, Dockerfile).
- Versión del servidor, la web y los paquetes: 1.0.0. La imagen de Docker usa `APP_VERSION=1.0.0` por defecto.
- La imagen de Docker incluye `LICENSE`, `NOTICE` y `LICENSE-SOFA-MIT`, con etiquetas OCI de Mediarium.
- Se quitaron los flujos de GitHub de Sofa (publicación de Docker, versiones, Crowdin, EAS, Codecov) y los changesets pendientes. Queda el flujo de pruebas.
- App móvil (aún no se compila): nombre, esquema `mediarium://` e identificadores `com.aresjc.mediarium`. Se rehará en la etapa 6.
