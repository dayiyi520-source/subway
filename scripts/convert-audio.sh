#!/usr/bin/env bash
# Convert the generated WAV SFX to 64kbps MP3 (smaller payload for WeChat).
#
# Cocos / WeChat both support WAV; only run this if low-end Android shows
# audio latency or you need to save a few dozen KB.
#
# Originals are moved to apps/minigame-car/audio-src/ so that:
#   - the resources bundle only contains ONE format per clip
#   - `resources.load('audio/xxx')` stays unambiguous
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SRC="$ROOT/apps/minigame-car/assets/resources/audio"
BACKUP="$ROOT/apps/minigame-car/audio-src"

if ! command -v ffmpeg >/dev/null 2>&1; then
  echo "ffmpeg not found. Install it first:  brew install ffmpeg" >&2
  exit 1
fi

mkdir -p "$BACKUP"
shopt -s nullglob
files=("$SRC"/*.wav)
if [ ${#files[@]} -eq 0 ]; then
  echo "No .wav files in $SRC"
  exit 0
fi

for f in "${files[@]}"; do
  out="${f%.wav}.mp3"
  ffmpeg -hide_banner -loglevel error -y -i "$f" -codec:a libmp3lame -b:a 64k "$out"
  mv "$f" "$BACKUP/$(basename "$f")"
  echo "converted $(basename "$f") -> $(basename "$out")"
done

echo "Done. Originals are in $BACKUP"
