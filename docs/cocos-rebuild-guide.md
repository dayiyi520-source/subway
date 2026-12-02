# 用 Cocos 重做：从 0 到「可玩切片」

> 目标：把现有的 Web 原型在 Cocos Creator 里重做成微信小游戏，**规则一次写成、三端复用**。
> 前提：`packages/core` 已经抽好并通过 11 个测试（见仓库根目录）。
> 本文按「今天就能照着做」的顺序写，每步都有验收标准。

---

## 0. 先决条件（装好就别再升级）

| 工具 | 版本 | 说明 |
| :--- | :--- | :--- |
| Cocos Dashboard + Creator | **3.8.x LTS**（固定一个 patch 版本，写进 README） | 3.8 对微信小游戏支持最成熟 |
| 微信开发者工具 | 稳定版 | 真机预览用 |
| 小游戏 AppID | 可先用测试号 | 构建时填 |
| Node.js | ≥ 20 | 跑 core 测试与同步脚本 |
| 微信基础库 | 2.1.0+ | 激励视频 `isEnded` 需要 |

**不要做的事**：不要用 web-view 套壳、不要试图在 Cocos 里跑 React、不要自研 UI 框架。

---

## 1. 目录结构（目标形态）

```
packages/core/                 # 纯 TS 规则包（今天已完成）
  src/types.ts                 # 数据模型
  src/solver.ts                # 提示 / 自动清场 / 可解性
  apps/web/src/data/levels.ts           # 120 关数据（唯一来源）
  src/engine.ts                # 状态机：createGame / reduce / tick
  test/engine.test.ts          # 11 个用例，含 120 关冒烟
  examples/play.ts             # 无界面试玩 demo

apps/minigame-car/                 # Cocos 工程（下一步创建）
  assets/
    scenes/                    # Title / LevelSelect / Game
    scripts/core/              # ← 由 sync 脚本写入，禁止手改
    scripts/game/              # GameController / Presenters / Views
    prefabs/                   # Passenger / Seat / Lane / PropButton
    textures/                  # 图集 + 位图字体
    audio/                     # 预渲染音效
  settings/                    # 构建配置（微信）
```

**为什么这样分**：Cocos 只能 import `assets/` 内的文件，所以 `core` 要「复制」进去；但**唯一真相仍在 `packages/core`**，改完跑一次同步脚本。

```bash
# 同步（可加进 package.json scripts）
node scripts/sync-core.mjs apps/minigame-car/assets/scripts/core
```

---

## 2. 创建 Cocos 工程（10 分钟）

> **先纠正一个常见误区**：空文件夹只是「存放位置」，不是 Cocos 工程。
> 工程里的 `assets/`、`settings/`、`package.json`、`tsconfig.json` 必须由 Dashboard 生成；
> 你手动建一个空目录再去「导入项目」，编辑器会提示不是合法工程。

1. 在终端或 Finder 里确认仓库下已有 `apps/` 目录（没有就 `mkdir -p apps`）。
2. Dashboard → **新建** → 模板 **Empty（2D）**。
3. **项目名称** 填 `minigame`；**存储路径** 选到 `.../下一站，别挤了！/apps`。
4. 点创建，Dashboard 会自动生成 `apps/minigame-car/`。
   - 部分版本没有「名称」栏，而是让你直接选工程目录：那就先在 Finder 里新建空文件夹
     `apps/minigame-car`，再在 Dashboard 里选中它。
   - **验收标准**：`apps/minigame-car/` 里出现 `assets/`、`settings/`、`package.json`、`tsconfig.json`。
5. **菜单栏 项目 → 项目设置 → 左侧「项目数据」**：
   - **设计宽度 = 750**、**设计高度 = 1334**
   - 勾选 **适配屏幕宽度**（英文 Fit Width），**不要**勾「适配屏幕高度」
   - 点「保存」（部分版本自动保存）

   > ⚠️ 3.8.8 的面板里这两个字段叫**「设计宽度 / 设计高度」**，官方文档里叫「设计分辨率」，
   > 是同一个配置。它**不在 Canvas 组件的属性里**，也不在「偏好设置」里。
   > 保存后 `settings/v2/packages/project.json` 会出现
   > `general.designResolution = { width: 750, height: 1334, fitWidth: true, fitHeight: false }`。
6. **项目设置 → 功能裁剪**：只保留 2D / UI / 音频 / 网络，关闭 3D、物理、粒子、视频。
7. 新建场景 `Playground.scene`，放一个 Canvas，保存（设计分辨率设好后新建的 Canvas 默认就是 750×1334）。

**验收**：能在浏览器预览出一个空白的 750×1334 竖屏。

---

## 3. 场景与节点树（Game 场景）

```
Canvas (750×1334)
└─ SafeArea                     ← Widget: 左右 0，上下随安全区
   ├─ TopBar
   │   ├─ TimerLabel            ← 位图字体
   │   ├─ GoalLabel
   │   └─ PauseButton
   ├─ RouteBar                  ← 5 个站点图标 + 进度
   ├─ Carriage
   │   └─ SeatRoot (Layout: 6 个 Seat 预制体)
   ├─ Platform
   │   ├─ Lane0..Lane3          ← 每列一个 Lane 预制体（含热区 + 队首 5 人）
   │   └─ SurgeBadge            ← 「潮汐 +N」
   ├─ PropsBar
   │   ├─ SwapButton / RemoveButton / ShoutButton / HintButton
   ├─ OverlayLayer              ← 教学弹窗 / 暂停 / 结算（半透明遮罩）
   └─ ToastLayer                ← 事件横幅
```

**预制体拆分**：`Passenger`（头像 + 目的地图标 + 状态角标）、`Seat`（空位/占用）、`Lane`（列背景 + 可点击热区）、`ResultPanel`。

**输入原则**：点击热区挂在 `Lane` 的 `UITransform` 上，用 `node.on(Node.EventType.TOUCH_END)`；不要每帧做命中检测。

---

## 4. 胶水层（已生成，直接挂载）

`assets/scripts/game/` 下已经有两个脚本：

| 文件 | 职责 |
| :--- | :--- |
| `GameController.ts` | 唯一调用 `reduce()` 的地方：tick、自动清场、事件分发、关卡流转 |
| `GameView.ts` | 程序化搭界面（占位色块）+ diff 渲染 + 补间动画 + 点击热区 + 结算面板 |
| `AudioManager.ts` | 音效预加载/播放 + 微信震动（Web 端自动降级） |
| `SpriteData.ts` | 从 Web 原型导出的像素精灵（矩形数据），`pnpm export:sprites` 重新生成 |
| `UiAssets.ts` | 加载概念稿切图（地铁站插画、道具按钮） |
| `HomeView.ts` | 首页：插画 + 继续/选关/每日 |
| `DailyView.ts` | 每日签到/任务浮层（独立于背景页） |

### 运行（约 5 分钟）

1. 资源管理器 → 右键 `assets` → **创建 → 场景**，命名 `Game`。
2. 层级管理器 → 右键场景根 → **创建 → UI 组件 → Canvas**（会自动带 Camera）。
3. 选中 `Canvas` → 属性检查器 → **添加组件 → 自定义脚本 → GameController**。
4. `Cmd+S` 保存场景 → 点顶部 **预览**。
5. 点每列队首上车；底部四个按钮试道具。

**验收**：先看到选关页（6 个片区 × 20 关）→ 点第 1 关进入 → 3–4 列队伍、6 个座位、顶部倒计时；
凑齐三人会消失并弹出「到站 xxx ×3」；通关后回到结算，票根与解锁进度自动保存。

### 三个设计约束（代码里已经遵守）

1. **视图不改状态**：只有 `GameController` 调 `reduce`。
2. **下车动画期间不 tick**：`busy` 锁 0.24 秒。
3. **不每帧重建节点**：`GameView` 用 `Map<passengerId, card>` 做 diff。

### 现在用的是占位美术

所有卡片都是 `Graphics` 画的圆角矩形 + `Label` 文字，先验证玩法。换真美术时只改 `GameView`：

- `makeCard()` 里把 `Graphics` 换成 `Sprite` + `SpriteFrame`
- `makeLabel()` 换成位图字体
- 布局常量集中在文件顶部

> 中文走系统字体。真机若出现方块字，把 `makeLabel()` 改成 `useSystemFont = false` 并指定项目内的 `.ttf`。

### 调试：直接从第 6 关开始

`SaveStore.ts` 里的 `DEFAULT_SAVE.unlocked` 改成 `6`（清掉本地存档后生效），
或者在选关页手动解锁到第 6 关再试。

### 改完先跑类型检查

```bash
pnpm lint:minigame     # tsc -p apps/minigame-car/tsconfig.check.json
```

---

## 5. 渲染层怎么写（diff 策略）

```ts
// 乘客节点池：id -> node
private nodes = new Map<string, Node>();

private syncLane(lane: Node, passengers: Passenger[], laneIdx: number) {
  const alive = new Set(passengers.map(p => p.id));

  // 1. 回收消失的
  for (const [id, node] of this.nodes) {
    if (!alive.has(id)) { node.removeFromParent(); this.nodes.delete(id); }
  }
  // 2. 新增 / 更新
  passengers.forEach((p, idx) => {
    let node = this.nodes.get(p.id);
    if (!node) {
      node = instantiate(this.passengerPrefab);
      lane.addChild(node);
      this.nodes.set(p.id, node);
    }
    node.setPosition(0, -idx * 92);
    node.getComponent(PassengerView)?.apply(p);  // 头像、目的地、冻结/雨伞角标
  });
}
```

- 座位区同理，但只按索引复用 6 个固定节点。
- 文本数字用**位图字体**（`Label` 每次换字都会重建纹理，低端机掉帧）。
- 像素风：贴图 `Filter Mode = Point`、关闭 Mipmap、位置取整（`Math.round`）。

---

## 6. 迁移对照表：App.tsx → core

| Web 原型（`apps/web/src/App.tsx`） | core 里的对应 | 备注 |
| :--- | :--- | :--- |
| `handleBoardFromLane` | `reduce({type:'board', lane})` | 含配对、背包、冻结、插队、潮汐 |
| `runTrioAlightCheck` | `resolveMatches`（内部） | 支持连锁消除 |
| `tryReplenishSurge` | `replenishSurge`（内部） | |
| 倒计时 `useEffect` | `reduce({type:'tick', dt})` | 由外部决定何时 tick |
| VIP 变站 `setInterval` | 同上（`tick` 内） | 确定性 RNG |
| `handleActivateProp('shout'/'hint')` | `reduce({type:'shout'/'hint'})` | |
| `handleSelectForSwap` | `reduce({type:'swap', from, to})` | |
| `handleSelectSeatToRemove` | `reduce({type:'removeSeat', seatIndex})` | |
| `handleTriggerFail` | `state.status === 'lost'` + `failed` 事件 | |
| 星级/票根 | `state.stars` / `state.ticketsEarned` + `victory` 事件 | |
| `autoClearSeq` | `getAutoClearPlan(state)` | 自己按 290ms 节流 |
| 音效 / 横幅 | `events` 映射 | 表现层职责 |
| 图鉴 / 成就 / 排行榜 | **不进 core** | 外层数据，后续接 |

> ⚠️ 发现一处需要你拍板的差异：Web 版的 `comboCount` 是**全关累计消除数**，不是连消。所以第 76 关之后，从第二次下车起每次都会拿 +3 秒，而不是只有连锁才加。core 默认使用 `comboMode: 'chain'`（真正的连消），如需与 Web 完全一致，传 `comboMode: 'legacy'`。

---

## 7. 输入、动画、音效（已完成）

- **输入锁**：下车动画期间 `busy`，忽略点击并暂停 tick。
- **点击反馈**：按钮按下缩到 0.96；卡片按 `id` 做位置补间（0.12s）。
- **下车动画**：`alighted` 事件带上 `seatIndices`，对应座位放大回弹 + 飘字「三人下车 / +2s」。
- **音效**：9 个 WAV 在 `assets/resources/audio/`，启动时用 `resources.load` 预加载，`AudioManager.play()` 播放。
  重新生成：`pnpm gen:sfx`（纯 Python 标准库，无需 ffmpeg）。
- **震动**：三人下车 `light`、胜负 `heavy`；Web 端自动忽略。

> WeChat 的 `InnerAudioContext` 支持 mp3/aac/m4a/wav。若某天发现 WAV 在低端安卓上延迟高，
> 用 ffmpeg 批量转成 64kbps mp3 即可（同名替换，代码不用改）。

---

## 8. 系统层：存档 / 选关 / 广告 / 埋点（已完成）

| 文件 | 职责 |
| :--- | :--- |
| `SaveStore.ts` | 存档：解锁关卡 / 星级 / 票根 / 静音 / VIP 保底计数，改动即落盘 |
| `Storage.ts` | 平台存储三级降级：`wx.getStorageSync` → `localStorage` → 内存 |
| `LevelSelectView.ts` | 6 个片区标签 + 4×5 关卡网格（星级、锁定、下一关高亮） |
| `AdService.ts` | 激励视频抽象：微信真实 SDK + 浏览器 Mock（自动降级） |
| `ShareService.ts` | 分享抽象：wx.shareAppMessage + 浏览器 Mock |
| `Analytics.ts` | `wx.reportAnalytics` + console 双写 |

### 流程

```
启动 → 选关（默认定位到已解锁片区）
     → 关卡
     → 通关：写档（解锁下一关 / 最高星级 / 票根）→ 结算（下一关 / 重玩 / 选关）
     → 失败：结算（看广告复活 +15s / 重玩 / 选关）
```

### 接真实广告前

1. 开通流量主（累计 UV > 500），次日生效。
2. MP 后台 → 流量主 → 新建「激励视频」广告位，拿到 `adUnitId`。
3. 填到 `AdService.ts` 顶部的 `AD_UNIT_ID`；留空时自动用 Mock，不会报错。
4. 审核要求：必须用户主动点击、看完（`isEnded`）才发奖——代码已按此实现。

### 埋点事件

`level_start` / `level_win` / `level_fail` / `revive_click` / `revive_cancel` / `revive_success`

小程序后台把事件名注册后，`wx.reportAnalytics` 才会真正上报；未注册时只打印 console。

---

## 9. 资源与包体

> 正式美术的尺寸、图集、命名与替换步骤见 [美术接入管线](art-pipeline.md)。

| 项 | 预算 | 做法 |
| :--- | :--- | :--- |
| 引擎 | 1.2–1.5MB | 功能裁剪后构建 |
| core + 业务代码 | 0.4–0.7MB | 压缩 |
| 首屏图集 | 0.3–0.5MB | 一张 2048 图集，WebP/PNG8 |
| 位图字体 | 0.1–0.2MB | 只保留常用 300 字 + 数字 |
| 音频 | 0.1–0.2MB | 16–32kbps mp3 |
| **首包合计** | **2.1–3.0MB** | 留 1MB 余量 |
| 分包 / CDN | ≤30MB | 6 个片区背景、皮肤、活动图 |

**立即省 3.5MB**：删掉 9 张没被引用的参考图；标题图 1MB → 150KB WebP。

---

## 10. 构建到微信小游戏

> 账号资质、构建选项、性能指标、审核自检见 [微信小游戏发布清单](wechat-release-checklist.md)。

1. Cocos → **项目 → 构建发布**，平台选 **微信小游戏**，填 AppID。
2. 勾选 `md5Cache`（缓存更新）、`远程服务器地址`（CDN 资源）。
3. 首包资源勾选「小游戏分包」策略：主包只放首屏 + core，片区资源进分包。
4. 构建后用**微信开发者工具**导入 `build/wechatgame`。
5. 真机预览：至少一台 iPhone + 一台低端安卓；看 `性能` 面板的 FPS / DrawCall / 内存。
6. 验收：冷启动 < 3 秒（4G）、中端机 60fps、低端机 ≥30fps、同屏 DrawCall ≤40。

---

## 11. 10 天切片计划（单人）

| 天 | 任务 | 验收 |
| :--- | :--- | :--- |
| D1 | 建工程、同步 core、空场景跑通 | 浏览器能打印 `createGame` 结果 |
| D2 | 渲染队列 + 车厢（静态数据） | 4 列 × 6 座和关卡一致 |
| D3 | 点击上车 + 位移动画 + 音效 | 连点不出错、有反馈 |
| D4 | 三人下车 + 结算面板 | 第 1–3 关可通 |
| D5 | 计时 + 失败 + 复活（Mock 广告） | 第 6 关完整闭环 |
| D6 | 标题页 / 选关 / 存档 | 退出重进进度还在 |
| D7 | 真机适配（安全区/胶囊/低端机） | iPhone + 安卓各跑 10 分钟不卡 |
| D8 | `AdService` 接口 + 埋点事件 | 控制台能看到漏斗 |
| D9 | 找 10 个人试玩，记录卡点 | 前 3 关无人卡住 |
| D10 | 出可玩包 + 录屏 | 能发给别人玩 |

---

## 12. 常见坑（都是会踩的）

1. **DOM 思维**：Cocos 没有 CSS，布局靠 `Widget` / `Layout` / 手动坐标。
2. **每帧全量 render**：节点增删在低端机上直接掉到 20fps。
3. **动态 `Label` 换字**：会重建纹理，用位图字体或缓存。
4. **`setTimeout` 驱动游戏**：切后台会停，改用 `update(dt)`。
5. **音频自动播放**：必须等用户第一次触摸。
6. **安全区**：顶部胶囊按钮区域不能放可点元素。
7. **事件不解绑**：场景切换后旧节点仍收事件，`onDestroy` 里 `off`。
8. **包体超限**：构建后看 `build/wechatgame` 体积，超 4MB 先删参考图。
9. **真机与模拟器不一致**：以真机为准，尤其低端安卓。
10. **审核**：先备案再提审，别等包做完。

---

## 13. 现在就能跑的三条命令

```bash
# 1) core 的 11 个测试（含 120 关冒烟）
node --import tsx --test packages/core/test/engine.test.ts

# 2) 无界面试玩（用游戏自带的提示算法打一关）
node --import tsx packages/core/examples/play.ts 45

# 3) 建好 Cocos 工程后，把 core 同步进去
node scripts/sync-core.mjs apps/minigame-car/assets/scripts/core

# 4) 可选：WAV -> MP3（需要 ffmpeg；会移动原文件，避免同名资源冲突）
bash scripts/convert-audio.sh
```

---

## 14. core 的 API 速查

```ts
createGame(level, { seed?, vipMissedStreak?, comboMode?, promoteVip? })
  -> { state, events }

reduce(state, action)
  action = {type:'board', lane}
         | {type:'swap', from:{lane,pos}, to:{lane,pos}}
         | {type:'removeSeat', seatIndex}
         | {type:'shout'} | {type:'hint'}
         | {type:'tick', dt}
         | {type:'revive', seconds?}
  -> { state, events }

getAutoClearPlan(state)   // number[] | null
canBoardLane(state, i)    // 置灰用
getVipWaitingCount(state) // 顶部提醒
getRemainingCount(state)  // 进度条
```

**事件清单**：`vipSpawned` / `boarded` / `rejected` / `alighted` / `thawed` / `cutterMoved` / `surgeArrived` / `detour` / `skipPhase` / `vipShifted` / `vipBoarded` / `bonus` / `propUsed` / `victory` / `failed`。

表现层只需要写一个 `switch(event.type)`，把所有音效、横幅、动画挂上去。
