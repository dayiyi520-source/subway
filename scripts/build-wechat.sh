#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
APPID="${WECHAT_APPID:-wx6ef46c382d5f20a4}"
COCOS="${COCOS_CREATOR:-/Applications/Cocos/Creator/3.8.8/CocosCreator.app/Contents/MacOS/CocosCreator}"

if [[ ! -x "$COCOS" ]]; then
  echo "Cocos Creator not found: $COCOS" >&2
  echo "Set COCOS_CREATOR=/path/to/CocosCreator" >&2
  exit 1
fi

echo "Building wechatgame with appid=$APPID"
set +e
"$COCOS" --project "$ROOT/apps/minigame-car" --build "platform=wechatgame;appid=$APPID;debug=false"
STATUS=$?
set -e

# Cocos 3.8 command-line build returns 36 on success.
if [[ $STATUS -ne 0 && $STATUS -ne 36 ]]; then
  echo "Build failed with exit code $STATUS" >&2
  exit "$STATUS"
fi

CONFIG="$ROOT/apps/minigame-car/build/wechatgame/project.config.json"
if [[ -f "$CONFIG" ]]; then
  node -e '
    const fs = require("fs");
    const [file, appid] = process.argv.slice(1);
    const json = JSON.parse(fs.readFileSync(file, "utf8"));
    json.appid = appid;
    fs.writeFileSync(file, JSON.stringify(json));
  ' "$CONFIG" "$APPID"
  echo "project.config.json appid -> $APPID"
fi

# Inject friend-leaderboard open-data context + game.json registration.
cd "$ROOT"
node scripts/inject-wechat-features.mjs

echo "Done: apps/minigame-car/build/wechatgame"
