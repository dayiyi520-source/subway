# 下一站，别挤了！

微信小游戏 + Web 原型 + 共享规则内核的单仓库（方案 A）。

## 目录

```
apps/web/            Web 原型（React + Vite + Tailwind）
apps/minigame-car/       Cocos Creator 3.8.8 小游戏工程
packages/core/       规则内核（类型 / 120 关 / 求解器 / 状态机）
scripts/             跨端工具（同步 core、切图、精灵导出、音效）
docs/                设计、构建、发布、美术文档
```

- Web 通过 `apps/web/src/{types,data,utils}` 的 shim 引用 `packages/core`
- Cocos 通过 `pnpm sync:core` 把 `packages/core/src` **复制**进 `apps/minigame-car/assets/scripts/core`
- 美术生成：Web 的 SVG/概念稿 → `apps/minigame-car` 的 `SpriteData.ts` 与 `resources/ui`

## 常用命令

```bash
pnpm install

pnpm dev               # 启动 Web（apps/web）
pnpm build             # 构建 Web
pnpm lint              # Web tsc + Cocos tsc
pnpm test:core         # 内核 13 个测试

pnpm sync:core         # core -> Cocos assets
pnpm export:sprites    # Web SVG -> Cocos SpriteData
pnpm slice:ui          # 概念稿 -> Cocos UI 资源（需要 Pillow）
pnpm gen:sfx           # 生成音效 WAV
```

## 构建小游戏

Cocos 打开 `apps/minigame-car`，构建微信小游戏，产物在 `apps/minigame-car/build/wechatgame`。
微信开发者工具只导入这个构建目录，不要导入仓库根目录。

## 注意

- 改规则请改 `packages/core`，再 `pnpm sync:core`；不要直接改 `apps/minigame-car/assets/scripts/core`
- `apps/minigame-car/{library,temp,profiles,local,native,build}` 是生成物，已忽略
