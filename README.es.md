<p align="center">
  <img alt="Mediarium — Descubre · Colecciona · Disfruta" src="branding/mediarium-poster.png" width="760" />
</p>

<h3 align="center">Tus películas, series y anime, en tu propio servidor.</h3>

<p align="center">
  Un rastreador autoalojado con estilo de cine: lo que estás viendo, lo que sigue, dónde verlo,<br />
  tráileres en tu idioma y el resumen de tu año. Conectado a Plex, Jellyfin, Sonarr y Radarr.
</p>

<p align="center">
  <a href="https://github.com/Ares-JC/mediarium/releases"><img alt="Última versión" src="https://img.shields.io/github/v/release/Ares-JC/mediarium?color=8f6cff&label=versi%C3%B3n" /></a>
  <a href="LICENSE"><img alt="Licencia AGPL-3.0" src="https://img.shields.io/badge/licencia-AGPL--3.0-8f6cff" /></a>
  <img alt="Autoalojado con Docker" src="https://img.shields.io/badge/autoalojado-Docker-ff8a3d" />
  <img alt="Inglés y español latino" src="https://img.shields.io/badge/idiomas-Espa%C3%B1ol%20latino%20·%20English-ff8a3d" />
  <img alt="SQLite" src="https://img.shields.io/badge/base%20de%20datos-SQLite-555" />
  <a href="https://github.com/Ares-JC/mediarium/stargazers"><img alt="Estrellas" src="https://img.shields.io/github/stars/Ares-JC/mediarium?style=flat&color=555&label=estrellas" /></a>
</p>

<p align="center">
  <a href="README.md">English</a> · <strong>Español</strong>
  <br />
  <a href="#-capturas">Capturas</a> ·
  <a href="#-qué-hace">Qué hace</a> ·
  <a href="#-instalación-docker">Instalación</a> ·
  <a href="#%EF%B8%8F-configuración">Configuración</a> ·
  <a href="#%EF%B8%8F-hoja-de-ruta">Hoja de ruta</a> ·
  <a href="CHANGELOG.md">Cambios</a>
</p>

---

## 🎬 ¿Qué es Mediarium?

**Mediarium** lleva la cuenta de todo lo que ves —series, películas y anime hoy; manga, libros y videojuegos después— y funciona completo en tu propio servidor (un NAS, una mini PC, un VPS). Tus datos nunca salen de tu casa, y se conecta con lo que ya usas.

Está hecho para quien quiere lo bonito de una app de streaming sin entregarle su historial a una nube:

- **Siguiendo** es tu inicio: lo que estás viendo, lo que viene y toda tu biblioteca con filtros.
- **Descubrir** muestra lo nuevo y lo que es tendencia, con un Top 10 por tipo.
- La ficha de cada título se siente como una app de streaming: **tráiler de fondo sin sonido**, pestañas *Resumen | Episodios* que te llevan al episodio que te toca, pestaña **Saga** para las sagas de películas, y sin spoilers.
- El **español latino** va primero: títulos, géneros, servicios de streaming y tráileres oficiales doblados al latino (o subtitulados al español, o el original).

## 📸 Capturas

<p align="center">
  <img alt="Siguiendo: continuar viendo y próximos episodios" src="branding/screenshots/following.jpg" width="100%" />
  <br /><sub><b>Siguiendo</b> — tu página de inicio: continuar viendo, próximos episodios y tu biblioteca</sub>
</p>

<table>
  <tr>
    <td width="50%"><img alt="Ficha de una película con el tráiler de fondo" src="branding/screenshots/movie-trailer.jpg" /></td>
    <td width="50%"><img alt="Pestaña Resumen de una serie con por dónde empezar y el progreso" src="branding/screenshots/series-overview.jpg" /></td>
  </tr>
  <tr>
    <td align="center"><sub><b>Ficha</b> — el tráiler se reproduce detrás de los datos, estilo Netflix</sub></td>
    <td align="center"><sub><b>Resumen</b> — por dónde empezar, el último episodio y tu progreso, sin spoilers</sub></td>
  </tr>
  <tr>
    <td width="50%"><img alt="Pestaña Episodios de una serie" src="branding/screenshots/episodes.jpg" /></td>
    <td width="50%"><img alt="Tu año con horas vistas y el mes con más horas" src="branding/screenshots/year-review.jpg" /></td>
  </tr>
  <tr>
    <td align="center"><sub><b>Episodios</b> — todas las temporadas, filas compactas y títulos ocultos</sub></td>
    <td align="center"><sub><b>Tu año</b> — horas, series, episodios, películas y tu mejor racha</sub></td>
  </tr>
  <tr>
    <td width="50%"><img alt="Descubrir: Top 10 de anime" src="branding/screenshots/discover-top10.jpg" /></td>
    <td width="50%"><img alt="Una saga de películas con sus marcas de visto y trofeo" src="branding/screenshots/saga.jpg" /></td>
  </tr>
  <tr>
    <td align="center"><sub><b>Descubrir</b> — Top 10 por tipo, novedades y lo más esperado</sub></td>
    <td align="center"><sub><b>Saga</b> — todas las películas en orden, con trofeo al completarla</sub></td>
  </tr>
</table>

## ✨ Qué hace

<table>
  <tr>
    <td valign="top" width="50%">

### 🏠 Siguiendo y Descubrir
- **Siguiendo**: Continuar viendo, próximos episodios y estrenos, y tu biblioteca con buscador, filtros y orden
- **Descubrir**: Top 10 (solo lo ya estrenado), novedades, lo más esperado y populares por género
- Píldoras por tipo (Películas, Series, Anime; Libros, Juegos, Cómics y Manga muy pronto) que se guardan en la barra de arriba al bajar
- **Favoritos** ❤️, perfil con niveles y rachas, y **Tu año en Mediarium**

</td>
    <td valign="top" width="50%">

### 🎞️ Ficha de cada título
- **Tráiler de fondo** sin sonido (computadoras con wifi), modo cine, reproducir, sonido y pantalla completa
- **Resumen**: el episodio que te toca, tu progreso y lo que te falta, la fecha del próximo, reparto y creadores, galería, videos, cadenas, palabras clave, IMDb y TMDB
- **Episodios** se abre justo en el episodio que te toca; los que no viste no muestran su nombre (sin spoilers)
- Pestaña **Saga** para las sagas de películas, con trofeo al completarla

</td>
  </tr>
  <tr>
    <td valign="top">

### 📺 Seguimiento
- Progreso episodio por episodio, con ✓ de mantener presionado para el siguiente
- Marca películas, temporadas o series completas; puntúa títulos
- Historial en línea de tiempo, con fechas editables
- Registro automático desde **Plex, Jellyfin y Emby** (webhooks), por usuario
- Importa desde Trakt, Simkl, Letterboxd o una exportación de Mediarium/Sofa

</td>
    <td valign="top">

### 🍥 Anime bien hecho
- Temporadas como en **TheTVDB**, a través de tu Sonarr (sirve también uno solo para anime)
- Números absolutos (#1180), especiales y extras (EX / SP)
- Grupos de episodios de TMDB y orden de temporadas ↑↓
- Su propia píldora, Top 10 y listas, con lo que se está emitiendo **esta temporada**

</td>
  </tr>
  <tr>
    <td valign="top">

### 🌎 En tu idioma
- Español e inglés, con el **español latino** primero en títulos y textos
- Tráileres oficiales: primero el doblaje latino, luego uno subtitulado al español y si no, el original (el de España solo para películas de España)
- Búsqueda opcional en los canales oficiales latinos de YouTube cuando TMDB no tiene el doblaje
- **Dónde ver** en tu país, con enlaces directos (JustWatch)

</td>
    <td valign="top">

### 🗄️ Tu servidor
- SQLite, caché local de imágenes y copias de seguridad automáticas, sin base de datos externa
- Tu lista como lista de importación para **Sonarr** y **Radarr**
- Cuentas locales u **OIDC / SSO**
- Se instala como app en iPhone y Android; tamaño de texto ajustable
- Ligero: pocas consultas externas y todo se guarda en tu servidor

</td>
  </tr>
</table>

## 🚀 Instalación (Docker)

Mediarium se construye desde este código. Necesitas Docker con Compose.

```bash
git clone https://github.com/Ares-JC/mediarium.git
cd mediarium
cp .env.example .env        # llena los tres valores obligatorios (ver Configuración)
docker compose up -d --build
```

Abre `http://localhost:3000` y crea la primera cuenta: **la primera cuenta es la del administrador**.

Los datos (base de datos, imágenes y copias) viven en `/data` dentro del contenedor: conserva el volumen (o monta una carpeta ahí) para no perderlos.

<details>
<summary><b>El <code>docker-compose.yml</code> incluido</b></summary>

```yaml
services:
  mediarium:
    build: .
    image: mediarium:latest
    container_name: mediarium
    restart: unless-stopped
    ports:
      - "3000:3000"
    volumes:
      - mediarium-data:/data
    environment:
      - TMDB_API_READ_ACCESS_TOKEN=${TMDB_API_READ_ACCESS_TOKEN}
      - YOUTUBE_API_KEY=${YOUTUBE_API_KEY:-}
      - BETTER_AUTH_SECRET=${BETTER_AUTH_SECRET}
      - BETTER_AUTH_URL=${BETTER_AUTH_URL:-http://localhost:3000}

volumes:
  mediarium-data:
```

</details>

<details>
<summary><b>Pasar tus datos desde Sofa</b></summary>

Mediarium usa la misma estructura de base de datos que Sofa. Con el contenedor de Mediarium apagado, copia `sqlite.db` de la carpeta de datos de Sofa a la de Mediarium y vuelve a encenderlo. Al iniciar, Mediarium hace una copia de seguridad y aplica sus cambios. Las copias antiguas (`sofa-*.db`) se siguen reconociendo.

</details>

## ⚙️ Configuración

| Variable                     | Obligatoria | Para qué sirve                                                                    |
| ---------------------------- | :---------: | --------------------------------------------------------------------------------- |
| `TMDB_API_READ_ACCESS_TOKEN` |     ✅      | Datos de TMDB (pósters, reparto, recomendaciones). Usa el *API Read Access Token* |
| `BETTER_AUTH_SECRET`         |     ✅      | Una clave larga y aleatoria para las sesiones (`openssl rand -base64 32`)         |
| `BETTER_AUTH_URL`            |     ✅      | La dirección con la que abres Mediarium (p. ej. `http://192.168.1.10:7341`)       |
| `MDBLIST_API_KEY`            |             | Calificaciones de Rotten Tomatoes y Metacritic (clave gratis en mdblist.com; también en Ajustes). IMDb y AniList no necesitan nada |
| `YOUTUBE_API_KEY`            |             | Tráiler latino desde YouTube cuando TMDB no lo tiene (también se pone en Ajustes) |
| `TRUSTED_ORIGINS`            |             | Otras direcciones desde las que entras (p. ej. Tailscale), separadas por comas    |
| `DATA_DIR`                   |             | Carpeta de datos. En Docker es `/data`                                            |
| `IMAGE_CACHE_ENABLED`        |             | `false` para usar las imágenes de TMDB sin guardarlas                             |
| `LOG_LEVEL`                  |             | `error`, `warn`, `info` o `debug`                                                 |
| `OIDC_*`                     |             | Inicio de sesión único (ver `.env.example`)                                       |

La lista completa está en [`.env.example`](./.env.example). El idioma, el país y la clave de YouTube también se cambian en **Ajustes → Metadatos**.

Mediarium busca actualizaciones en [las versiones de este repositorio](https://github.com/Ares-JC/mediarium/releases) (se puede apagar). No envía estadísticas a ningún lado.

## 🔌 Integraciones

| Servicio | Qué hace |
| --- | --- |
| **Plex** (Plex Pass) · **Jellyfin** (plugin Webhook) · **Emby** | Registran lo que terminas de ver. Cada usuario conecta su cuenta y elige qué usuarios del servidor cuentan |
| **Sonarr** | Ordena las temporadas como TheTVDB y ofrece tu lista de series como lista de importación |
| **Radarr** | Ofrece tu lista de películas como lista de importación |
| **YouTube** (clave opcional) | Busca el doblaje latino del tráiler en los canales oficiales |

## 🗺️ Hoja de ruta

- [x] **Etapa 1** · Hacerlo nuestro: nombre, logo, licencias, documentación
- [x] **Etapa 2** · Siguiendo y Descubrir por tipo, favoritos, resumen del año, niveles, fichas completas
- [ ] Siguiente: avisos de episodios nuevos, región por usuario, listas propias
- [ ] **Etapa 3** · Manga y manhwa (AniList o MangaDex)
- [ ] **Etapa 4** · Libros (Open Library o Hardcover), conectado con BookOrbit
- [ ] **Etapa 5** · Videojuegos (IGDB)
- [ ] **Etapa 6** · Apps para Android e iOS

Los cambios de cada versión están en el [CHANGELOG](CHANGELOG.md).

## 🛠️ Desarrollo

```bash
bun install
cp .env.example .env
bun run dev
```

Antes de subir cambios: `bun run lint`, `bun run format:check`, `bun run check-types` y `bun run test`.

**Tecnologías:** Bun · Hono · oRPC · Drizzle + SQLite · React 19 · TanStack Router y Query · Tailwind CSS v4 · LingUI.

## 📜 Créditos y licencia

Mediarium comenzó como una versión modificada de [Sofa](https://github.com/jakejarvis/sofa), de Jake Jarvis, publicada con licencia MIT. Gracias a Jake y a todos los que aportaron a Sofa. Mediarium no está afiliado ni respaldado por Sofa ni por su autor.

- Mediarium se publica con licencia **GNU AGPL-3.0** ([LICENSE](LICENSE)).
- El código heredado de Sofa mantiene su licencia MIT ([LICENSE-SOFA-MIT](LICENSE-SOFA-MIT)); ver [NOTICE](NOTICE).
- Letra Sora: The Sora Project Authors, SIL Open Font License 1.1.

Este producto usa la API de TMDB, pero no está respaldado ni certificado por TMDB.

<a href="https://www.themoviedb.org/"><img alt="TMDB" src="https://www.themoviedb.org/assets/2/v4/logos/v2/blue_short-8e7b30f73a4020692ccca9c88bafe5dcb6f8a62a4c6bc55cd9ba82bb2cd95f6c.svg" height="16" /></a>
