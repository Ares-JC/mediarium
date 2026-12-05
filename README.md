<p align="center">
  <img alt="Mediarium — Discover · Collect · Enjoy" src="branding/mediarium-poster.png" width="760" />
</p>

<h3 align="center">Your movies, series and anime — tracked on your own server.</h3>

<p align="center">
  A self-hosted tracker with a cinema look: what you're watching, what's next, where to watch it,<br />
  trailers in your language, and a year in review. Connected to Plex, Jellyfin, Sonarr and Radarr.
</p>

<p align="center">
  <a href="https://github.com/Ares-JC/mediarium/releases"><img alt="Latest release" src="https://img.shields.io/github/v/release/Ares-JC/mediarium?color=8f6cff&label=release" /></a>
  <a href="LICENSE"><img alt="License AGPL-3.0" src="https://img.shields.io/badge/license-AGPL--3.0-8f6cff" /></a>
  <img alt="Self-hosted with Docker" src="https://img.shields.io/badge/self--hosted-Docker-ff8a3d" />
  <img alt="English and Latin American Spanish" src="https://img.shields.io/badge/languages-English%20·%20Español%20(LatAm)-ff8a3d" />
  <img alt="SQLite" src="https://img.shields.io/badge/database-SQLite-555" />
  <a href="https://github.com/Ares-JC/mediarium/stargazers"><img alt="Stars" src="https://img.shields.io/github/stars/Ares-JC/mediarium?style=flat&color=555" /></a>
</p>

<p align="center">
  <strong>English</strong> · <a href="README.es.md">Español</a>
  <br />
  <a href="#-screenshots">Screenshots</a> ·
  <a href="#-features">Features</a> ·
  <a href="#-quick-start-docker">Quick start</a> ·
  <a href="#%EF%B8%8F-configuration">Configuration</a> ·
  <a href="#%EF%B8%8F-roadmap">Roadmap</a> ·
  <a href="CHANGELOG.md">Changelog</a>
</p>

---

## 🎬 What is Mediarium?

**Mediarium** keeps track of everything you watch — series, movies and anime today; manga, books and video games next — and runs entirely on your own server (a NAS, a mini PC, a VPS). Your data never leaves your home, and it plugs into the media stack you already have.

It's built for people who want the polish of a streaming app without handing their history to a cloud service:

- **Following** is your home: what you're in the middle of, what's coming, and your whole library with filters.
- **Discover** shows what's new and trending, with a Top 10 per content type.
- Title pages feel like a streaming app: a **silent background trailer**, *Overview | Episodes* tabs that jump to your next episode, a **Saga** tab for film series, and no spoilers.
- **Latin American Spanish** is first-class: titles, genres, streaming services, and official trailers dubbed for Latin America (or subtitled in Spanish, or the original).

## 📸 Screenshots

<p align="center">
  <img alt="Following: continue watching and upcoming episodes" src="branding/screenshots/following.jpg" width="100%" />
  <br /><sub><b>Following</b> — your home page: continue watching, upcoming episodes and your library</sub>
</p>

<table>
  <tr>
    <td width="50%"><img alt="A film page with the trailer playing in the background" src="branding/screenshots/movie-trailer.jpg" /></td>
    <td width="50%"><img alt="A series Overview tab with where to start and progress" src="branding/screenshots/series-overview.jpg" /></td>
  </tr>
  <tr>
    <td align="center"><sub><b>Film page</b> — the trailer plays behind the details, Netflix style</sub></td>
    <td align="center"><sub><b>Overview</b> — where to start, the latest episode and your progress, without spoilers</sub></td>
  </tr>
  <tr>
    <td width="50%"><img alt="The Episodes tab of a series" src="branding/screenshots/episodes.jpg" /></td>
    <td width="50%"><img alt="Year in review with hours watched and the busiest month" src="branding/screenshots/year-review.jpg" /></td>
  </tr>
  <tr>
    <td align="center"><sub><b>Episodes</b> — every season, with compact rows and episode titles hidden</sub></td>
    <td align="center"><sub><b>Your year</b> — hours, series, episodes, films and your best streak</sub></td>
  </tr>
  <tr>
    <td width="50%"><img alt="Discover: Top 10 anime" src="branding/screenshots/discover-top10.jpg" /></td>
    <td width="50%"><img alt="A film saga with watched marks and a trophy" src="branding/screenshots/saga.jpg" /></td>
  </tr>
  <tr>
    <td align="center"><sub><b>Discover</b> — a Top 10 per type, new releases, most anticipated</sub></td>
    <td align="center"><sub><b>Saga</b> — every film of a series in order, with a trophy when it's done</sub></td>
  </tr>
</table>

## ✨ Features

<table>
  <tr>
    <td valign="top" width="50%">

### 🏠 Following & Discover
- **Following**: Continue watching, next episodes and upcoming releases, and your library with search, filters and sort
- **Discover**: Top 10 (only what's out), new releases, most anticipated, popular by genre
- Content-type pills (Movies, Shows, Anime; Books, Games, Comics, Manga soon) that fold into the top bar as you scroll
- **Favorites** ❤️, a profile with viewer levels and streaks, and **Your year in Mediarium**

</td>
    <td valign="top" width="50%">

### 🎞️ Title pages
- Silent **background trailer** (computers on Wi-Fi), cinema mode, play, sound and full screen
- **Overview**: up next, progress and time left, next air date, cast and creators, gallery, videos, networks, keywords, IMDb/TMDB links
- **Episodes** opens right at your next episode; unwatched titles stay hidden (no spoilers)
- **Saga** tab for film series, with a trophy when it's complete

</td>
  </tr>
  <tr>
    <td valign="top">

### 📺 Tracking
- Episode-by-episode progress, hold-to-confirm ✓ for the next one
- Mark movies, seasons or whole series; rate titles
- History as a timeline, with editable dates
- Automatic logging from **Plex, Jellyfin and Emby** (webhooks), per user
- Import from Trakt, Simkl, Letterboxd or a Mediarium/Sofa export

</td>
    <td valign="top">

### 🍥 Anime done right
- Seasons as on **TheTVDB**, through your Sonarr (an anime-only Sonarr works too)
- Absolute numbers (#1180), specials and extras (EX / SP)
- TMDB episode groups and season order ↑↓
- Its own pill, Top 10 and lists — with what's airing **this season**

</td>
  </tr>
  <tr>
    <td valign="top">

### 🌎 In your language
- English and Spanish, with **Latin American Spanish** first for titles and texts
- Official trailers: the Latin American dub first, then one subtitled in Spanish, else the original (Spain's dub only for films from Spain)
- Optional YouTube search in official Latin channels when TMDB has no dub
- **Where to watch** in your country, with direct links (JustWatch)

</td>
    <td valign="top">

### 🗄️ Your server
- SQLite, a local image cache and automatic backups — no external database
- Your watchlist as an import list for **Sonarr** and **Radarr**
- Local accounts or **OIDC / SSO**
- Installs as an app on iPhone and Android; adjustable text size
- Light: few outside requests, results kept locally

</td>
  </tr>
</table>

## 🚀 Quick start (Docker)

Mediarium is built from this source code. You need Docker with Compose.

```bash
git clone https://github.com/Ares-JC/mediarium.git
cd mediarium
cp .env.example .env        # fill in the three required values (see Configuration)
docker compose up -d --build
```

Open `http://localhost:3000` and create the first account — **the first account is the administrator**.

Data (database, images, backups) lives in `/data` inside the container: keep the volume (or mount a folder there) so you don't lose it.

<details>
<summary><b>The included <code>docker-compose.yml</code></b></summary>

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
<summary><b>Moving your data from Sofa</b></summary>

Mediarium uses the same database layout as Sofa. With the Mediarium container stopped, copy `sqlite.db` from Sofa's data folder into Mediarium's and start it again. On startup Mediarium makes a backup and applies its own changes. Old backups (`sofa-*.db`) are still recognized.

</details>

## ⚙️ Configuration

| Variable                     | Required | What it's for                                                                 |
| ---------------------------- | :------: | ----------------------------------------------------------------------------- |
| `TMDB_API_READ_ACCESS_TOKEN` |    ✅    | TMDB data (posters, cast, recommendations). Use the *API Read Access Token*   |
| `BETTER_AUTH_SECRET`         |    ✅    | A long random key for sessions (`openssl rand -base64 32`)                    |
| `BETTER_AUTH_URL`            |    ✅    | The address you open Mediarium with (e.g. `http://192.168.1.10:7341`)         |
| `MDBLIST_API_KEY`            |          | Rotten Tomatoes and Metacritic scores (free key at mdblist.com; or set it in Settings). IMDb and AniList need nothing |
| `YOUTUBE_API_KEY`            |          | Latin dubbed trailers from YouTube when TMDB has none (or set it in Settings) |
| `TRUSTED_ORIGINS`            |          | Other addresses you sign in from (e.g. Tailscale), comma-separated            |
| `DATA_DIR`                   |          | Data folder. In Docker it's `/data`                                           |
| `IMAGE_CACHE_ENABLED`        |          | `false` to use TMDB images without storing them                               |
| `LOG_LEVEL`                  |          | `error`, `warn`, `info` or `debug`                                            |
| `OIDC_*`                     |          | Single sign-on (see `.env.example`)                                           |

The full list is in [`.env.example`](./.env.example). Language, country and the YouTube key can also be changed in **Settings → Metadata**.

Mediarium checks for updates in [this repository's releases](https://github.com/Ares-JC/mediarium/releases) (you can turn it off). It doesn't send statistics anywhere.

## 🔌 Integrations

| Service | What it does |
| --- | --- |
| **Plex** (Plex Pass) · **Jellyfin** (Webhook plugin) · **Emby** | Log what you finish watching. Each user connects their own account and picks which server users count |
| **Sonarr** | Orders seasons like TheTVDB, and exposes your series list as an import list |
| **Radarr** | Exposes your movie list as an import list |
| **YouTube** (optional key) | Finds the Latin American dub of a trailer in official channels |

## 🗺️ Roadmap

- [x] **Stage 1** · Make it our own: name, logo, licenses, documentation
- [x] **Stage 2** · Following & Discover by type, favorites, year in review, profile levels, full title pages
- [ ] Next: new-episode alerts, per-user region, custom lists
- [ ] **Stage 3** · Manga and manhwa (AniList or MangaDex)
- [ ] **Stage 4** · Books (Open Library or Hardcover), connected to BookOrbit
- [ ] **Stage 5** · Video games (IGDB)
- [ ] **Stage 6** · Android and iOS apps

Every version's changes are in the [CHANGELOG](CHANGELOG.md) (in Spanish).

## 🛠️ Development

```bash
bun install
cp .env.example .env
bun run dev
```

Before pushing: `bun run lint`, `bun run format:check`, `bun run check-types` and `bun run test`.

**Stack:** Bun · Hono · oRPC · Drizzle + SQLite · React 19 · TanStack Router & Query · Tailwind CSS v4 · LingUI.

## 📜 Credits and license

Mediarium started as a modified version of [Sofa](https://github.com/jakejarvis/sofa) by Jake Jarvis, released under the MIT license. Thanks to Jake and everyone who contributed to Sofa. Mediarium is not affiliated with or endorsed by Sofa or its author.

- Mediarium is released under the **GNU AGPL-3.0** license ([LICENSE](LICENSE)).
- Code inherited from Sofa keeps its MIT license ([LICENSE-SOFA-MIT](LICENSE-SOFA-MIT)); see [NOTICE](NOTICE).
- Sora font: The Sora Project Authors, SIL Open Font License 1.1.

This product uses the TMDB API but is not endorsed or certified by TMDB.

<a href="https://www.themoviedb.org/"><img alt="TMDB" src="https://www.themoviedb.org/assets/2/v4/logos/v2/blue_short-8e7b30f73a4020692ccca9c88bafe5dcb6f8a62a4c6bc55cd9ba82bb2cd95f6c.svg" height="16" /></a>
