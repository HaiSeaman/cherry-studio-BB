# Cherry-Studio-BB v1.12.1 Release Notes

## 核心主题：桌面助手精简 + FM 电台全量修复 + 全仓代码审查

这一版**不新增依赖、不改数据库结构、不新增功能入口**，用户数据（聊天记录 / 助手 / 模型配置 / 知识库 / 便签 / 待办 / 闹钟 / 打卡 / 音乐曲库）**完全兼容**，覆盖安装即可。

本版做三件事：把桌面助手里低使用率的天气 / 剪贴板两个 TAB 及其后端一并移除；把内置的 121 台 FM 电台逐台验证并修复失效源；完成一轮全仓代码审查，修复审查中发现的真实缺陷与冗余设计。

---

## 一、桌面助手挂件精简为四个视图

### 以前的问题

桌面助手挂件在 v1.11.5 扩到六个视图（天气 / 剪贴板 / 本地音乐 / FM 电台 / 便签 / 待办），但天气与剪贴板使用频率低，却带来持续开销：

- 剪贴板视图背后有一个主进程常驻服务 `ClipboardService`：应用启动即开始每 500ms 轮询系统剪贴板（不依赖挂件窗口开关），并维护历史 JSON / 缩略图 / 容量限制；
- 天气视图携带一套独立的天气接口、天气码映射、定位/搜索逻辑与页面代码；
- 两个视图贡献了约 780 行专属样式，以及 9 个 `Clipboard_*` IPC 通道、preload `clipboard` API 和相关类型；
- 挂件窗口本应尽量轻量，多余的视图与样式会增加挂件包体积和常驻渲染成本。

### 现在的做法

挂件顶栏收敛为四个高频视图：**本地音乐 / FM 电台 / 便签 / 待办**。

- 删除天气视图：`src/renderer/src/widgets/music/weather/`（`WeatherView.tsx`、`api.ts`、`weatherCodes.ts` 及 2 个测试文件），以及挂件中的天气延迟挂载、尺寸记忆、图标与样式；
- 删除剪贴板视图：`src/renderer/src/widgets/music/ClipboardView.tsx`；
- 删除剪贴板后端：`src/main/services/ClipboardService.ts`、`clipboardLogic.ts`、`clipboardSequence.ts` 及对应测试；`src/main/index.ts` 不再调用 `clipboardService.init()` / `stop()`；
- 删除剪贴板 IPC / Preload / 类型：`packages/shared/IpcChannel.ts` 的 9 个 `Clipboard_*` 通道与 `ClipboardItem` / `ClipboardLimits` 类型、`src/preload/index.ts` 的 `window.api.clipboard`；
- 清理挂件 `music.css` 中约 780 行天气 / 剪贴板样式；
- 兼容处理：旧版本 localStorage 里残留的 `weather` / `clipboard` 视图记忆视为无效，挂件首次打开自动回落到主窗口当前播放源（本地音乐 / FM 电台）。

### 效果与代价

- 主进程启动后不再常驻 500ms 剪贴板轮询；挂件窗口不再加载天气 / 剪贴板相关代码与样式，内存与 IPC 面更小。
- 系统剪贴板本身（复制 / 粘贴）不受影响，只是不再提供挂件内的剪贴板历史面板；旧版遗留的历史数据文件不再被读写，如需清理可手动删除应用数据目录下原剪贴板历史目录。
- 天气功能不再内置于挂件；需要查看天气可使用系统/浏览器等其他方式。

---

## 二、FM 电台 121 台全量修复

### 以前的问题

内置的「国内 / 国外 × 综合 / 音乐」四大板块共 121 台精选电台中，有相当一部分流地址已经失效、改版或不再支持浏览器直连（例如蜻蜓 FM 的旧直链、RTHK 旧域名、部分地方台/海外台源地址变更），表现为点击后一直连接失败、自动切台或显示「所有电台无法连接」。

### 现在的做法

对 `src/renderer/src/pages/music/services/stations.json` 的 121 台电台逐台验证并修复：

- **修复 31 个失效源**：更新为当前可用的直播地址；
- **替换 16 个无法修复的电台**：替换为同地区 / 同类型且验证可用的电台，保持板块数量与编排完整；
- **13 个蜻蜓 FM 电台切换为 HLS**：改用 `https://ls.qingting.fm/live/<id>.m3u8` 地址，经 hls.js 播放；
- 补充 / 更新中国之声等 CNR HLS 源、`asiafm.hk` 等海外源与部分镜像地址；
- 同步更新 `radioBoards.test.ts` 中 RTHK、新城等 HLS 流断言（改为修复后的 m3u8 地址）。

当前数据规模：

| 板块 | 电台数 | 其中 HLS 流 |
|---|---:|---:|
| 国内 · 综合（`domestic_news`） | 30 | 25 |
| 国内 · 音乐（`domestic_music`） | 31 | 14 |
| 国外 · 综合（`foreign_news`） | 30 | 8 |
| 国外 · 音乐（`foreign_music`） | 30 | 1 |
| **合计** | **121** | **48** |

### 验证情况

- 121 台流地址逐台连通性验证：119 台单次通过；2 个 qtfm MP3 源存在偶发响应慢（重试可通），其余均正常。
- `radioBoards.test.ts` 全部通过（板块不变量、HLS 判定、合并语义）。

---

## 三、全仓代码审查与缺陷修复

对桌面助手、音乐 / FM、便签 / 待办 / 闹钟、设置与主题链路做了系统审查，修复以下真实问题（均不改变数据结构）：

### 便签 / 闹钟

- **清空便签后快速离开会丢清空**：`NoteEditor` 卸载兜底原先判断 `textRef.current` 为真才写入，清空为 `""` 后 500ms 内切页 / 关闭会丢失清空操作 → 引入 `pendingSaveRef`，空内容同样落盘。
- **切换便签可能丢字 / 串写**：切签时立即冲刷上一条未落盘草稿；旧便签延迟保存不再回写覆盖新便签的最新内容引用；历史快照去重状态增加 `noteId` 维度，避免旧便签保存污染新便签的快照状态。
- **重启后自定义闹钟铃声失效 / 音量未恢复**：原先只有打开过便签页（挂载 `SoundPicker` / `AlarmPanel`）才解码自定义铃声和应用音量 → 应用级常驻 `AlarmEngineHost` 启动即恢复音量并预加载自定义声音缓存（幂等、防并发重复解码）。
- **重复选择同一音频导致选中失效**：`SoundPicker` 对已添加过的文件复用原 `id`，不再生成未入库的新 `id`。
- **试听中切换铃声不生效**：`alarmSounds.preview()` 会打断上一次试听并试听新铃声；真闹钟响铃中仍保持忽略。
- **被倒计时打断的闹钟恢复后丢失时间**：`RingingInfo` 透传 `timeText`，恢复响铃与通知正文不再缺时间。

### 音乐 / FM

- **清空曲库后自动重扫全部加回**：`LocalMusicPlayer` 清空播放列表时在同一事务内同时清空 `music_tracks` 与 `music_folders`，避免下次进入页面自动重扫把曲目重新加回；确认弹窗文案同步说明。
- **FM 搜索刷新可能覆盖用户新输入**：改用 `searchRefresh` 计数触发搜索 effect，替代「清空文本再回填」的临时写法。
- **FM 暂停后恢复超时未停止引擎**：`playerStore.fmToggle()` 暂停恢复的 10s 超时路径补上 `engine.pause()`，与首次播放超时路径一致；新增回归测试。
- **挂件 FM 视图误显播放中**：`FmRadioView` 播放态只看 FM 自身状态（`fm.status === 'playing'`），主窗口播本地音乐时不再误显示 FM 播放中。
- **挂件便签防抖竞态与监听器泄漏**：`NotesView` 仅在草稿仍为最新版本时清 `dirty` / `pendingDraft`；`visibilitychange` 监听器正确解绑；关闭前 `flushPendingDraft()` 成功后清理标记。
- **挂件进度条键盘 seek 不生效**：`LocalPlayerView` 补 `onKeyUp` 提交键盘方向键 / Home / End 等 seek。
- **挂件销毁后仍持续广播**：主进程在挂件窗口 `closed` 时向主窗口发送 `widget:closed`，`widgetBridge` 收到后停止 4/s 进度定时器，避免向已关闭窗口持续 IPC。
- **挂件待办热力图重复实现**：挂件 `TodosView` 改为复用主程序的 `hubHelpers.bumpActivity('todo')`。

### 设置 / 主题 / 冗余设计

- **设置页挂件开关状态陈旧**：挂件从自身关闭按钮或托盘关闭后，设置页开关停留在旧状态 → 窗口 `focus` / `visibilitychange` 时回查 `musicWidget.isVisible()`。
- **未使用的主题 token 字段**：移除主题 token 中从未被挂件消费的 `mode` 字段（`ThemeProvider` 与 `widgets/themeTokens.ts` 同步收窄），减少无效 IPC 载荷。
- **文档与依赖核对**：全仓源码可达性扫描无新增孤立文件；挂件 CSS 无未使用类名；未发现未引用的 npm 依赖；IPTV 下线残留仅保留必要的 Dexie 迁移清理。

---

## 四、验证

- `pnpm typecheck`：`typecheck:node`、`typecheck:web`、`@cherrystudio/ai-core` 三路全部通过。
- `pnpm exec oxlint --deny-warnings`：全仓 1297 个文件，0 警告 0 错误。
- `biome format`：本次修改文件全部通过格式检查。
- `pnpm test`：**260 个测试文件 / 3929 项通过 / 8 项跳过 / 0 失败**。
- 音乐模块专项：7 个测试文件 / 67 项通过（含新增 FM 暂停恢复超时回归测试）；音乐 + 便签 + 主题定向测试 12 个文件 / 103 项通过。
- 打包：Windows x64 安装版与绿色版重新打包，产物文件名自带 `1.12.1` 版本号：
  - `Cherry-Studio-BB-1.12.1-x64-setup.exe`
  - `Cherry-Studio-BB-1.12.1-x64-portable.exe`

---

## 五、升级说明

- 直接覆盖安装即可，**无需卸载旧版，无需重新登录或重新配置模型**。
- 本版没有数据库结构变更，也没有新增 / 删除 npm 依赖。
- 行为变化：
  1. 桌面助手挂件顶栏只剩 **本地音乐 / FM 电台 / 便签 / 待办** 四个图标，天气与剪贴板 TAB 已移除；
  2. 旧版挂件若停在天气 / 剪贴板视图，升级后首次打开会自动切到当前播放源（本地音乐或 FM）；
  3. FM 电台数据已全量修复，原先失效的电台可直接重新点击播放。

**完整变更记录**：[CHANGELOG.md](../CHANGELOG.md)
