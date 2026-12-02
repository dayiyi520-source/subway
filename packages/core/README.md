# @game/core — 平台无关的规则包

《下一站，别挤了！》的全部游戏规则都在这里，**不依赖 DOM、浏览器或微信 API**。
Web 原型、Cocos 小游戏、Node 测试共用同一份代码。

```
src/
  types.ts        数据模型（乘客、关卡、存档…）
  solver.ts       提示 / 自动清场 / 可行性搜索
  data/levels.ts  120 关（程序化生成，固定 seed，可复现）
  engine.ts       状态机：createGame / reduce / tick + 事件流
```

## 设计原则

- `reduce(state, action)` **不修改**入参，返回新快照。
- 引擎不产生副作用：音效、动画、广告、存档都由调用方根据 `events` 处理。
- 计时由外部驱动：`reduce(state, {type:'tick', dt})`。过场/动画期间不要 tick。
- 随机数走 `seed`（mulberry32），同一 seed 可完整复盘。

## 最小用法

```ts
import { createGame, reduce } from './src/engine';
import { createLevels } from './src/data/levels';

const level = createLevels().find((l) => l.id === 6)!;
let { state, events } = createGame(level, { seed: 123 });

const r = reduce(state, { type: 'board', lane: 0 });
state = r.state;
r.events.forEach((e) => {
  if (e.type === 'alighted') playDoorAnim();
  if (e.type === 'victory') showResult(e.stars);
});

// 每帧（或每秒）推进时间
state = reduce(state, { type: 'tick', dt: 1 / 60 }).state;
```

## 命令

```bash
node --import tsx --test packages/core/test/engine.test.ts   # 11 个用例
node --import tsx packages/core/examples/play.ts 45          # 无界面试玩
```

## 与 Web 原型的关系

`apps/web/src/types/game.ts`、`apps/web/src/data/levels.ts`、`apps/web/src/utils/solver.ts` 已经改成对这里的
`export *` 转发，所以 **关卡数据与求解器只有一份**。Web 的 `App.tsx` 仍保留自己的
状态逻辑（未改动），Cocos 端请一律使用本包的 `engine`。

> 已知差异：Web 的 `comboCount` 实际统计的是「全关累计消除数」，不是连消。
> `engine` 默认 `comboMode: 'chain'`（符合设计意图），需要对齐旧行为时传
> `comboMode: 'legacy'`。
