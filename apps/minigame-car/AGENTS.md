# Agent 约束（小游戏 UI）

这个目录是 Cocos Creator 3.8.8 工程。UI 用 **TypeScript 代码绘制**，不是 prefab 拖拽。

## 可以改

- `assets/scripts/game/*.ts`：`GameView` / `HomeView` / `LevelSelectView` / `AchievementsView` / `DailyView`
- `assets/resources/ui/*`：切图资源
- 只改布局、颜色、字号、间距、文案；不要改游戏规则

## 禁止

- 不要改 `assets/scripts/core/**`（`packages/core` 的自动复制品，会被 `pnpm sync:core` 覆盖）
- 不要改 `library/`、`temp/`、`profiles/`、`build/`
- 不要重命名/移动已有 `.ts` 文件（Cocos 用 `.meta` UUID 引用，会断）
- 不要直接改 `packages/core` 或 `apps/web`（那是另一套实现）

## 完成后

```bash
pnpm lint:minigame
```

类型检查必须通过；视觉需要人工在 Cocos 里预览确认。
