# apps/ — 原生运行时工程

这里放 Cocos Creator 工程（微信小游戏）。**目录由 Cocos Dashboard 生成，不要手搓。**

## 创建步骤（macOS）

1. 确认本目录存在（`apps/`）。
2. 打开 Cocos Dashboard → **新建** → 模板选 **Empty（2D）**。
3. **项目名称** 填 `minigame`。
4. **存储路径 / 位置** 选到本目录：
   `.../下一站，别挤了！/apps`
5. 点创建 → Dashboard 会自动生成 `apps/minigame-car/`。

> Dashboard 各版本 UI 略有差异：有的版本要你先选一个文件夹当工程根目录。
> **判断标准**：创建完成后 `apps/minigame-car/` 下必须有 `assets/`、`settings/`、`package.json`、`tsconfig.json`。
> 只有空文件夹 ≠ Cocos 工程，编辑器无法打开。

## 建好之后

```bash
# 把平台无关的规则包复制进 Cocos 的 assets
node scripts/sync-core.mjs apps/minigame-car/assets/scripts/core
```

详见 [Cocos 重建指南](../docs/cocos-rebuild-guide.md)。

## 不要提交的东西

`library/`、`temp/`、`local/`、`profiles/`、`native/`、`build/` 都是生成物，已在根 `.gitignore` 里忽略。

## 运行当前的垂直切片

脚本已经写好（`assets/scripts/game/`），只需要在编辑器里挂一次：

1. 资源管理器 → 右键 `assets` → **创建 → 场景**，命名 `Game`
2. 层级管理器 → 右键场景根 → **创建 → UI 组件 → Canvas**
3. 选中 `Canvas` → 属性检查器 → **添加组件 → 自定义脚本 → GameController**
4. `Cmd + S` 保存，点顶部 **预览**

当前是占位美术（色块 + 文字），先验证玩法闭环；换图只改 `GameView.ts`。

启动后进入**首页**（地铁站插画 + 继续/选关/每日），再进入选关页：
6 个片区 × 20 关，已解锁关卡可点，通关自动解锁下一关并落盘。
失败页有「看广告 +15 秒」（Web/未配置广告位时走 Mock）。

音效在 `assets/resources/audio/`（9 个 WAV，共约 100KB），启动自动加载。
重新生成：`python3 scripts/generate-sfx.py`。

角色/目的地图标来自 Web 原型的 SVG 精灵（`SpriteData.ts`），
重新导出：`pnpm export:sprites`。

首页插画和道具栏按钮是从概念稿切出来的：`pnpm slice:ui`
（输出到 `assets/resources/ui/`，运行时用 `UiAssets` 加载）。

当前结果页有 3 个按钮：重玩 / 选关 / 票根×2（广告）或好友助力（分享）；
失败页主按钮是看广告复活 +15 秒。

首页/选关页的「每日」按钮打开的是**独立浮层**（不会切换背景页）：
签到状态 + 3 个日常任务进度（通关 3 次 / 1 次三星 / 看 1 次广告）。

游戏内车厢背景来自新概念稿切图（`carriage_bg.png`），座位卡覆盖在车窗上。

类型检查：

```bash
pnpm lint:minigame
```

更新规则后记得重新同步：

```bash
node scripts/sync-core.mjs apps/minigame-car/assets/scripts/core
```


## 已实现的功能入口

- 首页「末班车模式」：无尽环线，每波 60 秒（第 11 波起 30 秒），清波 +15 票根，失败结算最佳站点/送达/连消
- 首页「成就」：勋章（6 片区 + 连消 + 末班车）与图鉴（20 个角色，遇到即解锁）
- 游戏内道具栏：挤一挤 / 请下车 / 司机喊话 / 提示（静音在暂停菜单里）
