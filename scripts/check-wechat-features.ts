/**
 * Static wiring guard for the WeChat social features.
 *
 * Three independently-written files must agree on string contracts:
 *   - CloudScore publishes KV keys; openDataContext/index.js reads them
 *   - GameController builds share `mode` values; LaunchQuery parses them
 *   - the build script registers the open-data context in game.json
 *
 * A typo in any of these silently breaks the leaderboard or challenge entry at
 * runtime (there is no type system across the JS/TS boundary), so assert them
 * here. Usage: node --import tsx scripts/check-wechat-features.ts
 */
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const read = (rel: string): string => {
  const p = path.join(root, rel);
  if (!fs.existsSync(p)) {
    failures.push(`missing file: ${rel}`);
    return '';
  }
  return fs.readFileSync(p, 'utf8');
};

const failures: string[] = [];
const assert = (condition: boolean, message: string): void => {
  if (!condition) failures.push(message);
};

const cloud = read('apps/minigame-car/assets/scripts/game/CloudScore.ts');
const odc = read('apps/minigame-car/openDataContext/index.js');
const controller = read('apps/minigame-car/assets/scripts/game/GameController.ts');
const launch = read('apps/minigame-car/assets/scripts/game/LaunchQuery.ts');
const audio = read('apps/minigame-car/assets/scripts/game/AudioManager.ts');
const inject = read('scripts/inject-wechat-features.mjs');
const audioManager = read('apps/minigame-car/assets/scripts/game/AudioManager.ts');

// 1. Cloud KV keys must exist in the open-data context on both sides.
const KV_KEYS = [
  'total_stars',
  'unlocked_level',
  'endless_stops',
  'endless_delivered',
  'best_combo',
];
for (const key of KV_KEYS) {
  assert(cloud.includes(`'${key}'`), `CloudScore.ts is missing KV key ${key}`);
  assert(odc.includes(key), `openDataContext/index.js is missing KV key ${key}`);
}

// 2. Share mode strings must round-trip.
for (const mode of ['challenge', 'help']) {
  assert(controller.includes(`'${mode}'`), `GameController never builds share mode ${mode}`);
  assert(launch.includes(`'${mode}'`), `LaunchQuery never parses share mode ${mode}`);
}
assert(launch.includes('from=friend'), 'share query missing from=friend marker');

// 3. Haptics: both short + long APIs, and the four feedback combos exist.
assert(audio.includes('vibrateShort'), 'AudioManager missing vibrateShort');
assert(audio.includes('vibrateLong'), 'AudioManager missing vibrateLong');
for (const combo of ['feedbackBoard', 'feedbackAlight', 'feedbackDepart', 'feedbackFail']) {
  assert(audioManager.includes(combo), `AudioManager missing ${combo}`);
}

// 4. Build injects the open-data context and registers it in game.json.
assert(inject.includes('openDataContext'), 'inject script does not copy openDataContext');
assert(inject.includes('game.json'), 'inject script does not patch game.json');
assert(launch.includes('getLaunchOptionsSync'), 'LaunchQuery not reading cold-start options');
assert(controller.includes('readLaunchIntent'), 'GameController not consuming launch intent');
assert(controller.includes('onFriendIntent'), 'GameController not subscribing to warm-start intents');

if (failures.length > 0) {
  console.error('wechat features wiring FAILED:');
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log('wechat features wiring OK');
