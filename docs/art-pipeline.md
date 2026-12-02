# 美术接入管线（占位色块 → 正式资源）

> 目标：**换图不改布局、不改逻辑**。

## 0. 已有的美术资源怎么用

| 资源 | 位置 | 能不能直接用 | 怎么用 |
| :--- | :--- | :--- | :--- |
| 概念界面稿 ×7（1170×2532） | `apps/web/public/assets/aistudio/` | ⚠️ 整张不行，局部可以 | 已按坐标切出**首页插画**和**5 个道具按钮**（见下）；剩余部分用作还原基准/取色 |
| 标题背景 ×2 | `apps/web/src/assets/images/` | ✅ 可以 | 压到 ~150KB WebP 后当标题/选关背景 |
| Web 的 SVG 像素精灵 ×23 | `apps/web/src/components/PixelSprites.tsx` | ✅ 已接入 | 导出成矩形数据，Cocos 用 `Graphics` 绘制（见下） |

### 已切出的界面素材

```bash
pnpm slice:ui    # 输出到 apps/minigame-car/assets/resources/ui/
```

| 产物 | 来源 | 用途 |
| :--- | :--- | :--- |
| `hero_metro.jpg` | 地铁站插画（title_metro_station_pixel） | 首页大图（900×672） |
| `carriage_bg.png` | 新游戏内概念稿的空车厢 | 游戏内车厢背景（750×155），标题文字用运行时色板覆盖 |
| `prop_mute/swap/remove/shout/hint.png` | 游戏内底栏 5 个按钮 | 道具栏皮肤（185×190，圆角透明） |

切图脚本：[`scripts/slice-ui.py`](../scripts/slice-ui.py)。
按钮上烘焙的红色数字会被运行时的数量徽章盖住，所以数量能实时更新。

### 已接入的精灵

- 15 个职业 + 3 个特殊角色（插队 / 赖座 / 雨伞）+ 5 个目的地图标
- 共 202 个矩形，`SpriteData.ts` 约 9KB，**零纹理内存**
- 卡片上左边是角色、右上角是目的地图标，底部是状态文字

```bash
pnpm export:sprites   # 重新生成 SpriteData.ts（源仍是 PixelSprites.tsx）
```

**为什么用矩形而不是 PNG**：Cocos 导入图片默认会 trim 透明边、走纹理过滤，
像素小图容易错位/发虚；矩形数据按整数倍绘制，任何分辨率都清晰，还省一张图集。

**目前还缺**：UI 面板、按钮、车站牌、列车 —— 这些可以按概念稿切九宫格，或等美术出规范图。

> 卡片上的角色和目的地图标现在就是这套精灵（见 `docs/assets/sprites.png`）。
> 概念稿里的顶部栏、按钮、车体属于"整图烤死"的元素，需要按坐标切出来再九宫格化。

---

## 1. 尺寸规范（设计分辨率 750 × 1334）

| 元素 | 尺寸 | 说明 |
| :--- | :--- | :--- |
| 乘客卡（队列） | 150 × 80 | 圆角 10；左侧 44×44 目的地徽章 |
| 座位卡 | 104 × 88 | 圆角 10 |
| 队列热区 | 164 × 680 | 透明，仅用于点击 |
| 目的地徽章 | 44 × 44 | 5 种颜色 + 2 字短名 |
| 乘客头像 | 48 × 48 | 像素风 32×32 放大 1.5 倍也可 |
| 道具按钮 | 150 × 72 | 4 个 |
| 站点 chip | 118 × 46 | 最多 5 个 |
| 结算面板 | 620 × 600 | 半透明遮罩 + 面板 |

**像素风设置**：贴图 `Filter Mode = Point`、关闭 Mipmap、位置取整；缩放只用整数倍。

---

## 2. 图集

- 一张 2048×2048 覆盖：5 目的地徽章、15 职业头像、6 状态角标（VIP/冻结/背包/手拉手/插队/雨伞/赖座）、按钮、站点 chip。
- 内边距 2px，禁止旋转打包；导出 PNG（Cocos 可再压 WebP）。
- 预留一列纯色块，方便代码里用 `SpriteFrame` 换色。

---

## 3. 位图字体

- 中文常用 300–500 字 + 数字 + 符号（`0123456789/★☆×+-秒关票根`）。
- BMFont（`.fnt` + `.png`），字号 32px 基准，代码里缩放。
- 只保留实际出现的字：关卡名、UI 文案、提示语。**不要**把整个字库打进包。

---

## 4. 命名约定

```
p_<profession>_<state>.png      p_courier_normal, p_student_backpack
dest_<id>.png                   dest_park, dest_beach
icon_<status>.png               icon_vip, icon_frozen, icon_pair
ui_btn_<name>.png               ui_btn_primary, ui_btn_ghost
ui_chip_<dest>.png              ui_chip_park
seat_empty.png / seat_occupied.png
```

---

## 5. 代码替换点（只改 `GameView.ts`）

| 现在 | 换成 |
| :--- | :--- |
| `makeCard()` 里的 `Graphics` 圆角矩形 | `Sprite` + `SpriteFrame`（九宫格） |
| `applyCard()` 里画徽章 | `Sprite` + `dest_<id>` |
| `statusIcons()` 的文字角标 | 小图标 Node（`icon_*`） |
| `makeLabel()` 系统字体 | `Label` + `font = BitmapFont` |
| `makeButton()` 的 `Graphics` | 九宫格按钮 Sprite + 按下态 |

布局常量集中在文件顶部（`TOP_Y`、`SEAT_Y`、`LANE_TOP`、`CARD_W/H`…），**不要改这些值来适配美术**；
美术按上表尺寸出图即可。

---

## 6. 包体预算

| 项 | 预算 |
| :--- | :--- |
| 首屏图集 | 0.3–0.5MB |
| 位图字体 | 0.1–0.2MB |
| 片区背景（分包） | 每片 ≤ 1.5MB |
| 音频 | 0.1–0.2MB |
| **首包合计** | **2.1–3.0MB** |

---

## 7. 验收

- [ ] 真机上 44×44 徽章在 750 宽下清晰、不糊
- [ ] Point 过滤 + 整数坐标，无半像素毛边
- [ ] 图集打包后 DrawCall 明显下降（目标 ≤ 40）
- [ ] 替换后 `pnpm lint:minigame` 仍通过
- [ ] 中文位图字体无缺字（重点检查关卡名和提示语）
