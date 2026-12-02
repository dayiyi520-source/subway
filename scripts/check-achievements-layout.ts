/**
 * Layout guard for the achievements screen.
 *
 * The Cocos build has no CSS layout engine, so a mis-placed constant silently
 * stacks two panels on top of each other. This script asserts the vertical
 * stack of the achievements chrome never overlaps and that every box stays
 * inside the 750px design width.
 *
 * Usage: node --import tsx scripts/check-achievements-layout.ts
 */
import {
  achievementsLayout,
  findOverlaps,
  gapBetween,
  CONTENT_W,
  K,
} from '../apps/minigame-car/assets/scripts/game/AchievementsLayout';
import { CODEX_ENTRIES } from '../packages/core/src/data/achievements';

const DESIGN_W = 750;
const failures: string[] = [];

function assert(condition: boolean, message: string): void {
  if (!condition) failures.push(message);
}

/** Worst case safe-area inset (notch + WeChat capsule). */
for (const inset of [0, 46]) {
  const L = achievementsLayout(inset);

  // Siblings that must never overlap. `summary` wraps `summaryCards`, so it is
  // not part of the pairwise check.
  const siblings = [L.header, L.summaryCards, L.tabTrack, L.content];
  for (const [a, b] of findOverlaps(siblings)) {
    failures.push(`inset=${inset}: ${a} overlaps ${b}`);
  }

  assert(gapBetween(L.header, L.summaryCards) >= 0, `inset=${inset}: header overlaps stat cards`);
  assert(
    gapBetween(L.summaryCards, L.tabTrack) >= 0,
    `inset=${inset}: stat cards overlap the tab track`
  );
  assert(gapBetween(L.tabTrack, L.content) >= 0, `inset=${inset}: tab track overlaps content`);

  // Everything must stay on screen.
  assert(L.content.bottom <= -667 + 0.01, `inset=${inset}: content runs past the bottom edge`);
  assert(L.header.top <= 667 + 0.01, `inset=${inset}: header runs past the top edge`);
  assert(L.contentH > 400, `inset=${inset}: content area is too short (${L.contentH})`);

  // Stat card internals: label row / value row / sub row.
  const h = L.summaryCardH;
  const label: [number, number] = [h / 2 - 26, h / 2 - 6];
  const value: [number, number] = [-18, 24];
  const sub: [number, number] = [-h / 2 + 5, -h / 2 + 25];
  assert(label[0] > value[1], `inset=${inset}: stat label overlaps the value`);
  assert(value[0] > sub[1], `inset=${inset}: stat value overlaps the sub line`);

  // Horizontal fit.
  assert(CONTENT_W <= DESIGN_W, 'content column is wider than the design width');
  const statTotal = 3 * L.summaryCardW + 2 * 8 * K;
  assert(Math.abs(statTotal - CONTENT_W) < 0.5, `stat cards overflow the column (${statTotal})`);
  const tabTotal = 2 * L.tabW + 6 * K;
  assert(Math.abs(tabTotal - CONTENT_W) < 0.5, `tab buttons overflow the column (${tabTotal})`);
}

// The scroll area must be able to hold every codex card.
const L = achievementsLayout(0);
const codexCardH = 72 * K;
const codexCount = 20;
const codexHeight = codexCardH * codexCount + 10 * K * (codexCount - 1);
assert(
  codexHeight > L.contentH,
  `codex content (${codexHeight.toFixed(0)}) should exceed the viewport (${L.contentH.toFixed(
    0
  )}) so scrolling is required`
);

// --- codex card internals -------------------------------------------------
// Row 2 of a codex card holds the rank label and the unlock hint in two
// separate boxes. They used to overlap by 60px, so assert the geometry.
const RANK_W = 175;
const ROW_GAP = 8;
const PORTRAIT_W = 56 * K;
const textLeftOffset = 9 * K + PORTRAIT_W + 12 * K;
const textW = CONTENT_W - textLeftOffset - 10 * K;

assert(
  RANK_W + ROW_GAP <= textW,
  `rank label + hint do not fit the codex text column (${RANK_W + ROW_GAP} > ${textW.toFixed(0)})`
);

/** Rough text width: CJK glyphs are full width, latin about 0.55em. */
function textWidth(text: string, fontSize: number): number {
  let sum = 0;
  for (const ch of text) sum += ch.charCodeAt(0) > 255 ? fontSize : fontSize * 0.55;
  return sum;
}

const CODEX = CODEX_ENTRIES;
let widestRank = '';
let widestHint = '';
for (const entry of CODEX) {
  if (textWidth(entry.rankLabel, 10.5 * K) > textWidth(widestRank, 10.5 * K)) widestRank = entry.rankLabel;
  if (textWidth(entry.unlockHint, 10.5 * K) > textWidth(widestHint, 10.5 * K)) widestHint = entry.unlockHint;
}

const rankW = textWidth(widestRank, 10.5 * K);
assert(rankW <= RANK_W, `rank label "${widestRank}" overflows its box (${rankW.toFixed(0)} > ${RANK_W})`);
const hintW = textW - RANK_W - ROW_GAP;
const hintTextW = textWidth(widestHint, 10.5 * K);
assert(
  hintTextW <= hintW,
  `unlock hint "${widestHint}" overflows its box (${hintTextW.toFixed(0)} > ${hintW.toFixed(0)})`
);

// The hint must not spoil a level number any more.
for (const entry of CODEX) {
  assert(
    !/第\s*\d+\s*关/.test(entry.unlockHint),
    `unlock hint still leaks a level number: "${entry.unlockHint}"`
  );
}

if (failures.length > 0) {
  console.error('achievements layout FAILED:');
  for (const f of failures) console.error('  - ' + f);
  process.exit(1);
}

console.log('achievements layout OK');
console.log(
  `  header ${L.header.top.toFixed(0)}..${L.header.bottom.toFixed(0)}` +
    ` | stat cards ${L.summaryCards.top.toFixed(0)}..${L.summaryCards.bottom.toFixed(0)}` +
    ` | tabs ${L.tabTrack.top.toFixed(0)}..${L.tabTrack.bottom.toFixed(0)}` +
    ` | content ${L.content.top.toFixed(0)}..${L.content.bottom.toFixed(0)}` +
    ` (h=${L.contentH.toFixed(0)})`
);
