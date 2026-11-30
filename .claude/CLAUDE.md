# wormhole — project guide for Claude

Turntable → UPnP renderer → PCM pipe → OwnTone → HomePods, controlled from a web UI.
Runs on the Mac for development and on a headless Debian 13 VM (TrueNAS CORE) as the server.
The plan and phase order are in [STRATEGY.md](STRATEGY.md); read the relevant phase before
working on it. Test outcomes go in [../RESULTS.md](../RESULTS.md).

## Working rules

- Verify before asserting: Debian package names, OwnTone config keys and API endpoints come
  from the docs, the packages or the tools, never from memory.
- Test on the Mac first; the server is for what can only be tested there.
- There is **no SSH access** to the server. The user installs from GitHub (`server/README.md`)
  and updates from the web UI. Anything that must run on the server goes into
  `server/install.sh` (root, re-runnable) or the app itself, with exact console steps for the
  user.
- Log every test in `RESULTS.md` (template at the top): date, device, versions, command,
  observed result. On failure, record the exact error before changing anything; change one
  thing at a time.
- Features postponed by the user go into `BACKLOG.md` (why, approach, files touched).
- No pip dependencies without the user's agreement.
- Commit only when asked. Pushing to GitHub is what the server updates from: only when asked.
- The user writes in English and is in Europe/Zurich.

## File structure

| Path | Runs on | Put here |
|---|---|---|
| `src/wormhole/` | Mac + server | All code that runs on the server. |
| `src/wormhole/__main__.py` | Mac + server | CLI: one subcommand per feature (`web`, `feed`, `owntone`, `update`, …). |
| `src/wormhole/covers.py` | Mac + server | Album search + cover download, interchangeable sources (`COVER_SOURCES`: MusicBrainz/Cover Art Archive, iTunes); a new source = one class in `SOURCES`. |
| `src/wormhole/config.py` | Mac + server | `KEY=VALUE` env loader; env vars override; relative paths → repo root. |
| `src/wormhole/feed.py` | Mac + server | Input → ffmpeg → relay into OwnTone's pipe; starts OwnTone on first audio; input format (codec, lossless) from ffmpeg's log; `FeedControl` (shared by web UI and renderer). |
| `src/wormhole/httpserver.py` | Mac + server | Small HTTP server: `Router` (`PUT /api/outputs/{id}`), `StaticFiles` (ETag, no path escape), JSON errors. |
| `src/wormhole/owntone.py` | Mac + server | OwnTone JSON API client; `wormhole owntone outputs/select/status/…`. |
| `src/wormhole/owntoneconf.py` | Mac + server | Renders `config/owntone.conf.in` (`wormhole owntone-config`). |
| `src/wormhole/pipemeta.py` | Mac + server | Mid-stream "now playing" through OwnTone's `<pipe>.metadata` FIFO (Shairport XML items; needs `pipe_autostart = true`). Title and artist only: covers go by path via the JSON API (piped pictures crashed OwnTone). |
| `src/wormhole/records.py` | Mac + server | Record library in `RECORDS_DIR` (outside the checkout): SQLite `records.db` + `covers/` + `airplay/` (600 px copies for OwnTone, made with ffmpeg: it re-encodes bigger ones badly). |
| `src/wormhole/renderer.py` | Mac + server | Own UPnP MediaRenderer (SSDP, AVTransport, RC, CM, GENA); Play → shared feed; live rename (new UDN). |
| `src/wormhole/settings.py` | Mac + server | Settings changed in the web UI (renderer name, hidden speakers), JSON in `SETTINGS_FILE`; wins over the env file. |
| `src/wormhole/update.py` | Mac + server | git-based updates: check / fast-forward / rollback (`wormhole update`, web UI). |
| `src/wormhole/web.py` | Mac + server | `wormhole web`: the JSON API (`routes()`), serves `frontend/`; starts/renames the renderer; re-execs itself after updates. |
| `ui/` | Mac | Web UI sources (React + TypeScript, Vite): `index.html`, `src/` (`main.tsx`, `App.tsx` with the tabs, `api.ts` (`call`, `get`), `types.ts` (API shapes), `hooks.ts` (polling, volume sliders), `app-context.ts` (`refresh`, `flash`), `style.css`, `components/` one per part: `Player`, `Speakers`, `Records`, `RecordDialogs`, `Settings`, `Software`, `controls`, `icons`), `public/` (copied as is: `manifest.webmanifest`, `favicon.ico`, `icons/` with the masters `wormhole-dark.svg` / `wormhole-light.svg` and the files rendered from them: favicons, Home Screen, renderer icons, `now-playing.jpg`), `fingerprint.ts`. `node_modules/` git-ignored. |
| `src/wormhole/frontend/` | browser | The built UI (`make ui`), committed and served as it is: `index.html`, `assets/app.js`, `assets/app.css`, the files from `ui/public/`, `build.json` (source fingerprint). Never edit by hand. |
| `bin/wormhole` | Mac + server | POSIX sh launcher; sets `PYTHONPATH`; config `$WORMHOLE_ENV` → `/etc/wormhole/wormhole.env` → `config/local.env`. |
| `config/local.env` | Mac | Mac settings. |
| `config/owntone.conf.in` | both | OwnTone config template (HomePod User-Agent fix, pipe settings, local audio off). |
| `server/install.sh` | server | Root, re-runnable: apt + OwnTone .deb (pinned), users, pipe, configs, systemd. |
| `server/wormhole.service` | server | systemd unit (`@REPO@` filled in by install.sh). |
| `server/wormhole.env.example` | server | Settings; copied once to `/etc/wormhole/wormhole.env`. Same keys as `config/local.env`. |
| `server/README.md` | — | VM setup guide, update steps, OwnTone notes. |
| `tools/` | Mac | Test stand-ins. Never on the server. Usage in `tools/README.md`. |
| `tools/fake_turntable/` | Mac | T2 W stand-in: `fake_turntable.py` (live MP3/FLAC stream + UPnP control) + `frontend/` (its web UI). |
| `tools/media/` | Mac | Test audio for the fake turntable (audio files git-ignored). |
| `tools/dev.sh` | Mac | `make dev`: local OwnTone in the background + `wormhole web`; Ctrl+C stops both. |
| `tools/make_icons.py` | Mac | Renders all icons and the AirPlay artwork from the two SVG masters in `ui/public/icons/` with `sips` (re-run after changing a master, then `make ui`). |
| `tools/owntone-mac/` | Mac | Build (`build.sh`) and `run.sh` for OwnTone 29.4 on the Mac. |
| `.local/` | Mac | Git-ignored build output + runtime data (`.local/owntone/`: binary, db, log, pipe). |
| `tests/` | Mac | `unittest` tests, `test_*.py`. |
| `BACKLOG.md` | — | Features decided for later: why, agreed approach, what it touches. |
| `RESULTS.md` | Mac | Test log. Git-ignored: it holds device names, IDs and LAN addresses. |
| `results/` | Mac | Raw logs referenced from `RESULTS.md` (git-ignored). |
| `.claude/` | — | `CLAUDE.md` (this file, auto-loaded), `STRATEGY.md`; `settings.local.json` git-ignored. |

On the server: code in `/opt/wormhole` (git clone owned by user `wormhole`), settings in
`/etc/wormhole/wormhole.env`, OwnTone config `/etc/owntone.conf` (rendered), pipe
`/var/lib/wormhole/library/turntable` (+ `turntable.metadata`), record library
`/var/lib/wormhole/records`, services `owntone` + `wormhole` (systemd).
Changes under `server/` or to `config/owntone.conf.in` need `install.sh` re-run by the user;
the update panel detects and says so. A re-run adds keys that are new in
`server/wormhole.env.example` to `/etc/wormhole/wormhole.env` (existing values stay).

When adding a directory or a new kind of file, update this table and the README layout table.

## Code style

### Python (`src/`, `tools/`, `tests/`)
- Python **3.9+**, **standard library only** (server: Debian 13 has 3.13; Mac 3.14). No
  `match`, no `X | Y` type unions at runtime.
- Type hints on function signatures, using `typing` (`Dict`, `Optional`, `List`) for 3.9.
- No hard-coded hosts, ports, paths or device names: read them from `config.load()`; add new
  keys to **both** `config/local.env` and `server/wormhole.env.example` (a test checks this).
  Settings are `UPPER_SNAKE`.
- Small modules with one job; a module per feature under `src/wormhole/`, wired up as a CLI
  subcommand in `__main__.py`. Commands return an exit code (`int`).
- Logging via `logging`, level from `LOG_LEVEL`; `print` only for CLI output meant for the user.
- Long-running services must handle SIGTERM/Ctrl+C cleanly (stop playback, close pipes).
- Docstrings: a one-line module docstring stating purpose; comments explain *why*, not *what*.
- 4-space indent, double quotes, lines ≤ 100 chars, f-strings.
- `tools/fake_turntable/fake_turntable.py` stays standalone (no import from `src/`).
- No HTML, CSS or JavaScript inside Python files: it goes into a `frontend/` directory.
- HTTP endpoints are declared in `web.routes()`; a route handler returns data (sent as JSON),
  `None` (`{"ok": true}`) or a `Response`, and raises `ValueError` / `HTTPError` for errors.

### Frontend (`ui/`)
- React + TypeScript (strict), built with Vite on the Mac: `make ui` writes
  `src/wormhole/frontend/`, which is committed with the sources (the server has no Node and no
  internet guarantee; it serves the build as it is, offline on the LAN). A test fails when
  `ui/` changed without a rebuild (`build.json` fingerprint). No CDN; npm packages only with
  the user's agreement, versions pinned (`--save-exact`, `package-lock.json`).
- One component file per part of the page in `ui/src/components/`. The page has four tabs
  in a bar at the bottom: Player (the default: cover as large as the screen allows, record or
  source, play/pause/stop, master volume), Speakers, Records, Settings; anything else goes in
  the Settings tab. `App` polls `/api/state` and passes
  it down; actions call `refresh()` / `flash()` from `useApp()`.
- API calls only through `call()` / `get()` in `api.ts`, typed with `types.ts`; every
  `/api/...` path used must exist in `web.routes()` (a test checks `ui/src`).
- Styles in `style.css` with class names, no inline `style=` (exception: CSS variables such as
  the slider's `--fill`). Never `dangerouslySetInnerHTML`.
- 2-space indent, double quotes, semicolons, lines ≤ 100 chars. `make ui` runs `tsc` first.
- `tools/fake_turntable/frontend/` stays plain HTML, CSS and JavaScript (no build).
- Phone first (Home Screen app on iPhone): touch targets ≥ 44 px, inputs ≥ 16 px font (else
  iOS zooms), safe-area insets, light and dark palette; check at 390 px and at desktop width.
- Soft, warm greys (charcoal in dark mode), so the album covers carry the colour: no page
  header; cards, buttons and the tab bar are raised (`--raise`, `--sh-out`), the selected
  tab, inputs, tracks and switched-off speakers are pressed in (`--well`, `--sh-in`). Colours
  and shadows only through the tokens in `:root`. The only UI colour is berry (#d4145a
  to #a60a45): `--switch` on toggle switches and `--primary` on primary buttons (`class
  "primary"`: the one next best click of a form or panel, e.g. Save, Search, Update now; a
  list of actions stays plain; disabled, a primary button looks plain); `--err` for errors.

### Shell (`bin/`, `server/`, `scripts/`, `tools/owntone-mac/`)
- POSIX `#!/bin/sh`: must run with Debian's `dash` and macOS `sh`. No bashisms (`[[ ]]`,
  arrays, `echo -e`).
- `set -eu` in scripts that change things; quote all variables.
- `server/install.sh` targets Debian 13 (GNU userland) and must stay re-runnable.

### Tests
- `unittest`, run with `make test`. Every new module in `src/wormhole/` gets a test file.
- Tests must not need the network, ffmpeg or real devices (local git repos are fine);
  hardware checks are manual and go in `RESULTS.md`.

### Git
- Branch `main`. Short imperative subject line, body explains why.
- Never commit logs, captures, audio files, `.local/` or `RESULTS.md`. Committed files use
  neutral examples ("Kitchen HomePod", `192.0.2.x`), never real device names, IDs or LAN
  addresses from the user's network.

## Commands

```bash
make test | make run ARGS="info"
make turntable [TT_ARGS="--list"] | make web | make feed INPUT=…
make owntone-build | make owntone-run | make dev   # dev = OwnTone + web together
make ui | make ui-dev   # build the web UI (commit the result) | live reload on :5173
bin/wormhole owntone outputs | select NAME... [--volume N] | status | stop | pin NAME PIN
bin/wormhole update check | apply | rollback
bin/wormhole records list | search ALBUM [--artist A] [--source itunes]
bin/wormhole owntone-config --user U --data-dir D --logfile L [--dir EXTRA] [-o FILE]
```
