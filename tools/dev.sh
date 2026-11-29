#!/bin/sh
# Mac: local OwnTone in the background plus wormhole's web UI in the foreground.
# Ctrl+C stops both. An OwnTone already answering on OWNTONE_URL is used and left running.
set -eu

ROOT=$(cd "$(dirname "$0")/.." && pwd)
cd "$ROOT"
# shellcheck disable=SC1091
. config/local.env
OUT="$ROOT/.local/owntone/var/owntone.out"
OWNTONE_PID=""

up() {
    curl -s -o /dev/null --max-time 1 "$OWNTONE_URL/api/config"
}

stop() {
    trap - EXIT INT TERM
    if [ -n "$OWNTONE_PID" ] && kill -0 "$OWNTONE_PID" 2>/dev/null; then
        echo "stopping OwnTone"
        kill "$OWNTONE_PID"
        wait "$OWNTONE_PID" 2>/dev/null || true
    fi
}
trap stop EXIT
trap 'exit 130' INT TERM

if up; then
    echo "OwnTone already running at $OWNTONE_URL, using it"
else
    mkdir -p "$(dirname "$OUT")"
    tools/owntone-mac/run.sh >"$OUT" 2>&1 &
    OWNTONE_PID=$!
    printf "starting OwnTone"
    i=0
    until up; do
        if ! kill -0 "$OWNTONE_PID" 2>/dev/null; then
            echo; echo "OwnTone exited, see $OUT:" >&2; tail -5 "$OUT" >&2
            exit 1
        fi
        i=$((i + 1))
        if [ "$i" -ge 60 ]; then
            echo; echo "OwnTone not answering after 30 s, see $OUT" >&2
            exit 1
        fi
        printf "."
        sleep 0.5
    done
    echo " up at $OWNTONE_URL (output: $OUT)"
fi

WORMHOLE_ENV=config/local.env bin/wormhole web
