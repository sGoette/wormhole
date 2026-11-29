# Mac-only test tools

Never installed on the server.

## dev.sh

`make dev` starts the local OwnTone (`owntone-mac/run.sh`) in the background, waits until its
API answers, then runs `wormhole web` in the foreground. Ctrl+C stops both. OwnTone's console
output goes to `.local/owntone/var/owntone.out` (its log stays in `owntone.log`). If an OwnTone
already answers on `OWNTONE_URL`, it is used and left running.

## fake_turntable/

Stand-in for the Pro-Ject T2 W (STRATEGY.md §2). Standard library only; needs `ffmpeg`.

```bash
make turntable                                     # web UI: http://localhost:8765 (also iPhone)
make turntable TT_ARGS="--list"                    # every UPnP device, "AVTransport: yes/no"
make turntable TT_ARGS='--renderer Kitchen --source record.flac --format flac'
make turntable TT_ARGS='--renderer Kitchen --stop'
```

- **Sources:** a 440 Hz test tone, every audio file in [media/](media/), or a path via `--source`.
- **Stream:** ffmpeg loops the file at real-time speed and encodes it to MP3 (320k, no Xing/ID3
  header) or FLAC (16-bit). 44.1 kHz stereo, no `Content-Length`, no range support, HTTP/1.0 close-
  delimited — a live stream like the turntable's. URL: `/live/<source>/stream.<mp3|flac>`.
  Each renderer connection gets its own ffmpeg, so a FLAC stream always starts with its header.
- **Web UI:** pick the speaker, source and format; Play / Pause / Stop. Shows the renderer's
  transport state (`GetTransportInfo`), which renderer connections are pulling the stream, and an
  event log with the exact UPnP errors — copy those into `RESULTS.md`.
- **Ctrl+C** (or SIGTERM) sends Stop to the active renderer before exiting.
- **Troubleshooting a renderer that rejects the stream:** try `--no-didl` (empty metadata),
  the other `--format`, and `-v` for HTTP request logging.

Not verified yet: the real T2 W's stream parameters and HTTP headers (STRATEGY.md §5.4).
The values above are reasonable defaults, to be compared once the device is here.

## make_icons.py

Renders every icon from the two masters `ui/public/icons/wormhole-dark.svg` and
`wormhole-light.svg` with macOS's `sips`: favicons (light/dark PNG + `favicon.ico`), the Home
Screen and manifest icons, the UPnP renderer icons (48/120/256) and the 2160x2160
`now-playing.jpg` that OwnTone shows on AirPlay screens. Re-run after changing a master:
`python3 tools/make_icons.py`, then `make ui` (the build copies `ui/public/` into
`src/wormhole/frontend/`).
