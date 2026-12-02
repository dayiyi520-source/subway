/**
 * Layout maths for the achievements screen.
 *
 * Deliberately free of any engine import so the numbers can be unit tested
 * (see scripts/check-achievements-layout.ts). The values are the Web
 * prototype's (apps/web/src/components/AchievementsView.tsx) multiplied by
 * k = 750/420 so the Cocos screen keeps the exact same proportions as the
 * 420px Web stage instead of an eyeballed second layout.
 */

export const K = 750 / 420;
export const CONTENT_W = 706;
export const CONTENT_LEFT = -CONTENT_W / 2;

export interface Block {
  name: string;
  top: number;
  bottom: number;
}

export interface AchievementsLayout {
  header: Block;
  summary: Block;
  summaryCards: Block;
  tabTrack: Block;
  content: Block;
  summaryCardW: number;
  summaryCardH: number;
  tabTrackH: number;
  tabW: number;
  contentH: number;
}

/**
 * Vertical stack of the fixed chrome, measured from the top of the 1334px
 * design canvas. `inset` is the safe-area nudge for notches / the WeChat
 * capsule.
 */
export function achievementsLayout(inset = 0): AchievementsLayout {
  const top = 667 - inset;

  // Web: header px-3 py-2.5 -> 28px tall row inside a 48px bar.
  const headerH = 48 * K;
  const header: Block = { name: 'header', top, bottom: top - headerH };

  // Web: summary section px-3 pt-3 pb-2.
  const summaryTop = header.bottom;
  const summaryCardW = (CONTENT_W - 2 * 8 * K) / 3;
  const summaryCardH = 74 * K;
  const sectionH = 12 * K + summaryCardH + 8 * K;
  const summary: Block = { name: 'summary', top: summaryTop, bottom: summaryTop - sectionH };

  // The three stat cards sit inside the summary section, 12px below its top.
  const cardTop = summaryTop - 12 * K;
  const summaryCards: Block = {
    name: 'summaryCards',
    top: cardTop,
    bottom: cardTop - summaryCardH,
  };

  // Web: segmented control mt-2.5 grid-cols-2 gap-1.5 p-1.
  const trackTop = summaryCards.bottom - 10 * K;
  const tabTrackH = 38 * K + 8;
  const tabTrack: Block = { name: 'tabTrack', top: trackTop, bottom: trackTop - tabTrackH };
  const tabW = (CONTENT_W - 6 * K) / 2;

  // Web: content flex-1 overflow-y-auto p-3.
  const contentTop = tabTrack.bottom - 12 * K;
  const content: Block = { name: 'content', top: contentTop, bottom: -667 };

  return {
    header,
    summary,
    summaryCards,
    tabTrack,
    content,
    summaryCardW,
    summaryCardH,
    tabTrackH,
    tabW,
    contentH: contentTop + 667,
  };
}

/** Pairs of blocks whose vertical spans intersect. */
export function findOverlaps(blocks: Block[]): Array<[string, string]> {
  const overlaps: Array<[string, string]> = [];
  for (let i = 0; i < blocks.length; i++) {
    for (let j = i + 1; j < blocks.length; j++) {
      const a = blocks[i];
      const b = blocks[j];
      const intersect = a.top > b.bottom && b.top > a.bottom;
      if (intersect) overlaps.push([a.name, b.name]);
    }
  }
  return overlaps;
}

/** Vertical gap between two blocks (positive = free space between them). */
export function gapBetween(upper: Block, lower: Block): number {
  return upper.bottom - lower.top;
}
