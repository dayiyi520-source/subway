/**
 * Post-process the Cocos wechatgame build output:
 *   1. copy the open-data context (friend leaderboard) into the package
 *   2. register `openDataContext` in game.json
 *
 * `build/` is generated and must not be edited by hand, so this runs right
 * after each Cocos build. Idempotent: safe to run multiple times.
 */
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const outDir = path.join(root, 'apps/minigame-car/build/wechatgame');
const srcOdc = path.join(root, 'apps/minigame-car/openDataContext');

if (!fs.existsSync(outDir)) {
  console.warn(`[inject-wechat] build output not found: ${outDir}`);
  process.exit(0);
}

// 1. open-data context files
if (fs.existsSync(srcOdc)) {
  const destOdc = path.join(outDir, 'openDataContext');
  fs.mkdirSync(destOdc, { recursive: true });
  for (const file of fs.readdirSync(srcOdc)) {
    fs.copyFileSync(path.join(srcOdc, file), path.join(destOdc, file));
  }
  console.log('[inject-wechat] openDataContext copied');
}

// 2. game.json openDataContext field
const gameJsonPath = path.join(outDir, 'game.json');
if (fs.existsSync(gameJsonPath)) {
  const game = JSON.parse(fs.readFileSync(gameJsonPath, 'utf8'));
  if (game.openDataContext !== 'openDataContext') {
    game.openDataContext = 'openDataContext';
    fs.writeFileSync(gameJsonPath, JSON.stringify(game, null, 4));
    console.log('[inject-wechat] game.json openDataContext registered');
  }
}
