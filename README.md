<p align="center">
  <img alt="Mediarium — Discover · Collect · Enjoy" src="branding/mediarium-poster.png" width="720" />
</p>

<p align="center"><strong>Mediarium</strong> — Self-hosted tracker for series, movies and anime</p>

<p align="center"><strong>English</strong> · <a href="README.es.md">Español</a></p>

<p align="center">
  <a href="LICENSE"><img alt="License AGPL-3.0" src="https://img.shields.io/badge/license-AGPL--3.0-8f6cff" /></a>
  <a href="CHANGELOG.md"><img alt="Version" src="https://img.shields.io/badge/version-1.7.13-8f6cff" /></a>
</p>

**Mediarium** is a self-hosted tracker for everything you watch: series, movies and anime, and later manga, books and video games. It runs on your own server (a NAS, for example), connects to Plex, Jellyfin, Sonarr and Radarr, and your data never leaves your home.

The app is available in English and Spanish, with **Latin American Spanish** first-class: titles, genres and streaming services from Latin America.

## Features

**Discover and Following**

- **Discover**: what's new and trending, with pills per content type (Movies, Shows, Anime; Books, Games, Comics and Manga coming soon): a Top 10 of released titles, new releases, most anticipated, and popular by genre
- **Following**: your own stuff. Shows and anime you're watching with their next episode, upcoming episodes by day, movies to watch and upcoming releases from your list
- Title pages with **Overview | Episodes** (opens right at your next episode) or **Overview | Saga** for movies in a saga
- A full **Overview**: up next and your progress, cast and creators, gallery, videos, networks, keywords and IMDb/TMDB links
- **Favorites** ❤️ and **Your year in Mediarium**: hours, series of the year, movies, genres, busiest month and streaks
- A profile with a viewer level, day streaks and statistics

**Tracking**

- Episode-by-episode progress and a "Continue watching" row
- Mark movies, seasons or whole series as watched; rate titles
- History as a timeline, with editable dates
- Automatic logging from **Plex, Jellyfin and Emby** (webhooks), only for your own user
- Unmarking and marking again restores the original Plex/Jellyfin record (date and source)

**Anime and seasons**

- Seasons as on **TheTVDB**, through your Sonarr (an anime-only Sonarr works too)
- Specials, extras (EX / SP) and absolute numbers (#20) for anime
- TMDB episode groups and season order ↑↓

**Titles in your language**

- Latin American Spanish first; Spain's Spanish only when the Latin American one just copies English; otherwise English
- Long titles split into saga (small, gold) and name (large), e.g. *Harry Potter* / *The Goblet of Fire*
- A Saga tab to see and mark a whole saga, with a trophy when it's complete

**Recommendations and where to watch**

- Full lists of trending, popular and top-rated movies, series and anime
- Recommendations you can sort, hide what you've seen, and expand
- **Where to watch** in your country, with direct links to each service (JustWatch)

**Your server**

- SQLite, a local image cache and automatic backups, no external database
- Your watchlist as an import list for **Sonarr** and **Radarr**
- Import history from Trakt, Simkl, Letterboxd or a Mediarium/Sofa export
- Local accounts or OIDC (SSO)
- Installs as a full-screen app on iPhone and Android (Android needs https); adjustable text size

## Installation (Docker)

Mediarium is built from this source code. You need Docker with Compose.

1. Get the code and enter the folder:

   ```bash
   git clone https://github.com/Ares-JC/mediarium.git
   cd mediarium
   ```

2. Create the configuration file and fill it in (see [Configuration](#configuration)):

   ```bash
   cp .env.example .env
   ```

3. Build and start:

   ```bash
   docker compose up -d --build
   ```

4. Open `http://localhost:3000` and create the first account. The first account is the administrator.

Data (database, images and backups) lives in `/data` inside the container. Mount a folder or a volume there so you don't lose it.

### Moving your data from Sofa

Mediarium uses the same database as Sofa. With the Mediarium container stopped, copy the `sqlite.db` file from Sofa's data folder to Mediarium's and start it again. On startup Mediarium makes a backup and applies its changes to the database. Old backups (`sofa-*.db`) are still recognized.

## Configuration

| Variable                     | Required | What it's for                                                                    |
| ---------------------------- | -------- | -------------------------------------------------------------------------------- |
| `TMDB_API_READ_ACCESS_TOKEN` | Yes      | TMDB data (posters, cast, recommendations). Use the *API Read Access Token*      |
| `BETTER_AUTH_SECRET`         | Yes      | A long random key for sessions (`openssl rand -base64 32`)                       |
| `BETTER_AUTH_URL`            | Yes      | The address you open Mediarium with (e.g. `http://192.168.1.10:7341`)            |
| `YOUTUBE_API_KEY`            | No       | Finds Latin dubbed trailers on YouTube when TMDB has none (or set it in Settings) |
| `TRUSTED_ORIGINS`            | No       | Other addresses you sign in from (e.g. Tailscale), comma-separated               |
| `DATA_DIR`                   | No       | Data folder. In Docker it's `/data`                                              |
| `IMAGE_CACHE_ENABLED`        | No       | `false` to use TMDB images without storing them                                  |
| `LOG_LEVEL`                  | No       | `error`, `warn`, `info` or `debug`                                               |
| `OIDC_*`                     | No       | Single sign-on (see `.env.example`)                                              |

The full list is in [`.env.example`](./.env.example).

Mediarium checks for updates in [this repository's releases](https://github.com/Ares-JC/mediarium/releases) (you can turn it off in Settings). It doesn't send statistics anywhere.

## Integrations

- **Plex** (with Plex Pass), **Jellyfin** (Webhook plugin) and **Emby**: log what you finish watching. Each user connects their own account and chooses which server users count.
- **Sonarr**: orders seasons like TheTVDB and exposes your series list as an import list.
- **Radarr**: exposes your movie list as an import list.

## Roadmap

1. ✅ Make it our own: name, logo, licenses, documentation (logo and poster in [`branding/`](branding))
2. ✅ Discover and Following by type, Favorites, Your year, profile with levels
   - Next: new-episode alerts, per-user region and custom lists
3. Manga and manhwa (AniList or MangaDex)
4. Books (Open Library or Hardcover), connected to BookOrbit
5. Video games (IGDB)
6. Android and iOS apps

Each version's changes are in the [CHANGELOG](CHANGELOG.md) (in Spanish).

## Development

```bash
bun install
cp .env.example .env
bun run dev
```

Before pushing changes: `bun run lint`, `bun run format:check`, `bun run check-types` and `bun run test`.

## Credits and license

Mediarium started as a modified version of [Sofa](https://github.com/jakejarvis/sofa) by Jake Jarvis, released under the MIT license. Thanks to Jake and everyone who contributed to Sofa. Mediarium is not affiliated with or endorsed by Sofa or its author.

- Mediarium is released under the **GNU AGPL-3.0** license ([LICENSE](LICENSE)).
- Code inherited from Sofa keeps its MIT license ([LICENSE-SOFA-MIT](LICENSE-SOFA-MIT)); see [NOTICE](NOTICE).

This product uses the TMDB API but is not endorsed or certified by TMDB.

<a href="https://www.themoviedb.org/"><img alt="TMDB" src="https://www.themoviedb.org/assets/2/v4/logos/v2/blue_short-8e7b30f73a4020692ccca9c88bafe5dcb6f8a62a4c6bc55cd9ba82bb2cd95f6c.svg" height="16" /></a>
