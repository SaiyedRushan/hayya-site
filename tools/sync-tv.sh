#!/usr/bin/env bash
#
# Rebuilds tv/ from the TV app's store screenshots in the hayya-tv repo
# (samsung-tv/hayya-tv beside this one).
#
# The captures are 1920x1080. The #tv section shows one at up to ~960 CSS px,
# so 1600px wide is close to 2x without the weight of the full size. WebP only,
# like watch/: every browser the site supports reads it.
#
# Four screens come from store/appletv (the Apple TV app). The screensaver comes
# from store/screenshots (the Android TV capture), because the Apple TV set has
# none; the two apps draw it the same way. The Shows and films capture is left
# out on purpose: its posters show people, and Hayya's site shows no figures.
#
# Usage: tools/sync-tv.sh [path-to-hayya-tv-repo]
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TV_REPO="${1:-$ROOT/../samsung-tv/hayya-tv}"

command -v cwebp >/dev/null || { echo "cwebp not found (brew install webp)" >&2; exit 1; }
[ -d "$TV_REPO/store" ] || { echo "no TV store art at $TV_REPO/store" >&2; exit 1; }

OUT="$ROOT/tv"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
mkdir -p "$OUT"

# source path (under hayya-tv/store) -> site name, in tab order.
SCREENS="
appletv/1-home.png:home
appletv/2-quran.png:quran
appletv/3-prayer-times.png:prayer-times
appletv/4-adhkar.png:adhkar
screenshots/6-screensaver.jpg:screensaver
"

echo "tv <- $TV_REPO/store"
for pair in $SCREENS; do
  src="${pair%%:*}"; dst="${pair##*:}"
  sips -s format png --resampleWidth 1600 "$TV_REPO/store/$src" --out "$TMP/$dst.png" >/dev/null
  cwebp -quiet -q 82 "$TMP/$dst.png" -o "$OUT/$dst.webp"
  printf '  %-16s %4s KB\n' "$dst.webp" "$(( $(stat -f%z "$OUT/$dst.webp") / 1024 ))"
done
