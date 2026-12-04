<p align="center">
  <img alt="Mediarium — Discover · Collect · Enjoy" src="branding/mediarium-poster.png" width="720" />
</p>

<p align="center"><strong>Mediarium</strong> — Rastreador autoalojado de series, películas y anime</p>

<p align="center"><a href="README.md">English</a> · <strong>Español</strong></p>

<p align="center">
  <a href="LICENSE"><img alt="Licencia AGPL-3.0" src="https://img.shields.io/badge/licencia-AGPL--3.0-8f6cff" /></a>
  <a href="CHANGELOG.md"><img alt="Versión" src="https://img.shields.io/badge/versión-1.7.9-8f6cff" /></a>
</p>

**Mediarium** es un rastreador autoalojado para llevar la cuenta de todo lo que ves: series, películas y anime, y más adelante manga, libros y videojuegos. Corre en tu propio servidor (por ejemplo un NAS), se conecta a Plex, Jellyfin, Sonarr y Radarr, y tus datos no salen de tu casa.

Está pensado en **español latino** primero: títulos, géneros y servicios de streaming de Latinoamérica.

## Qué hace

**Descubrir y Siguiendo**

- **Descubrir**: lo nuevo y lo que es tendencia, con píldoras por tipo (Películas, Series, Anime; Libros, Juegos, Cómics y Manga muy pronto): Top 10 de lo ya estrenado, novedades, próximos estrenos más esperados y populares por género
- **Siguiendo**: lo tuyo. Series y anime que estás viendo con su siguiente episodio, próximos episodios por día, películas por ver y próximos estrenos de tu lista
- Ficha de cada título con **Resumen | Episodios** (se abre directo en el episodio que te toca) o **Resumen | Saga** para las películas de una saga
- **Resumen** completo: el episodio que te toca y tu progreso, reparto y creadores, galería, videos, cadenas, palabras clave y enlaces a IMDb/TMDB
- **Favoritos** ❤️ y **Tu año en Mediarium**: horas, serie del año, películas, géneros, mes con más horas y rachas
- Perfil con nivel de espectador, rachas de días y estadísticas

**Seguimiento**

- Progreso episodio por episodio y una vista de "Continuar viendo"
- Marca películas, temporadas o series enteras como vistas; puntúa títulos
- Historial en forma de línea de tiempo, con fechas editables
- Registro automático desde **Plex, Jellyfin y Emby** (webhooks), solo de tu usuario
- Desmarcar y volver a marcar recupera el registro original de Plex/Jellyfin (fecha y origen)

**Anime y temporadas**

- Temporadas como en **TheTVDB** a través de tu Sonarr (incluido un Sonarr solo de anime)
- Especiales, extras (EX / SP) y números absolutos (#20) en el anime
- Grupos de episodios de TMDB y orden de temporadas ↑↓

**Títulos en tu idioma**

- Español latino primero; España solo si el latino es una copia del inglés; si no, inglés
- Títulos largos partidos en saga (pequeña, dorada) y nombre (grande), p. ej. *Harry Potter* / *El cáliz de fuego*
- Pestaña Saga para ver y marcar una saga completa, con trofeo al terminarla

**Recomendaciones y dónde ver**

- Listas completas de tendencias, populares y mejor valoradas, para películas, series y anime
- Recomendaciones que se pueden ordenar, ocultar lo ya visto y mostrar más
- **Dónde ver** en tu país (Perú por defecto), con enlaces directos a cada servicio (JustWatch)

**Tu servidor**

- SQLite, caché local de imágenes y copias de seguridad automáticas, sin base de datos externa
- Lista de seguimiento como lista de importación para **Sonarr** y **Radarr**
- Importa historial de Trakt, Simkl, Letterboxd o una exportación de Mediarium/Sofa
- Cuentas locales u OIDC (SSO)
- Se instala como app a pantalla completa en el iPhone y en Android (en Android hace falta abrirla con https); tamaño de texto ajustable

## Instalación (Docker)

Mediarium se construye desde este código. Necesitas Docker con Compose.

1. Descarga el código y entra a la carpeta:

   ```bash
   git clone https://github.com/Ares-JC/mediarium.git
   cd mediarium
   ```

2. Crea el archivo de configuración y complétalo (ver [Configuración](#configuración)):

   ```bash
   cp .env.example .env
   ```

3. Construye e inicia:

   ```bash
   docker compose up -d --build
   ```

4. Abre `http://localhost:3000` y crea la primera cuenta. La primera cuenta es la de administrador.

Los datos (base de datos, imágenes y copias de seguridad) quedan en `/data` dentro del contenedor. Monta ahí una carpeta o un volumen para no perderlos.

### Pasar tus datos desde Sofa

Mediarium usa la misma base de datos que Sofa. Con el contenedor de Mediarium detenido, copia el archivo `sqlite.db` de la carpeta de datos de Sofa a la de Mediarium y vuelve a iniciarlo. Al arrancar, Mediarium hace una copia de seguridad y aplica sus cambios a la base. Las copias de seguridad antiguas (`sofa-*.db`) se siguen reconociendo.

## Configuración

| Variable                     | Obligatoria | Para qué sirve                                                                       |
| ---------------------------- | ----------- | ------------------------------------------------------------------------------------ |
| `TMDB_API_READ_ACCESS_TOKEN` | Sí          | Datos de TMDB (pósteres, repartos, recomendaciones). Usa el *API Read Access Token* |
| `BETTER_AUTH_SECRET`         | Sí          | Clave larga y al azar para las sesiones (`openssl rand -base64 32`)                  |
| `BETTER_AUTH_URL`            | Sí          | Dirección con la que abres Mediarium (p. ej. `http://192.168.1.10:7341`)             |
| `YOUTUBE_API_KEY`            | No          | Busca en YouTube el tráiler doblado al latino cuando TMDB no lo tiene               |
| `TRUSTED_ORIGINS`            | No          | Otras direcciones desde las que entras (p. ej. la de Tailscale), separadas por comas |
| `DATA_DIR`                   | No          | Carpeta de datos. En Docker es `/data`                                               |
| `IMAGE_CACHE_ENABLED`        | No          | `false` para usar las imágenes de TMDB sin guardarlas                                |
| `LOG_LEVEL`                  | No          | `error`, `warn`, `info` o `debug`                                                    |
| `OIDC_*`                     | No          | Inicio de sesión con SSO (ver `.env.example`)                                        |

La lista completa está en [`.env.example`](./.env.example).

Mediarium busca actualizaciones en las [versiones de este repositorio](https://github.com/Ares-JC/mediarium/releases) (se puede apagar en Ajustes). No envía estadísticas a ningún lado.

## Integraciones

- **Plex** (con Plex Pass), **Jellyfin** (plugin Webhook) y **Emby**: registran lo que terminas de ver. Cada usuario conecta su propia cuenta y elige qué usuarios del servidor cuentan.
- **Sonarr**: ordena las temporadas como TheTVDB y expone tu lista de series como lista de importación.
- **Radarr**: expone tu lista de películas como lista de importación.

## Hoja de ruta

1. ✅ Hacerlo nuestro: nombre, logo, licencias, documentación (logo y póster en [`branding/`](branding))
2. ✅ Descubrir y Siguiendo por tipo, Favoritos, Tu año, perfil con niveles
   - Pendiente: avisos de episodios nuevos, región por usuario y listas propias
3. Manga y manhwa (AniList o MangaDex)
4. Libros (Open Library o Hardcover), en relación con BookOrbit
5. Videojuegos (IGDB)
6. Apps para Android e iOS

Los cambios de cada versión están en el [CHANGELOG](CHANGELOG.md).

## Desarrollo

```bash
bun install
cp .env.example .env
bun run dev
```

Antes de subir cambios: `bun run lint`, `bun run format:check`, `bun run check-types` y `bun run test`.

## Créditos y licencia

Mediarium nació como una versión modificada de [Sofa](https://github.com/jakejarvis/sofa), de Jake Jarvis, publicado con licencia MIT. Gracias a Jake y a quienes contribuyeron a Sofa. Mediarium no está afiliado a Sofa ni respaldado por su autor.

- Mediarium se publica con la licencia **GNU AGPL-3.0** ([LICENSE](LICENSE)).
- El código heredado de Sofa conserva su licencia MIT ([LICENSE-SOFA-MIT](LICENSE-SOFA-MIT)); ver [NOTICE](NOTICE).

Este producto usa la API de TMDB, pero no está respaldado ni certificado por TMDB.

<a href="https://www.themoviedb.org/"><img alt="TMDB" src="https://www.themoviedb.org/assets/2/v4/logos/v2/blue_short-8e7b30f73a4020692ccca9c88bafe5dcb6f8a62a4c6bc55cd9ba82bb2cd95f6c.svg" height="16" /></a>
