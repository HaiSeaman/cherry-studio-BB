# Cherry-Studio-BB v1.12.2 Release Notes

## 核心主题：桌面助手挂件顶栏精简 + 全仓审查修复

这一版**不新增依赖、不改数据库结构、不新增功能入口**，用户数据（聊天记录 / 助手 / 模型配置 / 知识库 / 便签 / 待办 / 闹钟 / 打卡 / 音乐曲库）**完全兼容**，覆盖安装即可。

本版做两件事：一是把桌面助手小弹窗顶栏里没实际作用的「最大化」和「打开主程序」两个按钮删掉，并把背后用不到的前后端代码一并清理；二是对挂件、音乐/FM、便签/待办、打卡、快捷助手、划词动作、截图服务做了一轮代码审查，修掉审查中发现的真实缺陷。

---

## 一、桌面助手挂件顶栏精简

### 以前的问题

桌面助手小弹窗顶栏右侧有 6 个按钮：最大化、置顶、锁定、打开主程序、最小化、关闭。其中：

- **最大化**：挂件本身是常驻桌面的小工具，各视图有自己的记忆尺寸，最大化后切视图还要强制还原，实际几乎没人用；
- **打开主程序**：只做一件事——唤起主窗口并跳到效率助手页；用户直接点主窗口或托盘就能做到，按钮却一直占着顶栏位置。

### 现在的做法

顶栏只保留真正有用的 4 个窗口按钮：**置顶 / 锁定 / 最小化 / 关闭**。

- 挂件界面 `src/renderer/src/widgets/music/MusicWidgetApp.tsx` 删除「最大化」「打开主程序」按钮，同时删除最大化状态、`syncMaximized`、`toggleMaximize` 以及 `ExternalLink` / `Maximize2` / `Minimize2` 图标引用；
- Preload `src/preload/index.ts` 删除 `window.api.musicWidget.toggleMaximize / isMaximized / openMain`；
- `packages/shared/IpcChannel.ts` 删除 `MusicWidget_ToggleMaximize` / `MusicWidget_IsMaximized` / `MusicWidget_OpenMain` 三个通道；
- 主进程 `src/main/ipc.ts` 删除对应 handler；
- `src/main/services/WindowService.ts` 删除 `WidgetWindowController.toggleMaximize()`、`toggleMusicWidgetMaximize()` 以及 `setSize()` 里的 `isMaximized()/unmaximize()` 守卫；
- 侧边栏 `src/renderer/src/components/app/Sidebar.tsx` 删除 `MusicWidget_OpenMain` 跳转监听与不再使用的 `IpcChannel` 引用；
- 挂件窗口 `maximizable` 改为 `false`；`windowStateKeeper` 增加 `maximize: false, fullScreen: false` —— 即使旧版本状态文件里记录过「最大化」，升级后也不会把已经没有还原按钮的窗口卡死在最大化。

### 效果与代价

- 顶栏更清爽，按钮更少更好点；挂件不再有「最大化后切视图被强行还原」的别扭行为。
- 打开主程序仍可通过主窗口、托盘菜单或桌面快捷方式完成，能力没有减少。
- 窗口位置与各视图尺寸记忆保持不变。

---

## 二、挂件窗口稳定性修复

- **加载中不再提前显示白窗**：`WidgetWindowController` 用 `ready` 标志（`ready-to-show` 置位、`closed` 复位）替代原来的 `shown` 判断；页面首帧没渲染完之前再次调用 `show()` 会交给内部回调，避免白窗闪烁。
- **打开瞬间不再闪「未连接主程序」**：`MusicWidgetApp` 的连接状态改为「等待 / 已连接 / 未连接」三态，等待首次快照期间不显示错误占位；未连接时每 2 秒自动重试一次快照请求，2 秒无应答才显示占位。这样开机自启时挂件比主窗口先加载完、或主窗口渲染进程重载后，挂件都能自动恢复连接，不用手动点「重试」。
- **主题拉取容错**：`widgets/music/main.tsx` 启动时主动拉取主题 token 增加 `.catch()`，开机 IPC 尚未注册完成时不再产生未处理的 Promise 拒绝；后续主窗口推送仍会正常补上主题。

---

## 三、快捷助手 / 划词动作：暂停真正生效

### 以前的问题

- 快捷助手（小弹窗）生成过程中按暂停 / Esc，只是界面停止转圈，后台请求仍在继续生成；
- 划词动作弹窗（通用动作 / 翻译）的暂停按钮同理——`ActionTranslate.tsx` 里甚至留着一行 `FIXME: It doesn't work because abort signal is not set.`。

根因是：暂停逻辑会调用 `abortCompletion(askId)`，但这两个窗口从未用 `addAbortController(askId, ...)` 注册过中止控制器，也没有把 `signal` 传给请求。

### 现在的做法

- **快捷助手**（`src/renderer/src/windows/mini/home/HomeWindow.tsx`）：发送消息时创建 `AbortController`，`addAbortController(userMessage.id, abortFn)` 注册，调用 `fetchChatCompletion` 时传入 `requestOptions: { signal: abortController.signal }`，在 `finally` 中 `removeAbortController` 清理。暂停 / Esc 现在会真正中断流式请求。
- **错误状态修正**：`ChunkType.ERROR` 分支现在无论是否已经创建消息块都会更新消息状态；非中止错误标记为 `AssistantMessageStatus.ERROR`（原实现误标为 `SUCCESS`），中止则保持 `PAUSED`。
- **划词动作弹窗**（`src/renderer/src/windows/selection/action/components/ActionUtils.ts`）：`processMessages` 同样创建并注册中止控制器、把 `requestOptions.signal` 传给 `fetchChatCompletion`、`finally` 清理；`ActionTranslate.tsx` 移除失效的 FIXME 注释。
- **回归测试**：`ActionUtils.test.ts` 新增「传入中止信号且可通过 askId 中止」用例。

---

## 四、音乐 / FM 播放修复

- **听电台时清空本地曲库不再把电台停掉**：`playerStore.stop()` 原先无条件调用 `engine.stop()`，在 FM 播放中点「清空播放列表」会直接把共享引擎停掉。现在只有引擎归属不是 `'fm'` 时才停止引擎，本地状态照常清空。
- **听电台时删除本地当前曲不再抢回引擎**：`onCurrentTrackDeleted()` 在引擎被 FM 占用时只清理本地状态（当前曲、随机历史、待落回标记），不会停止电台，也不会自动续播下一首本地曲把电台顶掉。
- **单曲循环 + 收藏夹待落回**：`onEnded()` 在 `pendingReturnToFavorites` 为真时不再原地重播非收藏曲，而是正常切回收藏池。
- **挂件 FM 兜底电台列表**：新增 `playerStore.setStationsIfEmpty()`；`widgetBridge` 收到 `snapshot:req` 时用「自定义电台 + Dexie 收藏电台」去重合并后兜底注入，主窗口从未打开过音乐页时，挂件 FM 的自动切台与连续失败计数也能正常工作。
- **回归测试**：`playerStore.test.ts` 新增 3 个用例（FM 播放中 stop 不打断电台、FM 播放中删除本地当前曲不抢回引擎、单曲循环+收藏待落回切回收藏池）；音乐模块测试 7 文件 / 70 用例全部通过。

---

## 五、便签 / 待办 / 打卡

- **便签跨窗口同步**：`NoteEditor.tsx` 新增同步 effect —— 同一条便签被其它窗口（桌面助手挂件）修改、且本地没有未落盘草稿（无待保存草稿、无定时器）时跟随外部内容，主窗口编辑器不再停留在陈旧文本。
- **陈旧草稿不再覆盖外部修改**：`onContentChange` 改为 `(noteId, content: string | null)`，`null` 表示已落盘/切走；防抖落盘完成与切签冲刷时通知父组件清空 `latestContentRef`，`NotesPanel.tsx` 在切换后也会清空，修复了「主窗口保存后、挂件又改了同一条便签、主窗口再切签把旧内容写回去」的覆盖问题。
- **待办快速连点竞态**：`TodoPanel.tsx` 与挂件 `NotesTodosView.tsx` 的 `toggleTodo` 改为在 `db.transaction('rw', db.hub_todos, ...)` 里读取最新记录再切换；快速连点同一行不会都基于旧状态算出相同结果，也不会重复计入活跃度。
- **打卡导入二次确认**：`HabitManage.tsx` 导入 JSON 前增加 `Modal.confirm` 确认弹窗（导入是整体替换现有习惯与打卡记录，不可撤销）。

---

## 六、其他修复

- **截图启动失败恢复快捷助手**：`ScreenshotService.startCapture()` 启动截图抛错时，如果之前临时隐藏了快捷助手窗口，会调用 `windowService.showMiniWindow()` 恢复，避免窗口停在不可见的最小化态。
- **导入顺序 lint 修复**：`src/renderer/src/config/models/__tests__/reasoning.test.ts` 按 `simple-import-sort` 自动修正导入顺序，`pnpm test:lint` 恢复 0 错误。

---

## 七、验证

- `pnpm typecheck`：`typecheck:node`、`typecheck:web`、`@cherrystudio/ai-core` 三路全部通过。
- `pnpm exec oxlint --deny-warnings`：全仓 1297 个文件，0 警告 0 错误。
- `pnpm test:lint`：eslint 0 错误（仅 6 条既有 `react-hooks/exhaustive-deps` 警告，与本次改动无关）。
- `pnpm test`：**260 个测试文件 / 3933 项通过 / 8 项跳过 / 0 失败**。
- 音乐模块专项：7 个测试文件 / 70 项通过（新增 3 个播放归属与收藏夹回归用例）。
- 打包：Windows x64 安装版与绿色版重新打包，产物文件名自带 `1.12.2` 版本号：
  - `Cherry-Studio-BB-1.12.2-x64-setup.exe`
  - `Cherry-Studio-BB-1.12.2-x64-portable.exe`

---

## 八、升级说明

- 直接覆盖安装即可，**无需卸载旧版，无需重新登录或重新配置模型**。
- 本版没有数据库结构变更，也没有新增 / 删除 npm 依赖。
- 行为变化：
  1. 桌面助手挂件顶栏只剩 **置顶 / 锁定 / 最小化 / 关闭** 四个按钮，最大化与打开主程序按钮已移除；
  2. 快捷助手与划词动作弹窗的「暂停」现在会真正中止后台生成；
  3. 便签跨窗口编辑、待办快速连点、FM 与本地音乐互相切换等场景更加稳定。

**完整变更记录**：[CHANGELOG.md](../CHANGELOG.md)
