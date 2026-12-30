# Changelog

本项目所有值得记录的变更都会记录在该文件中。

格式基于 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，
并遵循 [语义化版本](https://semver.org/lang/zh-CN/)。

## [1.13.0] - 2026-12-30

### 核心主题：移除语音输入 / 快捷短语 / 打卡三大模块 + 全仓 P0 稳定性与安全修复 + 生图 / 生视频排版优化

> ⚠️ **升级前重要提醒（破坏性数据变更）**：本版数据库（Dexie）从 **v17 升级至 v18**，将永久删除 `quick_phrases`（快捷短语）、`habits`（打卡习惯）与 `habit_records`（打卡记录）三张表；`redux-persist` 从 **v5 升级至 v6**，移除 `habits` 侧边栏入口与工具栏里的 `quick_phrases`。升级后上述三项历史数据不可恢复，如需保留请先在旧版中手动导出/备份。`AutomationService`（自动化任务）改为默认拒绝模式（未配置输出目录或关联文件目录时拒绝访问本地路径），升级后若老任务无配置需补设目录。

本版汇总了三类变更（改动规模：**140 个文件，+836 / -10,776 行**，其中删除 64 个文件、修改 76 个文件）：
1. 完整下线 **语音输入模型 / 快捷短语 / 打卡** 三个不再使用的模块，并卸载原生依赖 `koffi`、`uiohook-napi`；
2. 修复生图、生视频、文件回收、流式输出、知识库重建、闹钟队列与主进程安全方面的 P0 隐患；
3. 补齐生图与生视频界面的排版对齐、键盘交互与无障碍细节。

---

#### 一、下线三个功能模块（含依赖与数据库清理）

- **语音输入模型（`voiceInput`）**：
  - 删除 `src/main/services/voiceInput/`、`ConfigManagerVoiceInput.test.ts`、`packages/shared/config/voiceInput.ts`（含测试）、`src/renderer/public/voiceCapture.worklet.js`、`useVoiceInput.ts`（含测试）、`ModelSettings/voiceInputFields.ts` 与 `VoiceInputSettingsPopup.tsx`（含测试）。
  - 清理 `ModelSettings.tsx`、`App.tsx`、`InputbarCore.tsx`、`utils/input.ts`（移除 `resolveTextareaAutoSize`）、`src/main/ipc.ts`、`ConfigManager.ts`、`ShortcutService.ts`、`src/preload/index.ts`、`IpcChannel.ts`、`shared/config/constant.ts` / `types.ts`、`store/shortcuts.ts`（移除 `selectVoiceInputEnabled`）、`i18n/label.ts`。
  - 卸载依赖：`pnpm remove koffi uiohook-napi`（移除 3 个包）；同步清理 `electron-builder.yml`（移除 `koffi`/`@koromix` 的 `asarUnpack`）、`pnpm-workspace.yaml`（移除 `uiohook-napi`）与 `scripts/before-pack.js`（移除 `copyKoffiNativeBinding`）；`mergeDefaultShortcuts` 新增 `if (!def) continue` 自动清理已移除的快捷键。
- **快捷短语（全局设置 / 输入栏工具 / 数据库表）**：
  - 删除 `QuickPhraseSettings.tsx`、`QuickPhraseService.ts`、`quickPhrasesTool.tsx`、`QuickPhrasesButton.tsx`。
  - 清理 `SettingsPage.tsx`、`Inputbar/tools/index.ts`、`store/inputTools.ts`、`types/chat.ts`、`QuickPanel/types.ts`、`NavigateTool.tsx`。
  - **跨模块保护**：保留 `src/renderer/src/types/index.ts` 中的 `QuickPhrase` TS 类型接口及 `Assistant.regularPhrases` / `AssistantRegularPromptsSettings.tsx`（助手常用提示词仍在复用，不受影响）。
  - `store/migrate.ts` 自动剔除旧存档 `inputTools.toolOrder` 里的 `quick_phrases`。
- **打卡（Habit Tracker）**：
  - 整目录删除 `src/renderer/src/pages/habits/`（21 个文件）。
  - 清理 `Router.tsx`（移除 `/habits`）、`Sidebar.tsx`、`SidebarIconsManager.tsx`、`config/sidebar.ts`（默认侧边栏收敛为 `assistants / minapp / notes / knowledge` 4 个入口）、`types/index.ts`（`SidebarIcon` 同步收窄）。
- **数据迁移**：
  - `src/renderer/src/databases/index.ts`：新增 **Dexie v18**，显式置 `null` 删除 `quick_phrases`、`habits`、`habit_records` 三张表（移除不再使用的 `Table` 类型导入）。
  - `src/renderer/src/store/index.ts`：`redux-persist` `version` **5 → 6**，将 `habits` 加入 `DEPRECATED_SIDEBAR_ICONS` 并停止在迁移中补回。

#### 二、生图与生视频模块修复与排版对齐

- **灵感生图（`paint`）**：
  - `paintSlice.ts` 与 `PaintInputbar.tsx` / `PaintContent.tsx`：重生成参数从 `modelId` 改为 `modelUniqId`（`getModelUniqId(model)`，含服务商维度），防止多服务商同名模型串用。
  - `PaintInputbar.tsx`：优化提示词期间禁用按钮；非 Gemini 模型切换自定义比例时自动将 `resolutionTier` 由 `'auto'` 切至 `'1K'` 并提示；支持 `Enter` 直接提交（排除 `Shift+Enter` 与中文输入法组字）；按钮行允许换行 `flex-wrap: wrap`；预览关闭按钮改为语义化 `<button type="button">`。
  - `PaintContent.tsx`：操作按钮改为 `<button type="button">`，补 `:focus-within` 可见与 `focus-visible` 焦点轮廓。
  - `PaintHistoryList.tsx`：统计与缩略图仅采纳 `SUCCESS` 图片块，缩略图倒序查找最后一张非空图片。
  - `fetchPaintGeneration.ts` & `AiProvider.ts` & `types/index.ts`：`onChunkReceived` 支持 `Promise` 并 `await`；Gemini 图生图分支透传 `imageSize` 与 `personGeneration`。
  - `paintService.ts`：`enhancePrompt(prompt, mode: 'image' | 'video' = 'image')` 支持视频专属模板 `VIDEO_ENHANCE_PROMPT`（新增于 `config/paint.ts`），正确处理非累积 `TEXT_DELTA`（`model.supported_text_delta !== false`），更新前检查块存在性而非空 `catch {}`。
  - `ImageBlock.tsx`：`PAUSED` 状态渲染「已停止生成」提示而非空白；多图容器改为 `display: flex; flex-wrap: wrap; gap: 12px;`。
- **视频生成（`video`）**：
  - `store/runtime.ts` & `VideoWorkspace.tsx`：将 `isGenerating` 由组件局部 state 上收至 Redux 瞬态字段 `state.runtime.videoGenerating`，切路由/重挂载不丢生成状态锁。
  - `VideoInputbar.tsx`：接入 `enhancePrompt(content, 'video')`；内容区包裹 `<InputArea>`（`max-width: 900px; margin: 0 auto`）居中对齐；按钮行 `flex-wrap: wrap` + `ActionButtonRight`（`margin-left: auto`）替代脆弱的 `button:last-child`；关闭按钮补 `aria-label`。
  - `VideoContent.tsx`：播放器约束为 `width: auto; max-width: min(640px, 100%); max-height: min(520px, 56vh);`（竖屏视频不再撑满整屏）；操作按钮语义化并补键盘焦点样式。
  - `fetchVideoGeneration.ts`：收紧阿里云域名白名单（替换宽松 `host.includes('aliyuncs.com')`，改为精确 `DASHSCOPE_HOSTS` 或 `.maas.aliyuncs.com`）。
  - `videoService.ts` & `arkVideo.ts` / `dashscopeVideo.ts` / `tencentHunyuanVideo.ts`：`onStatus` 仅在 `status === PENDING` 时更新 `progressText` 并合并 `existing.metadata`；轮询记录 `currentState` 避免状态每 3 秒在 `running`/`queued` 间闪烁；`arkVideo` 与 `dashscopeVideo` 仅在 `isAbortError(error)` 时才向远端发送取消/删除请求。

#### 三、文件回收、流式对话、知识库、闹钟与界面修复

- **文件引用去重与清理**：`FileManager.ts` 新增 `extractBlockFileIds`（块内 `Set` 去重，避免 `block.file` 与 `metadata.generatedFiles[0]` 双重扣减，覆盖 `IMAGE`、`FILE` 与 `VIDEO` 的 `metadata.fileId`）与 `deleteFileIds`；`useTopic.ts`、`HomeWindow.tsx`、`DexieMessageDataSource.ts`、`messageThunk.ts` 统一复用。
- **话题与消息一致性**：`DexieMessageDataSource.fetchMessages` 不再自动创建幽灵空话题；`deleteBlocks` 改为先删 DB 行再删物理文件。`messageThunk.ts` 补充 `await callbacks.onError?.(error)`，`resendMessageThunk` 与 `regenerateAssistantResponseThunk` 在重置/清理前先 `abortCompletion` + `await waitForTopicQueue`，提及与原模型集合改按 `getModelUniqId` 索引，重发删除+更新包进同一 Dexie 事务。
- **流式回调串行化**：`StreamProcessingService.ts` 通过 `pendingQueue` 串行执行异步分块回调；`StreamProcessorCallbacks` 回调返回类型放宽为 `void | Promise<void>`（修复 25 条 `oxlint` `await-thenable` 告警）。
- **知识库重建不丢旧数据**：`KnowledgeService.rebuildBase` 不再提前清空整库 `kb_chunks`，改为单个文件向量化成功后在事务内原子替换该文件切块（`bulkAdd` 失败回退 `add`）；单文件失败时保留旧切块。
- **闹钟队列防吞并**：`schedule.ts` 的 `alarmKey` 支持可选 `id`（兼容旧 key 判定）；`alarmScheduler.ts` 中倒计时（`fromTimer: true`）响铃期间到达的闹钟自动标记 `resume: true`，关掉倒计时后不再被吞掉。
- **其他界面与配置**：`MessageVideo.tsx` 改用 `block.metadata?.video?.path ?? block.filePath` 修复缺元数据崩溃；`ThinkingBlock.tsx` 增加 `userToggledRef`（尊重用户手动折叠/展开）、改为墙上时钟 + 250ms tick 消除计时漂移，并将 `< 1000` 钳制修正为 `< 100`；`store/index.ts` 将 `devTools` 收紧为 `import.meta.env.DEV`。

#### 四、Electron 主进程安全与稳定性加固

- **`AutomationService.ts`**：`resolveAllowedPath` 在无授权根目录时改为默认拒绝（fail-closed）；`captureAuthorizedRoots` 拒绝盘符根目录与用户主目录 `os.homedir()`；禁止写入后缀新增 `.sh`、`.py`、`.command`；禁止目录新增 `~/.ssh` 与 `~/Library/LaunchAgents`；拦截 Windows 尾部点号及 NTFS 备用数据流 `:`。
- **`FileStorage.ts`**：`renameDir` 使用 `path.basename(newName)` 并拒绝空值/`.`/`..` 防目录穿越；`downloadFile` 仅在无扩展名时按 MIME 补后缀（避免 `clip.mp4.mp4`），等待写流 `'close'` 完成后再 `stat()`，出错时销毁写流并删除半成品文件。
- **`BackupManager.ts`**：归档写流补充 `output.on('error', reject)`；遇到指向 `sourceRootRealPath` 外部的符号链接改为跳过并记录警告（防止敏感文件被打包上传至 WebDAV / S3）。
- **`src/main/index.ts` & `src/main/ipc.ts`**：`sanitizeWebviewPreferences` 强制 `webSecurity = true` 与 `allowRunningInsecureContent = false`；小程序 `persist:webview` 使用独立最小权限白名单 `ALLOWED_WEBVIEW_PERMISSIONS`（仅放行 `fullscreen`、`clipboard-sanitized-write`、`notifications`）；`before-quit` 检查 `event.defaultPrevented`（配合 `ipc.ts` 使用 `prependListener` 防退出取消时误毁划词/截图服务）；`will-quit` 使用单次 `event.preventDefault()` 真正等待 `mcpService.cleanup()` 完成后再 `logger.finish()` 与 `app.quit()`。

#### 五、验证

- `pnpm exec oxlint --deny-warnings`（全部 53 个改动文件）：**0 警告 0 错误**。
- `pnpm typecheck`（`node` / `web` / `@cherrystudio/ai-core` 三路）：**全部通过**。
- 分组测试套件（共 **233 个测试文件 / 3,655 项通过 / 8 项跳过 / 0 失败**）：
  - `scripts`：1 文件 / 4 通过
  - `main`：27 文件 / 328 通过 / 8 跳过
  - `renderer`：187 文件 / 2,884 通过
  - `aiCore`：13 文件 / 366 通过
  - `shared`：5 文件 / 73 通过
  - `streamCallback.integration.test.ts`：10 / 10 通过
- 打包产物：`Cherry-Studio-BB-1.13.0-x64-setup.exe` 与 `Cherry-Studio-BB-1.13.0-x64-portable.exe`。

---

## [1.12.2] - 2026-12-25

### 核心主题：桌面助手挂件顶栏精简 + 全仓审查修复（暂停真中止 / 便签跨窗口同步 / 音乐播放归属）

**不新增依赖、不改数据库结构、不新增功能入口，用户数据完全兼容。** 本版删除桌面助手挂件顶栏无用的「最大化」与「打开主程序」两个按钮并清理对应前后端死代码，随后对挂件、音乐/FM、便签/待办、打卡、快捷助手、划词动作与截图服务做了一轮审查修复。

---

#### 一、桌面助手挂件顶栏精简

- **删除两个按钮**：`MusicWidgetApp.tsx` 顶栏移除「最大化」与「打开主程序」按钮，同时删除最大化状态、`syncMaximized`、`toggleMaximize` 以及 `ExternalLink` / `Maximize2` / `Minimize2` 图标引用。
- **前后端死代码清理**：`src/preload/index.ts` 删除 `musicWidget.toggleMaximize / isMaximized / openMain`；`packages/shared/IpcChannel.ts` 删除 `MusicWidget_ToggleMaximize` / `MusicWidget_IsMaximized` / `MusicWidget_OpenMain`；`src/main/ipc.ts` 删除对应 handler；`src/main/services/WindowService.ts` 删除 `WidgetWindowController.toggleMaximize()`、`toggleMusicWidgetMaximize()` 及 `setSize()` 里的 `isMaximized()/unmaximize()` 守卫；`src/renderer/src/components/app/Sidebar.tsx` 删除 `MusicWidget_OpenMain` 跳转监听与 `IpcChannel` 引用。
- **窗口能力同步收紧**：挂件窗口 `maximizable` 改为 `false`；`windowStateKeeper` 增加 `maximize: false, fullScreen: false`，避免旧版本保存的最大化状态把已无还原按钮的挂件卡死在最大化。
- **文档同步**：`README.md` 窗口控制说明与 `docs/wiki/03-主进程模块.md` 同步更新。

#### 二、挂件窗口稳定性

- **未就绪不再提前显示**：`WidgetWindowController` 用 `ready` 标志（`ready-to-show` 置位、`closed` 复位）替代原 `shown` 判断，加载期间重复 `show()` 交给首帧回调，避免白窗闪烁。
- **未连接不再闪错误占位**：`MusicWidgetApp` 连接态改为 `boolean | null`（`null`=等待首次快照，不显示「未连接主程序」）；未连接时每 2 秒自动重试 `snapshot:req`，2 秒无应答才显示占位，覆盖开机自启挂件先于主窗口就绪与主窗口渲染进程重载场景。
- **主题拉取容错**：`widgets/music/main.tsx` 的 `themeTokens.pullCached()` 补 `.catch()`，避免开机 IPC 尚未注册时的未处理拒绝。

#### 三、快捷助手 / 划词动作：暂停真正中止请求

- **快捷助手**：`windows/mini/home/HomeWindow.tsx` 发送消息时创建 `AbortController` 并通过 `addAbortController(userMessage.id, abortFn)` 注册，`fetchChatCompletion` 传入 `requestOptions: { signal }`，`finally` 里 `removeAbortController` 清理；暂停 / Esc 触发的 `abortCompletion(currentAskId.current)` 现在能真正中断流式请求。
- **错误状态修正**：`ChunkType.ERROR` 分支改为无论是否存在块都更新消息状态，非中止错误标为 `AssistantMessageStatus.ERROR`（原实现误标 `SUCCESS`），中止保持 `PAUSED`。
- **划词动作弹窗**：`windows/selection/action/components/ActionUtils.ts` 的 `processMessages` 同样注册中止控制器并向 `fetchChatCompletion` 传 `requestOptions.signal`，`finally` 清理；`ActionTranslate.tsx` 移除失效的 FIXME 注释。`ActionUtils.test.ts` 新增「传入中止信号且可通过 askId 中止」回归用例。

#### 四、音乐 / FM 播放修复

- **清空/删除本地曲目不打断电台**：`playerStore.stop()` 仅在引擎归属不是 `'fm'` 时调用 `engine.stop()`；`onCurrentTrackDeleted()` 在引擎被 FM 占用时只清理本地状态（当前曲、随机历史、待落回标记），不停止引擎也不自动续播本地曲。
- **单曲循环 + 收藏夹待落回**：`onEnded()` 在 `pendingReturnToFavorites` 为真时不再原地重播非收藏曲，正常切回收藏池。
- **挂件 FM 兜底电台列表**：新增 `playerStore.setStationsIfEmpty()`；`widgetBridge` 在 `snapshot:req` 时用「自定义电台 + Dexie 收藏电台」去重合并兜底注入，主窗口从未打开音乐页时自动切台与连续失败计数也能工作。
- **回归测试**：`playerStore.test.ts` 新增 3 个用例（FM 播放中 stop 不打断电台、FM 播放中删除本地当前曲不抢回引擎、单曲循环+收藏待落回切回收藏池），音乐模块测试 7 文件 / 70 用例全部通过。

#### 五、便签 / 待办 / 打卡

- **便签跨窗口同步**：`NoteEditor.tsx` 新增同步 effect——同一便签被其它窗口（桌面助手挂件）修改且本地无未落盘草稿（无 pendingSave 且无定时器）时跟随外部内容，避免主窗口编辑器显示陈旧文本。
- **陈旧草稿不再覆盖外部修改**：`NoteEditor` 的 `onContentChange` 签名改为 `(noteId, content: string | null)`（`null` 表示已落盘/切走）；防抖落盘完成与切签冲刷时通知父组件清空 `latestContentRef`；`NotesPanel.tsx` 提前声明 `latestContentRef` 并在 `switchNote` 完成后清空。
- **待办快速连点竞态**：`TodoPanel.tsx` 与挂件 `NotesTodosView.tsx` 的 `toggleTodo` 改为 `db.transaction('rw', db.hub_todos, ...)` 内读取最新记录再切换，连点不会都基于旧状态算出相同结果或重复计入活跃度。
- **打卡导入二次确认**：`HabitManage.tsx` 导入 JSON 前增加 `Modal.confirm` 危险操作确认（替换现有习惯与打卡记录不可逆）。

#### 六、其他修复

- **截图启动失败恢复快捷助手**：`ScreenshotService.startCapture()` 在 `startCapture()` 抛错时，若此前隐藏了快捷助手则调用 `windowService.showMiniWindow()` 恢复，避免窗口停在不可见的最小化态。
- **导入顺序 lint 修复**：`src/renderer/src/config/models/__tests__/reasoning.test.ts` 按 `simple-import-sort` 自动修正导入顺序。

#### 七、验证

- `pnpm typecheck`：node / web / aiCore 三路全部通过。
- `pnpm exec oxlint --deny-warnings`：全仓 1297 文件，0 警告 0 错误。
- `pnpm test:lint`：eslint 0 错误（仅 6 条既有 react-hooks 依赖警告）。
- `pnpm test`：**260 个测试文件 / 3933 项通过 / 8 项跳过 / 0 失败**；音乐模块 7 文件 / 70 用例。
- Windows x64 安装版与绿色版重新打包，产物文件名自带 `1.12.2` 版本号。

---

## [1.12.1] - 2026-12-19

### 核心主题：桌面助手精简 + FM 电台全量修复 + 全仓代码审查

**不新增依赖、不改数据库结构、不新增功能入口，用户数据完全兼容。** 本版移除桌面助手中低使用率的天气 / 剪贴板 TAB 及其后端，逐台修复 121 台内置 FM 电台失效源，并完成一轮全仓代码审查与缺陷修复。

---

#### 一、桌面助手挂件精简为四个视图

- **移除天气 TAB**：删除 `src/renderer/src/widgets/music/weather/`（`WeatherView.tsx`、`api.ts`、`weatherCodes.ts` 及 2 个测试文件）；`MusicWidgetApp.tsx` 移除天气延迟挂载、尺寸记忆、图标与视图分支。
- **移除剪贴板 TAB**：删除 `src/renderer/src/widgets/music/ClipboardView.tsx`。
- **移除剪贴板后端**：删除 `src/main/services/ClipboardService.ts`、`clipboardLogic.ts`、`clipboardSequence.ts` 及 `__tests__/ClipboardService.test.ts`、`__tests__/clipboardSequence.test.ts`；`src/main/index.ts` 不再调用 `clipboardService.init()` / `stop()`（主进程不再常驻 500ms 剪贴板轮询）。
- **移除剪贴板 IPC / Preload / 类型**：`packages/shared/IpcChannel.ts` 删除 9 个 `Clipboard_*` 通道与 `ClipboardItem` / `ClipboardLimits` 类型；`src/preload/index.ts` 删除 `window.api.clipboard`。
- **样式清理**：`src/renderer/src/widgets/music/music.css` 移除约 780 行天气 / 剪贴板专属样式。
- **兼容处理**：挂件顶栏 `VIEWS` / `View` / `VIEW_DEFAULT_SIZE` / `VIEW_META` 收敛为 `local` / `fm` / `notes` / `todos`；旧版本 localStorage 残留的 `weather` / `clipboard` 值视为无效，首次快照自动回落到主窗口当前播放源。

#### 二、FM 电台 121 台全量修复

- `src/renderer/src/pages/music/services/stations.json` 逐台验证并修复：**修复 31 个失效源、替换 16 个不可修复电台为同类可用台、13 个蜻蜓 FM 台切换为 HLS `https://ls.qingting.fm/live/<id>.m3u8`**；补充 CNR HLS、`asiafm.hk` 与部分镜像地址。
- 当前四板块共 121 台：国内综合 30（25 HLS）/ 国内音乐 31（14 HLS）/ 国外综合 30（8 HLS）/ 国外音乐 30（1 HLS），合计 48 路 HLS 经 hls.js 播放。
- 同步更新 `src/renderer/src/pages/music/__tests__/radioBoards.test.ts` 的 RTHK / 新城等 HLS 断言（改为修复后的 m3u8 地址）。
- 连通性验证：119 台单次通过，2 个 qtfm MP3 源偶发响应慢（重试可通）。

#### 三、全仓代码审查与缺陷修复

**便签 / 闹钟**

- `NoteEditor` 引入 `pendingSaveRef`：切签 / 卸载时立即落盘未保存草稿，**清空为 `""` 同样落盘**（旧卸载兜底 `if (textRef.current)` 会丢清空操作）；旧便签异步保存不再回写覆盖新便签的 `onContentChange` 引用；`lastSnapshotRef` 增加 `noteId` 维度，避免跨便签快照状态污染。
- `AlarmEngineHost`（Router 根常驻）启动即恢复 `alarmVolume` 并调用 `alarmSounds.ensureCustomBuffers()` 预加载自定义铃声（幂等 + `loadingIds` 防并发重复解码）；未进入便签页闹钟也按用户设置响铃。
- `SoundPicker` 重复选择同一文件复用已有 `customSound.id`（避免 reducer 按 `filePath` 去重后新 id 未入库、选中值失效）；`alarmSounds.preview()` 试听中切换会打断旧试听。
- `alarmScheduler.RingingInfo` 透传 `timeText`，被倒计时打断后恢复的闹钟通知不丢时间。

**音乐 / FM**

- `LocalMusicPlayer` 清空播放列表改为事务内同时清空 `music_tracks` 与 `music_folders`（否则下次进页自动重扫会把曲目全部加回），确认弹窗文案同步更新。
- `FmRadio` 搜索刷新改用 `searchRefresh` 计数触发 effect，替换「清空文本再回填」写法，避免覆盖用户新输入。
- `playerStore.fmToggle()` 暂停恢复的 10s 超时路径补 `engine.pause()`，与首次播放超时路径一致；`playerStore.test.ts` 新增「暂停后恢复 10s 未 playing 同样判失败并延迟切台」回归用例。
- 挂件 `FmRadioView` 播放态只看 `fm.status === 'playing'`（主窗口播本地音乐时不再误显示 FM 播放中）。

**挂件 / 设置 / 主题**

- `NotesView` 防抖回调仅在草稿仍为最新时清 `dirty` / `pendingDraft`；`visibilitychange` 监听器正确解绑；`flushPendingDraft()` 成功后清理待保存标记；`TodosView` 改为复用 `hubHelpers.bumpActivity('todo')`。
- `LocalPlayerView` 进度条补 `onKeyUp` 提交键盘 seek（方向键 / Home / End 等）。
- `WindowService` 挂件窗口 `closed` 时向主窗口发送 `MusicWidget_OnMsg { t: 'widget:closed' }`；`protocol.ts` 新增协议类型，`widgetBridge.ts` 收到后停止 4/s 进度定时器。
- `GeneralSettings` 挂件显示开关在窗口 `focus` / `visibilitychange` 时回查 `musicWidget.isVisible()`。
- 移除主题 token 中从未被消费的 `mode` 字段（`ThemeProvider.tsx`、`widgets/themeTokens.ts` 同步收窄）。

#### 四、验证

- `pnpm typecheck`：node / web / aiCore 三路全部通过。
- `pnpm exec oxlint --deny-warnings`：全仓 1297 文件，0 警告 0 错误。
- `biome format`：修改文件全部通过。
- `pnpm test`：**260 个测试文件 / 3929 项通过 / 8 项跳过 / 0 失败**；音乐模块 7 文件 67 用例；音乐 + 便签 + 主题定向测试 12 文件 103 用例。
- Windows x64 安装版与绿色版重新打包，产物文件名自带 `1.12.1` 版本号。

---

## [1.12.0] - 2026-11-25

### 核心主题：三处内存优化 —— 截图按需启动、快捷助手闲置释放、小程序回收提速

**不新增依赖、不改数据库结构、不新增功能入口，用户数据完全兼容。** 本版只做一件事：把「开机就常驻、但大多数时间用不到」的隐藏窗口和渲染进程改成按需创建或闲置销毁。

---

#### 一、截图服务改为首次使用时初始化

- **旧行为**：`app.whenReady()` 末尾无条件调用 `initScreenshotService()`；`electron-screenshots` 在构造时立即创建一个隐藏 `BrowserView` 并加载截图界面 —— 即使从不截图，也常驻一个沙箱渲染进程（正式版实测约 100MB，另有 0.69MB 原生模块一直挂在主进程）。
- **新行为**：删除启动时的 eager init；`ScreenshotService.startCapture()` 内部本来就会执行 `this.init()`，首次按截图快捷键时才创建截图视图。
- **影响**：启动时少一个隐藏渲染进程；第一次截图多等约 0.5 秒（现场加载截图界面），之后无感。
- **代码**：`src/main/index.ts`（删除启动调用）、`src/main/services/ScreenshotService.ts`（删除无引用的 `initScreenshotService` 导出）。
- **边界**：截图结束后 `electron-screenshots` 仍会保留这个 BrowserView（库自身设计），这部分内存会留到本次退出；完全不使用截图时不会产生。

#### 二、快捷助手闲置 30 分钟自动销毁

- **旧行为**：快捷助手窗口一旦创建就常驻；Windows 上失焦是「最小化」，渲染进程（实测约 190MB）一直保留。
- **新行为**：窗口 `hide` / `minimize` 后开始 30 分钟计时；`show` / `restore` 或主动呼出时立即取消计时；到点后复查窗口仍处于隐藏或最小化状态才销毁，复用现有 `closeMiniWindow()` 释放渲染进程，下次呼出按需重建。
- **影响**：常用场景无感；闲置超过 30 分钟释放约 190MB；重开约 1 秒，输入框里未发送的内容会丢失。
- **代码**：`src/main/services/WindowService.ts`（`MINI_WINDOW_IDLE_DESTROY_MS`、`miniWindowIdleTimer`、`scheduleMiniWindowIdleDestroy()`、`clearMiniWindowIdleTimer()`）。
- **兼容**：窗口位置/尺寸仍由 `electron-window-state` 持久化；重建后 `ShowMiniWindow` 事件照常发送，待处理截图仍可由 HomeWindow 取回。

#### 三、小程序 webview 闲置回收 30 → 10 分钟

- `MinappPopupContainer.tsx` 的 `IDLE_RECYCLE_MS` 由 30 分钟改为 10 分钟；巡检间隔仍为 5 分钟，因此实际在闲置 10~15 分钟时回收。
- 保持原有约束：当前正在看的小程序不回收；正在播放音频/视频的不回收；重开时通过 localStorage 恢复上次访问的 URL。
- **影响**：后台小程序网页（每个 100~400MB）更快让出内存；切回时需要重新加载网页。

#### 实测与验证

- **优化前正式版 v1.11.5 实测**：只开主窗口 5 个进程 / 约 663MB；快捷助手 + 音乐挂件 + 2 个小程序全开 10 个进程 / 约 1.69GB 工作集（私有 1.22GB）。
- **开发模式验证**：启动后仅 4 个 Electron 进程（主进程 / GPU / 网络 / 主窗口），主进程模块列表确认截图隐藏视图未创建；打开全部功能模块后 9 个进程 / 约 1.57GB（开发模式含 Vite 热更新与未压缩代码，数值偏高，不能与正式版直接比较）。
- **静态验证**：`typecheck:node`、`typecheck:web` 通过；oxlint / biome / eslint 对改动文件检查 0 错误；`pnpm test:main` 45 个测试文件、513 项测试全部通过。

---

## [1.11.5] - 2026-10-18

### 核心主题：桌面助手挂件新增「天气」TAB + 全仓死代码清理

**不新增依赖、不改数据库结构、用户数据完全兼容**。本轮给常驻桌面的小挂件加了天气页（位于剪贴板左侧），并顺手做了一次全仓代码体检：删掉 12 个生产代码从不调用的函数、1 个孤儿常量，合并 3 处逐字相同的重复实现。

---

#### 一、新功能：天气 TAB

**1. 位置与入口**

- 挂件顶栏视图顺序由 `[剪贴板, 本地音乐, FM 电台, 便签, 待办]` 变为 `[天气, 剪贴板, 本地音乐, FM 电台, 便签, 待办]`
- 实现：`src/renderer/src/widgets/music/MusicWidgetApp.tsx` 的 `View` 类型与 `VIEWS` 数组，`weather` 置于首位
- 默认窗口尺寸 380×470（`VIEW_DEFAULT_SIZE`），与其他视图共用 per-view 尺寸记忆

**2. 显示内容**

| 区域 | 字段 |
|---|---|
| 当前天气 | 温度、体感、天气码对应图标与中文名、今日最低~最高、降水概率 |
| 详细数据 | 湿度、风向（八方位）+ 风速、气压、云量、阵风、降水量 |
| 日出日落 | 日出、日落、紫外线数值 + WHO 强度等级 |
| 5 天预报 | 星期标签、图标、天气文字、温度区间、降雨概率 |
| 空气质量 | PM2.5、PM10、US AQI + 等级（优/良/轻度/中度/重度/严重污染） |

**3. 本地定位与手动搜索**

- 首次进入顺序：读取上次保存的城市 → 没有则 IP 定位 → 定位失败则回落北京并提示
- IP 定位：`https://ipwho.is/` 取坐标 → BigDataCloud 反查中文地名（IP 接口对国内城市常返回拼音）
- 手动搜索：Open-Meteo Geocoding，`language=zh`，返回中文名 + 省份，用于区分同名城市
- 选中城市后经 `window.api.config.set` 持久化（键名 `musicWidgetWeatherLocation`），重启后仍生效
- **只有真正取到天气数据才保存城市**；切换城市失败会回滚标题，避免「标题写新城市、数据还是旧城市」

**4. 免费数据源（无需注册 / 无需 API Key）**

| 用途 | 接口 |
|---|---|
| 天气 + 5 天预报 | `api.open-meteo.com/v1/forecast` |
| 空气质量 | `air-quality-api.open-meteo.com/v1/air-quality` |
| 城市中文搜索 | `geocoding-api.open-meteo.com/v1/search` |
| 坐标转中文地名 | `api.bigdatacloud.net/data/reverse-geocode-client` |
| IP 粗定位 | `ipwho.is` |

**5. 可靠性设计**

- **CSP 放行**：`src/renderer/musicWidget.html` 的 `connect-src` 精确新增上述 5 个域名（其余策略不变，已实测未放行的域名仍被拦截）
- **延迟挂载**：天气面板首次切到该 tab 才创建组件，**挂件启动不会发起任何定位或网络请求**
- **不白屏**：请求失败保留上次数据并显示重试；定位期间显示「正在定位…/正在获取天气…」
- **分区容错**：空气质量是独立接口，失败只隐藏该行
- **超时与缓存**：8 秒超时；同城市 30 分钟内走内存缓存（窗口关闭后缓存随进程销毁）
- **竞态保护**：`requestId` + `alive` 双保险，快速切城市时旧响应不会覆盖新城市
- **跨午夜正确性**：以接口 `timezone=auto` 返回的**目标城市当地日期**判定「今天」，顶部卡片与 5 天列表始终指向同一天
- **异常兜底**：接口返回非 JSON（代理劫持）时转成中文提示，不把英文 `SyntaxError` 抛给界面
- **窄窗口**：顶栏视图按钮放不下时可横向滚动，切换后自动把当前 tab 滚入可见区

**6. 测试**

`src/renderer/src/widgets/music/weather/__tests__/` 共 47 个用例：

- `weatherCodes.test.ts`（19）：天气码→中文/图标、AQI 与紫外线分级、风向、时分/星期格式化、本地日期、`findTodayIndex` 命中与未命中
- `api.test.ts`（28）：五个接口的数据归一化、字段缺失兜底、缓存命中/强制刷新、HTTP 错误、超时中止、城市搜索、IP 定位回退、城市持久化与脏数据

---

#### 二、死代码清理（12 个导出 + 1 个常量）

以下导出经 TypeScript 语言服务核实：**生产代码调用数为 0，仅测试引用**，已连同其专属测试一并删除。

| 文件 | 删除的导出 |
|---|---|
| `config/models/reasoning.ts` | `isClaude4SeriesModel`、`isInterleavedThinkingModel` |
| `config/models/utils.ts` | `isSupportedModel`、`isNotSupportSystemMessageModel`、`agentModelFilter` |
| `config/models/vision.ts` | `isImageEnhancementModel` |
| `config/models/websearch.ts` | `isHunyuanSearchModel` |
| `aiCore/utils/mcp.ts` | `hasMultimodalContent` |
| `pages/knowledge/embedding.ts` | `toFloat32Array` |
| `types/serialize.ts` | `SerializableSchema`（连带移除已无用的 `zod` 导入） |
| `utils/markdown.ts` | `isHtmlCode` |
| `main/utils/bundledBinaries.ts` | `getRipgrepPlatformKey` |
| `config/models/utils.ts` | `NOT_SUPPORTED_REGEX`（唯一消费者被删后成为孤儿） |

**刻意保留（经核实不能删）**：`selectPendingPermission`、`getPendingToolIds`、`clearToolIdToNameMappings`、`refreshShellEnv`、`rtkRewrite` —— 它们分别被测试 mock、其他用例的状态清理、测试用缓存重置依赖，或与辅助函数紧密耦合。

---

#### 三、重复代码合并

**自定义 CSS 注入逻辑（3 处 → 1 处）**

- 位置：`hooks/useAppInit.ts`、`windows/mini/MiniWindowApp.tsx`、`windows/selection/action/SelectionActionApp.tsx`
- 问题：主窗口、快捷助手、划词动作窗口各自是独立渲染进程，原本各写了一份**逐字相同**的 11 行注入逻辑
- 修复：抽取为 `utils/window.ts` 的 `applyUserCustomCss(css)`，三处改为调用
- 语义等价：先移除旧 `<style id="user-defined-custom-css">` 节点，空值直接返回（不注入空标签）

---

#### 四、核实后未处理的项目（避免误删）

- **依赖**：207 个依赖中唯一疑似孤立的 `jest-styled-components` 实际被 `tests/renderer.setup.ts` 引用（styled-components 快照序列化），保留
- **25 个未被引用的图片资源**（约 0.32MB）：可能是品牌素材，删除不可逆，按保守原则保留
- **6 处 TopView 弹窗样板**：属项目既定模式，抽取需改动弹窗基础设施，风险高于收益
- **paint / video 两套页面的相似逻辑**：相似但不等同，强行合并会引入耦合

---

#### 五、质量验证

- 全仓单元测试：**264 个测试文件 / 3997 项通过 / 8 项跳过 / 0 失败**
- TypeScript 类型检查：渲染进程 **0 错误**、主进程 **0 错误**
- 代码规范：oxlint **0 告警 0 错误**、ESLint 通过
- 格式检查：30 个改动文件 **0 待改**
- 独立代码审查：确认删除项无生产调用、无孤立常量、CSS 抽取行为等价；审查发现并已修复 2 个问题（误删的 MiMo 测试断言已补回、孤儿常量已清除）

## [1.11.4] - 2026-10-17

### 核心主题：全仓深度审查 —— 18 个 BUG 修复 + 死代码清理 + 文档纠错

**不新增功能、不新增依赖、不改数据结构、用户数据完全兼容**。本轮做的是全仓"体检 + 治病 + 减肥"：修掉 18 个真实缺陷（其中 2 个会丢数据、2 个会让程序卡死）、删除 23 个零引用导出与 2 个死文件、合并 3 处重复实现、纠正 3 处文档错误。

---

#### 一、数据安全（P0）

**1. 备份恢复可能同时丢失「现有数据」与「恢复数据」**

- 位置：`src/main/services/BackupManager.ts` 的 `handleStartupRestore()`
- 问题：旧流程是 `removePath(目标)` → `fsp.rename(.restore → 目标)`，且 `catch` 里再把三个 `.restore` 目录删掉。一旦 rename 失败（跨卷 / 文件被占用 / 权限不足），目标已被删除而恢复数据又被清理，**两边同时丢失**
- 修复：新增 `swapInRestoreDir(restoreDir, destDir)` —— 旧目录先改名 `${dest}.old`，`.restore` 改名到位，失败则把 `.old` 改回并把 `.restore` 原样保留（可重试 / 手工抢救），成功后才删 `.old`
- 同时移除 `catch` 中的 `.restore` 清理（该清理会让"失败的恢复"无法重试）

**2. 剪贴板会永久漏捕复制内容**

- 位置：`src/main/services/ClipboardService.ts`
- 问题一：`poll()` 先提交 `lastSequence` 再读取。读到一半抛错（剪贴板被密码管理器占用）时序号已推进，下一轮同序号被直接跳过，**该次复制永久漏记**
- 问题二：`deleteItem()` / `setLimits()` 淘汰条目后未重置 `lastCheapKey`，被删/被淘汰的内容再次复制**无法重新入库**
- 修复：序列号改为「全部读取成功后」才提交；两处淘汰路径补 `lastCheapKey = ''`

---

#### 二、卡死与空转（P0/P1）

**3. 知识库切块在 overlap ≥ chunkSize 时无限循环**

- 位置：`src/renderer/src/pages/knowledge/chunker.ts` 的 `chunkText()`
- 问题：重叠回退可能退到本块起点甚至更前，`i` 不前进 → 反复处理同一段文本，`chunks` 无限增长直到 JS heap OOM
- 触发条件：界面允许「切块 256 + 重叠 1024」，两者同时满足
- 修复：入口钳制 `safeOverlap = min(overlap, chunkSize - 1)`；回退后强制 `i = Math.max(ovStart, i + 1)`
- 回归：`__tests__/chunker.test.ts` 新增「overlap >= chunkSize 时不死循环」用例

**4. 自动化任务开机「假装执行」**

- 位置：`src/main/services/AutomationService.ts` + `src/main/index.ts`
- 问题：`automationService.init()` 在 `createMainWindow()` 之后立刻 `tick()`，但渲染层的 `useAutomationRunner` 尚未注册 `Automation_TriggerRun` 监听 → 事件丢失，任务被标 `running` 却无人执行，10 分钟后看门狗判超时
- 修复：新增渲染层就绪握手 —— `IpcChannel.Automation_RendererReady` + `AutomationService.markRendererReady()`；`tick()` 在未就绪时保持 `due` 不派发，就绪瞬间立刻补触发

---

#### 三、功能正确性（P1/P2）

| # | 位置 | 问题 | 修复 |
|---|---|---|---|
| 5 | `pages/notes/services/alarmScheduler.ts` | 倒计时 `fireExternal()` 直接覆盖 `currentRinging`，正在响的闹钟被静默吞掉（关掉倒计时后原闹钟再也回不来） | 引入内部类型 `RingQueueItem`；被打断项以 `resume` 标记挂回队首；`stopRinging()` 保留 `resume` 项并在下一拍恢复 |
| 6 | `pages/music/components/FmRadio.tsx` | 搜索进行中清空输入框 → `loading` 永不复位（在途请求被序号守卫挡掉，不会走 finally） | `!text` 分支补 `setLoading(false)` |
| 7 | `hooks/useInPlaceEdit.ts` | 点「取消」先触发 blur → `saveEdit()` 被调用，取消被架空 | 新增 `cancelingRef`，`handleBlur` 见到标记即跳过保存 |
| 8 | `hooks/useMetaDataParser.ts` | 被 abort 的旧请求在 `finally` 里把新一轮的 `isLoading` 抹成 false | `finally` 判断 `abortControllerRef.current === controller` |
| 9 | `hooks/usePinnedModels.ts` | providers 变化时旧 `await` 结果覆盖新列表；卸载后仍 setState | 补 `cancelled` 标志与清理函数 |
| 10 | `hooks/usePromptProcessor.ts` | prompt 流式变化时旧结果覆盖新结果 | 同上 |
| 11 | `pages/knowledge/KnowledgePage.tsx` | `refresh()` 在组件卸载后仍写状态 | `refresh(isCancelled?)` + effect 清理 |
| 12 | `pages/home/Inputbar/components/InputbarCore.tsx` | 拖拽调高度期间组件卸载，`document` 监听泄漏 | 新增 `dragCleanupRef` + 卸载 cleanup |
| 13 | `main/services/voiceInput/focusGuard.ts` | 会话重叠时 `start()` 因 `started` 提前返回，新会话 `holdKeys` 未登记 → 长按自动重复被误判为用户输入，冻结打字器、丢字 | 先刷新 `pressed` 集合，再判断是否需要注册监听 |
| 14 | `main/services/MCPService.ts` | `closeClient()` 先 `await client.close()` 后 `delete`；close 抛错时死 client 永久留在 Map，该 server 再也无法重建 | 先摘引用与缓存，再 `close()`（异常只记日志） |
| 15 | `main/services/AutomationService.ts` | `runTaskNow()` 丢弃 `triggerRun()` 返回值，主窗口不可用时返回 `runs[0]`（上一条历史记录）冒充本次结果 | 检查返回值，失败返回 `null` |
| 16 | `main/services/AutomationService.ts` | `sysFileRead()` 忽略 `fh.read()` 的 `bytesRead`，短读时缓冲区尾部 `\0` 混入正文 | 按 `bytesRead` 截断 |
| 17 | `handler/NavigationHandler.tsx` + `main/services/AppMenuService.ts` | macOS 菜单「关于」跳转 `/settings/about`，该路由**不存在** | 改为真实存在的 `/settings/general` |
| 18 | `main/services/FileStorage.ts` | `searchByFilename()` 与 `buildRipgrepBaseArgs()` 各拼一遍相同 ripgrep 参数 | 合并为单一出口，新增可选 `filenameGlob` 参数 |

---

#### 四、死代码清理

所有删除项均通过「全仓引用计数 + `export *` 转发检查 + CLI 调用检查」三重验证：

- **孤儿页面**：`src/renderer/src/pages/launchpad/`（195 行）与 `Router` 路由 —— 全项目无任何入口（侧边栏 / 托盘 / 快捷键 / 设置页 / 引导页均无）
- **死脚本**：`scripts/scan-unused-deps.mjs` —— 零调用，且实为「编译 + 打包」脚本，与 `build:win` 完全重复
- **23 个零引用导出**：`OPENAI_NO_SUPPORT_DEV_ROLE_MODELS`、`isGPT52ProModel`、`registerMessageMenubarConfig`、`SYSTEM_PROVIDERS`、`DEFAULT_THEME_ID`、`getModel`、`isBlockWaitingApproval`、`hasAI302Token`、`MCPROUTER_HOST`、`hasMCPRouterToken`、`hasModelScopeToken`、`hasTokenFluxToken`、`isProviderSupportCharge`、`selectActiveToolPermission`、`defaultWebSearchProviders`、`isGeminiFile`、`isMistralFile`、`isOpenAIFile`、`isImageFileMetadata`、`onWebviewStateChange`、`WEEKDAY_MIN`、`WEEKDAY_MAX`、`registeredProviderIds`
- **3 个连带死类型**：`CoreProviderId`、`ImageFileMetadata`、`PdfFileMetadata`
- **webview 状态管理器的监听器机制**：`appListeners` / `emitState` / `onWebviewStateChange` / `WebviewStateListener` —— 全项目零订阅者
- **10 条无效路由标签**（`NavigateTool.tsx`）：`/store`、`/agents`、`/launchpad`、`/settings/about`、`/settings/memory`、`/settings/api-server` 及 5 个不存在的 MCP 子页；同时补齐真实的 `/notes`、`/habits`、`/knowledge`
- **3 组死文案**（`zh-cn.json`）与 `sidebarIconKeyMap.store`
- **空注释块**：`filters.ts` 中已无函数体的 `@deprecated` 标记

**依赖包零删除**：21 个「疑似无用」包经逐个核对全部为误报 —— 11 个 `@types/*` 为类型声明包（`lodash` 在源码中被引用 65 处）、`@biomejs/biome` / `vitest` 系列 / `dotenv-cli` / `tsgo` 通过 npm scripts 的 CLI 调用、`tw-animate-css` 在 `tailwind.css` 中 `@import`。

---

#### 五、重复实现合并

- `FileStorage.ts`：两处 ripgrep 参数拼接 → 单一 `buildRipgrepBaseArgs(options, path, filenameGlob?)`
- `DraggableList`：`list.tsx` 与 `virtual-list.tsx` 逐字重复的 `_onDragEnd` → 抽出 `createDragEndHandler()`（`useDraggableReorder.ts`）
- `filters.ts`：无函数体的空 `@deprecated` 注释块

---

#### 六、文档纠错

- `docs/wiki/01`：原文称 `ReduxService` / `StoreSyncService`「已标记 `@deprecated`，计划 v2 移除」—— **源码中没有任何 `@deprecated` 标记**，两者分别承载 MCP 服务器读取与跨窗口状态同步，已改为正面说明依赖链路，避免后续被误删
- `docs/wiki/01`：v1.9.0「网络电视」条目改为「已在 v1.11.0 整体下线」
- `docs/wiki/04`：删除已删除的 `/launchpad` 路由与 `pages/launchpad/` 条目

---

#### 七、验证

- 单测：**262 个测试文件 / 4006 项通过 / 8 项跳过 / 0 失败**
- typecheck：node / web / aicore 三端 **0 错误**
- lint：oxlint **0 告警 0 错误**、eslint **0 错误**
- diff：**54 个文件，+381 / −565 行**

## [1.11.3] - 2026-10-04

### 核心主题：界面微调 + 一次全面的代码审查与清理

**不新增功能、不新增依赖、不改数据结构、用户数据完全兼容**：把「效率助手详情页」的排版调顺、删掉小程序里重复的窗口按键，并对「效率助手」与「小程序」两个模块做一次彻底的代码审查，把查出的 BUG、死代码与重复设计一次清干净。

**1. 界面：效率助手详情页改为「左 4 右 6」**

- `pages/notes/NotesPage.tsx` 的 `MainArea` 网格：`grid-template-columns: 1fr 1fr` → **`2fr 3fr`**（左列闹钟+日历 40%，右列便签/待办+音乐/FM 60%）
- ⚠️ 没有写成 `40% 60%`：网格有 12px 的 `gap`，百分比是**按容器宽度**算的，会和 gap 叠加导致溢出；`fr` 是先扣掉 gap 再按份数分配剩余空间，2:3 恰好等于 40:60

**2. 界面：删除小程序里多余的第三组窗口按键**

- `components/MinApp/MinappPopupContainer.tsx` 的标题栏原先额外渲染一组 `<WindowControls />`（最小化/最大化/关闭）。实际界面上已有两组：侧边栏右侧竖排（`Sidebar.tsx` 的 `SidebarWindowControls`）+ 小程序自身的工具栏胶囊，这一组是重复的
- 删除后同时移除 `ButtonsGroup` 上为它预留的 `marginRight: 140px` 与 `WindowControls` 导入。**窗口关闭/最大化/最小化能力不受影响**（侧边栏那组仍在；`WindowControls` 组件本身仍被引导页使用，未成为死文件）

**3. 修复：日历闹钟的未来日期显示误导性倒计时**

- `pages/notes/services/schedule.ts` 的 `nextRingInfo`：原先只判断 `a.date < todayKey`（过去）返回 null，**未来日期**会用"今天的 `nowSec`"去算差值，列表上显示成「今天 X 分 Y 秒后」
- 改为 `a.date !== todayKey` 一律返回 null；配套单测新增两条未来日期用例（`2026-08-17` / `2026-09-01` 断言 null）

**4. 修复：`useMinappPopup` 在渲染期产生副作用（React 反模式）**

- 原先「缓存容量变化 → 重建 LRU」这段直接写在渲染体内：重建过程会触发 LRU 的 `onInsert` / `disposeAfter` 回调，回调里 `dispatch(setOpenedKeepAliveMinapps(...))` —— **等于在渲染过程中修改 Redux 状态**，可能引发卡顿、告警或渲染循环
- 现整体挪进 `useEffect`；同时把两个回调里的 `minAppsCache.values()` 改为闭包内的 `cache.values()`（避免回调引用的模块变量已被替换）
- **顺带修掉一处真实回归**：`closeAllMinapps` 重建缓存后未同步 `TabsService.setMinAppsCache()`，会使 `TabsService` 持有已废弃实例 → 关闭小程序标签页时清理失效、webview 渲染进程残留不释放。现已在重建后立即同步

**5. 修复：两处定时器未在卸载时清理**

- `components/MinApp/WebviewContainer.tsx`：`did-finish-load` 后延迟 100ms 调 `onLoadedCallback` 的 `setTimeout` 未随卸载清理（组件已销毁仍回调）。改用 `loadTimer` 变量追踪并在 cleanup 中 `clearTimeout`
- `pages/notes/components/NoteEditor.tsx`：卸载 cleanup 原先只清 `saveTimer`，补上 `flashTimer`

**6. 修复：日历翻月可能多加/少减一年**

- `pages/notes/components/CalendarPanel.tsx` 的 `prevMonth` / `nextMonth`：原先在 `setViewMonth` 的 updater 内部再调用 `setViewYear`（**在状态更新函数里触发另一个状态更新**）。React 可能重复执行 updater，年份会被多改
- 改为在事件处理函数里先读当前 `viewMonth` 再分别 `setViewYear` / `setViewMonth`

**7. 修复：小程序切换时延迟回调的定时器互相顶掉**

- `MinappPopupContainer.tsx` 的 `setTimeoutTimer('handleWebviewLoaded', ...)` 使用固定 key，切换小程序时会覆盖上一个的定时器。改为 `handleWebviewLoaded:${appid}` 按 app 区分

**8. 清理：删除整条「顶部导航」死分支（962 行 + 1 条路由）**

- 全仓无任何 `setNavbarPosition` 调用（`navbarPosition` 恒为 `'left'`），`isTopNavbar` 分支永不可达
- 删除文件：`pages/minapps/MinAppPage.tsx`(226)、`pages/minapps/components/MinimalToolbar.tsx`(372)、`pages/minapps/components/WebviewSearch.tsx`(364) 及其测试 `__tests__/WebviewSearch.test.tsx`(382)
- 同步清理：`Router.tsx` 去掉 `/apps/:appId` 路由与 lazy 导入；`MinApp.tsx` / `MinappPopupContainer.tsx` / `useMinappPopup.ts` 去掉 `isTopNavbar` 分支与 `useNavbarPosition` / `NavigationService` / `useNavigate` 依赖；`MinAppsPage.tsx` 去掉 `[navbar-position='top']` 死 CSS；`openSmartMinapp` 简化为 `openMinapp` 的直通包装

**9. 清理：删除无引用的死函数**

- `utils/webviewStateManager.ts`：`clearAllWebviewStates` / `getLoadedAppIds` / `waitForWebviewLoaded`（连同只服务于它的 `onWebviewStateChange` 保留说明）
- `services/TabsService.ts`：类方法 `getActiveTabId` / `setActiveTab`（顶部 `import { setActiveTab }` 仍被 `closeTab` 使用，保留）
- `pages/music/services/playLogic.ts`：`fixIndexAfterDelete` / `fixHistoryAfterDelete` / `fixIndexAfterMove` + 对应测试
- `pages/music/services/playerStore.ts`：`getStations()`
- `pages/notes/services/alarmSounds.ts`：`getVolume()`（`isRinging()` 仍被使用，保留）
- `pages/music/hooks/useLocalPlayer.ts`：返回值中无消费方的 `currentIndex`、`favoriteCount` 及两个 `useMemo`

**10. 清理：合并重复实现**

- 新增 `pages/notes/services/hubHelpers.ts`：`bumpActivity(field)`（当日活跃度 +1，Dexie 事务）与 `previewText(text, max)`（去空白后截断）
- `NoteEditor.tsx` / `TodoPanel.tsx` 原先各自实现了一份 `bumpActivity`、`previewText`；`NotesPanel.tsx` 也各有一份 `previewText`，现统一调用公共实现
- `AlarmPanel.tsx` 本地的 `pad2` 改为复用 `services/schedule.ts` 中的同名导出
- `pages/notes/types.ts`：`HubAlarm.triggered` 补注释，标注为**历史/展示兼容字段**（仅写入不再读取，真正去重靠 `lastTriggerKey`，保留以兼容 IndexedDB 已存数据）

---

**质量验证**

- 全仓单元测试：**262 个测试文件 / 4004 项通过 / 8 项跳过 / 0 失败**（`pnpm test`，退出码 0）
- TypeScript 类型检查（`typecheck:web`）：**0 错误**
- 代码规范检查（`oxlint`，1031 个文件）：**0 告警 0 错误**
- 被删除组件/函数全仓搜索**零残留**；完整构建通过，安装包与绿色版均已生成（Windows x64）

---

**升级说明**

- 直接覆盖安装即可，**不需要重新登录、不需要重新配置服务商或 API Key**
- **无数据库结构变更**，聊天记录 / 助手 / 模型配置 / 知识库 / 便签 / 待办 / 闹钟全部兼容

## [1.11.2] - 2026-10-02

### 核心主题：语音输入法体验修复 —— 不再吞字、不再卡顿、音频流更干净

主人反馈了三件事：「用起来卡卡的」「输入框光标处输入感觉不对劲」「语音的 API 数据传输也感觉不对劲」。
这一版把这三件事查到底、改到位：**属于修复与打磨，不新增任何依赖、不改数据结构、用户数据完全兼容**。

**先说最要命的一条：按住 Ctrl 说话时，程序注入的「退格」在目标程序里其实是「Ctrl+退格 = 删掉一整个词」。**
默认快捷键就是 `Ctrl + \``，「按住说话」意味着整个录音期间 Ctrl 是物理按下的；而 SendInput 注入的按键会被目标程序按「当前键盘状态」解释（Chromium 读的是全局 `GetKeyState`），于是退格变成了按词删除。打字器却按「一次退格删一个字符」算账，一错位就会把**已经上屏的正确内容一起吃掉**，而且它自己还记着"打对了"，这一轮后面全部跟着错。
为什么主人"说不清哪里不对"：纯中文时 ICU 把每个汉字当一个词，Ctrl+退格 ≈ 普通退格，**运气好看着正常**；一旦出现英文、数字、中英混排就开始吞字。
现在注入前先用 `GetAsyncKeyState` 查物理按住的修饰键，**在同一次 SendInput 里**先补一条「抬起」记录（同批处理才能保证目标程序处理退格时看到的是"已松开"），只松开、不还原（还原本会往注入序列里再插一对按下/抬起，反而让目标程序看到自相矛盾的键盘状态）。

**第二件：腾讯云那家的结束报文写错了。** 官方原文要求客户端在音频上传完毕后发送 `{"type": "end"}`，代码发的是 `{"end": true}` —— 会被服务端当作未知文本消息（错误码 4010）直接断连。后果是收不到 `final: 1`，只能等 5 秒超时；期间弹一个"请检查密钥与网络"的假警报；更糟的是异常路径返回的是更短的"稳态文本"，打字器会把**主人已经看到的那句话退格删掉**。现已改为官方报文，并把异常路径统一改成返回"已经上屏的文本"。

**第三件：卡顿是界面线程被自己堵住了。** 三条原因叠加还会互相放大：音频采集用的是被官方废弃的 `ScriptProcessorNode`（回调跑在界面主线程，主线程一忙音频就掉块）、输入框每打一个字要重测 `scrollHeight`（**实测每字 1.4 次样式计算 + 2.4 次强制同步重排**）、主进程每 500ms 给剪贴板图片做一次 PNG 编码 + MD5（且"变化闸门"排在昂贵计算之后，等于白算）。卡顿 → 掉音频 → 识别变差 → 更多改写 → 更多退格重打 → 更卡，是个正反馈死循环。三条都已在各自源头修掉。

**顺带修掉一个会让麦克风常开、越用越卡的问题**：快速连按（上一次的 `getUserMedia` 还没返回就又按了一次）时，旧实现会同时建起**两条录音链路**，第一条永远没人停 —— 麦克风指示灯常亮、CPU 越用越高、同一句话被推两份给识别服务。原因是那时用的是布尔开关，分不清「这一轮被取消了」和「主人又开了一轮」；现在改成轮次编号。

---

**本次改动明细**

**1. 修复：退格被当成「Ctrl+退格 = 删一个词」（P0）**

- `voiceInput/textInserter.ts`：注入前查物理按住的 8 个修饰键（左右 Ctrl/Shift/Alt/Win + 是否需要扩展键标志），在**同一次 SendInput 批**里先补抬起记录，**并在末尾把它们原样按回去（三步同一批）**
- ⚠️ **末尾的还原是必须的（本版修掉的一次严重事故）**：第一版"只松开不还原"，导致目标程序看到的修饰键一直是"没按"，主人**按住不放的 `` ` `` 开始自动重复、而且重复不再带修饰键**，于是每个自动重复都被打成真实的 `` ` `` 字符 —— 一整句话被撕成「我的 + 一串反引号 + 语音素无法 + 一串反引号 + …」的样子。反过来，**修饰键没按住时一条记录都不许发**（否则会把修饰键卡在按下状态，主人之后打字全变快捷键）；SendInput 部分失败时补发一次还原
- 新增**精确回声登记表**：注入了哪些键码就登记几条，`ECHO_TRACE_MS` 超时作废（宁可少排除，也不吞掉主人真实的按键）
- `voiceInput/pressHoldDetector.ts` 新增 `shouldIgnoreKeyEvent`：**注入的修饰键抬起不能被当成"主人松手"**，否则录音会被自己的注入中途打断；被忽略的 keyup 也不许把键从"按住集合"里删掉（否则后续长按自动重复会被误判成新的一次输入）
- `voiceInput/focusGuard.ts`：回声判据从"纯 120ms 时间窗"改为**先按登记表精确判、再用时间窗兜底**（字符走 `VK_PACKET`，uiohook 报什么键码无法预知，只能靠时间窗）
- 已核实 `uiohook-napi` 一个原生事件只造一个对象、广播给所有监听器（`dist/index.js:154-179`），因此回响登记表可以按**对象身份**保证只扣一次计数

**2. 修复：腾讯云实时识别结束报文（P0）**

- `asr/tencent.ts`：`{"end":true}` → 官方原文 `{"type":"end"}`
- 异常路径（服务端报错 / 连接断开 / 收尾超时）改为返回**已经上屏的文本**而不是更短的"稳态文本"，避免打字器把主人已经看到的内容退格删掉
- 修：原单测把错报文锁死了（`expect(buildTencentEndMessage()).toBe('{"end":true}')`），现改为按官方格式断言

**3. 修复：快速连按导致麦克风泄漏 + 双路串音（P1）**

- `hooks/useVoiceInput.ts`：`stoppedRef` 布尔 → **轮次编号 `sessionRef`**（开始 +1、结束也 +1），`getUserMedia` 与建链路两处异步返回后都核对轮次，被取代的那一轮立刻释放流与音频上下文
- 任何一步失败都回收"拿到一半"的资源（含 `context.close()`）—— 原先"麦克风已拿到、音频上下文建不起来"会漏着设备

**4. 改进：语音注入期间关掉输入框自动高度（P1，掐掉每字强制重排）**

- 受控 `textarea` 每变一次值，rc-textarea 都要 `getComputedStyle` + 读两次 `scrollHeight`（强制同步重排，实测每字 1.4 次样式计算 + 2.4 次重排）
- 新增极小的「语音输入进行中」订阅表（`useVoiceInputActive`，App 顶层在 Redux Provider 之外取不到 store），输入框据此在注入期间关掉 `autoSize`
- 终态（`done`/`error`）才解除标记 —— 松手后主进程还要上屏最终校正，那期间同样不能打开；`finalize` 在"无识别会话"路径原先不广播任何状态，现补 `done`，否则输入框会一直停在"不自动增高"

**5. 改进：音频采集 ScriptProcessor → AudioWorklet（P1/P2）**

- 新增 `src/renderer/public/voiceCapture.worklet.js`：处理跑在**音频线程**，主线程只收批次，主线程忙的时候音频只会排队、不会丢
- 拿不到就**自动退回 ScriptProcessorNode**（保证不会因为新方案挂掉就录不了音）
- DSP（抗混叠低通 + 重采样 + 100ms 分包）抽成可测的 `resampleTo16k` / `createPcmChunker`，留在主线程

**6. 改进：抗混叠降采样（P2）**

- 原实现 48k→16k 只是三点均值：超过 8kHz 奈奎斯特的分量不会被滤掉而是**折叠回可听频段**（实测 10kHz 残留 48.9%），同时 6kHz 齿音被削 20%（-1.9dB）
- 改为先跑 **41 抽头汉明窗低通**（直流增益归一化）再纯取样
- **关键坑（第一版被测试挡下）**：不能再叠加三点均值 —— 均值本身也是低通，两级串联会把 6kHz 二次削掉；滤波与取样只能留一个
- 实测：10kHz 残留降到 15% 以下，1k/3k 保持 90% 以上、6kHz 回到 85% 以上

**7. 改进：剪贴板轮询前置闸门（P1）**

- 新增 `services/clipboardSequence.ts`：用 `user32!GetClipboardSequenceNumber` 在**昂贵读取之前**判断剪贴板到底变没变，没变就整轮跳过
- 原实现每 500ms 就把每种格式读一遍，含图片时还要 `readImage()` → `toPNG()` → `md5()`（4K 截图是几十毫秒级的 PNG 编码），而"变化闸门"排在这一切之后，等于白算；主进程同时还负责转发语音音频、注入按键，被占住就一起顿
- FFI 不可用或调用异常一律返回 `null` → **自动退回原来的逐格式读取**，功能不受影响，只是继续费一点 CPU

**8. 新增：语音输入耗时埋点（P1）**

- `voiceInput/voiceTiming.ts`：收尾时打一行「按下→首块音频 / 按下→首次识别 / 松手→最终文本」
- 用途：判断"说快了开头几个字会丢"是不是麦克风启动太慢造成的。**是否把麦克风预热常开要等真机数字**：预热能让开头不丢字，代价是麦克风指示灯一直亮着，属隐私取舍，不替主人决定

**9. 代码审查中发现并修掉的 3 个隐患**

- `focusGuard` 的回声计数会因为"时间窗短路"而残留 → 改成先判回声再判时间窗
- `useVoiceInput` 的 catch 里无条件 `captureRef.current = null` → 上一轮迟到的失败会把新一轮刚建好的链路引用清掉（那条链路就永远没人释放）→ 加轮次判断
- 麦克风已拿到、音频上下文建不起来时没有回收 → catch 里补回收

**10. 构建期抓到一个"会白装"的坑（单测发现不了）**

- 第一版把 worklet 放在 `src/renderer/worklet/` 用 `new URL('...', import.meta.url)` 引用。跑一次构建后检查产物发现：Vite 把小于 4KB 的资源**内联成了 `data:text/javascript;base64,...`**（`assetsInlineLimit` 默认 4096），而主窗口 CSP 是 `script-src 'self'` —— **data: 会被这条 CSP 拦掉**，`addModule` 必然失败，线上会静默退回老路径，且没有任何报错线索
- 修法（不削弱 CSP、不加构建配置 hack）：worklet 移入 **`src/renderer/public/`**（Vite 原样拷贝到产物根），运行时用 `new URL('voiceCapture.worklet.js', document.baseURI)` 从同源路径加载
- 已用构建产物验证：`out/renderer/voiceCapture.worklet.js` 是真实文件（1853 字节）、产物里再无 `data:text/javascript;base64`、编译结果就是同源 `new URL(...)`；并加了一条单测守住"URL 不许是 data:/blob:"

**11. 顺带修复：内置 filesystem MCP 预置了一个 macOS 占位路径**

- `src/renderer/src/store/mcp.ts` 里内置 filesystem 服务器带着 `args: ['/Users/username/Desktop']`（上游遗留），在 Windows 上是 `mkdir C:\Users\username\Desktop` → **EPERM**，日志里会在每次启动时留下一条 `Failed to create filesystem MCP baseDir`
- 改为**不预置 args**：服务端会退回自己的默认目录 `<userData>/Data/Workspace` 并自动创建；需要别的目录由用户在设置页里自己填（该页的 args 本来就是纯文本多行框）
- 注意：**已经存过旧配置的用户不受影响**（持久化里仍是被写死的那条路径），需要手动把设置里那一行删掉或改成自己的目录

**12. 文档同步**

- `docs/wiki/03-主进程模块.md`（textInserter / focusGuard 两行）、`docs/wiki/04-渲染进程模块.md`（渲染端录音）、`docs/wiki/01-项目概览.md`、`docs/wiki/README.md`
- 新增 `docs/release-notes-1.11.2.md`；问题报告与官方事实核查原文在 `docs/语音输入诊断/`

**质量验证**

- 全仓单元测试：**263 个文件 / 4012 通过 / 8 跳过 / 0 失败**
- TypeScript 类型检查：node / web / aiCore **三工程 0 错误**
- 代码规范（eslint）：**全部改动文件 0 告警**
- 反向验证：`clipboardSequence` 的失败返回、`VoiceInputService` 的 `done` 广播、worklet 同源 URL、麦克风回收 —— 四处都做过"故意改错必须变红"的确认，证明测试真能抓到问题
- 完整构建与安装包/便携版均已生成（Windows x64）

**未做（避免自作主张）**

- 没有预热麦克风（隐私取舍，等真机数字）
- 没有改默认快捷键（修饰键问题已在注入层解决，改键属绕路）
- 没有动与语音无关的全仓问题（另见 `docs/语音输入诊断/语音输入法问题报告.md` §十 清单，共 10 条）

## [1.11.1] - 2026-09-22

### 核心主题：知识库检索链路收口 —— 不再把原文灌进用户气泡、引用可溯源、多库公平合并、阈值可调、索引可重建

**1. 注入位置修正（根治「AI 回答前先冒出一大段非对话内容」）**

- 症状与根因：发送时把检索到的 chunk 拼成 `[文件名] 片段` 前缀塞进**用户消息正文**（原 `Inputbar.tsx`），于是用户气泡里先出现一大段原文 +「【用户问题】」；该文本还**随历史消息每轮重发**，上下文越聊越胖
- 改为**请求时接缝**：新增 `pages/knowledge/knowledgeContext.ts` 的 `attachKnowledgeContext(query, model, sink)`
  - 参考资料文本追加到 `effectiveAssistant.prompt` → 由 `prepareParams/parameterBuilder.ts` 落到 `params.system`，用户气泡里只剩用户原话
  - 命中片段挂成助手消息上的 `CitationBlock`
  - 专用图像生成模型（`isDedicatedImageGenerationModel`）直接跳过检索，不产生无意义引用与提示
- 单一入口：`ApiService.transformMessagesAndFetch` 调用该接缝；`Inputbar` 只保留 `content: text`

**2. 引用溯源气泡（复用既有 citation block 体系）**

- `CitationMessageBlock` 新增 `knowledge?: KnowledgeItem[]`；`formatCitationsFromBlock` 产出 `citation.type = 'knowledge'`（标题=文件名、正文=片段、`url`=原文件路径 → 点击 `window.api.file.openPath` 打开原文件）
- `CitationsList` 渲染该类型；列表 key 改用重编后的唯一序号 `number` —— **同一文件的多条片段不再撞 React key**
- 该数据只落库供界面与 Markdown 导出：`messageConverter` 只取 main-text/file/image/thinking 块，**引用块从不发给模型**（`getCitationContent` 仅被 `utils/export.ts` 调用，已核实）

**3. 多知识库公平合并 + 跨库内容去重**

- 原实现是"第一个库吃满配额"；改为**各库分别检索 → 按名次 RRF 融合 → 内容去重 → 上限 8 块**
- 为什么按名次而非分数：不同库可绑定不同嵌入模型，**相似度不可比、名次可比**

**4. 相关性门槛挡住"硬塞资料"，并支持每库可调**

- `search.ts` 新增 `MIN_RELEVANCE = 0.3`：余弦低于阈值不进候选（关键词路同样受限）；**向量路失败时降级为纯关键词且不做门槛**（否则词面命中会被整体误杀）
- 新增 `KnowledgeBase.min_relevance?` 与唯一入口 `relevanceThreshold(base)`；设置弹窗可调（0.05~0.95）、顶部徽标实时显示、召回页空态区分"未检索"与"检索了但全不过线"
- 彻底无命中不再静默：聊天侧给轻提示「知识库中未找到与本次提问相关的内容」

**5. 切块带上标题层级上下文（零成本版 Contextual Retrieval）**

- `chunker.ts` 新增 `headingPathsOf`：按文档自身标题结构给每块加 `手册 > 保修` 前缀，让脱离上下文的片段同时被 BM25 与向量命中；标题块只带父级路径（不重复自己）、无标题文本不加前缀
- 前缀最多 6 级，不参与 chunkSize 预算

**6. 重排候选池 12 → 50**

- 配了重排模型时把候选池扩到 50 再精排（未配重排时保持 TopK×2，不为融合多花算力）

**7. 重建索引（让参数对存量文件生效）**

- `KnowledgeService.rebuildBase(baseId)`：先整体清掉旧切块 → 按当前参数逐文件重新解析/切块/向量化；源文件已移动/删除的文件单独标 error，不影响其余
- 界面：文件抽屉新增按钮（二次确认 + 实时刷新进度）。**此前的坑**：切块参数只影响之后新加的文件，而重复导入同一文件会被"内容重复"跳过 → 用户没有任何办法刷新老文件
- 重建后清空召回区（旧结果指向的切块已被删除）

**8. 双轴代码审计后的修复**

- 抽出 `attachKnowledgeContext` 接缝并补 3 个测试 —— 此前它是**唯一零测试的生产路径**（违反 CONTRIBUTING「Features without tests are considered non-existent」）
- 修 `KnowledgePage` 检索**抛错时**仍渲染"没有达到阈值"空态（与报错提示互相矛盾）
- 修向量检索降级时界面笃定显示 `0.0%` → 卡片显示 `—`、详情显示"相似度：不可用（向量检索降级）"
- 修改完设置后顶部参数徽标不刷新（`refresh()` 原样返回旧对象）；`.param-badges` 补 `flex-wrap: wrap`
- 修 `chunker` 注释与代码不符（"绝不产生超限块" → 限定为正文块）、清理 `search.ts` 陈旧注释
- 修**既有 bug**：`citationCallbacks.ts` 写 `citationReferences` 时字段名写成 `blockId`，而类型定义、消费方与同文件另一分支均为 `citationBlockId`

### 验证

| 项目 | 结果 |
|---|---|
| TypeScript 类型检查（web） | ✅ 通过 |
| 单元测试（main / shared / aiCore / scripts） | ✅ **902 项全绿**（462 / 72 / 360 / 8，与 1.11.0 基线一致，本版未触碰这四个工程） |
| 单元测试（渲染层 · 受影响的 24 个文件） | ✅ **252 项全绿**（知识库 9 文件 + 引用格式化 + 受影响链路） |
| 渲染层测试 project（全量） | ⚠️ 本机无法收集：`tests/renderer.setup.ts` 的 `createRequire` 在 jsdom + rolldown-vite 下被 externalize 成 undefined（1.11.0 已记录为既有问题，与本版无关）。本次用临时 setup 绕过该行后跑通上表 252 项 |
| oxlint / biome（本次改动文件） | ✅ 0 问题 |
| 仓库级 `biome format` | ⚠️ 仍有 **67 处既有格式漂移，全部在 v1.10.x 的语音输入相关文件**（`voiceInput*` / `asr/*` / `pressHoldDetector.ts` 等），与本版无关；为保持发布 diff 干净未一并格式化 |

### 说明

- **本版无 Dexie 结构变更**（`message_blocks` / `kb_bases` 只新增可选字段，无需 schema 升级），**无新增依赖**
- 未做的三项为有意取舍：分块默认值调小（无评测数据，等于换一个猜测）、查询改写（每次提问多一次 LLM 调用且无法验证收益）、Web Worker + 索引落盘（设计文档 §13 已评估否决，个人规模暴力余弦为毫秒级）
- 已知代价：配了重排模型时每次提问要把 50 条候选发给重排服务（更慢更贵，换更准）；一次提问 @ 多个模型会各检索一次

## [1.11.0] - 2026-09-21

### 核心主题：「电视」（IPTV）TAB 整体下线 + 死代码清理 + 开发者文档同步

**1. 移除「电视」（IPTV）功能**

- 删除整个 `src/renderer/src/pages/iptv/`（页面 / 类型 / Redux 切片 / 6 个服务 / 9 个组件 / 11 个测试文件，共 29 个文件、约 4300 行）
- 侧边栏 6 处接线同步拆除：`types/index.ts` 的 `SidebarIcon` 联合类型、`config/sidebar.ts` 默认图标、`Sidebar.tsx` 的 iconMap/pathMap、`Router.tsx` 懒加载与 `/iptv` 路由、`i18n/label.ts` 中文名、`SidebarIconsManager.tsx` 图标管理项
- Redux：移除 `iptvSettings` 切片注册与 `mergeIptvDefaults()` 调用
- **老存档安全**：redux-persist `version` 4 → 5，`iptv` 加入 `DEPRECATED_SIDEBAR_ICONS`，老用户可见/隐藏列表里残留的「电视」入口在升级时自动清除
- **数据库安全**：Dexie 新增 `version(17)`，以显式 `null` 删除 5 张 `iptv_*` 表。`version(15)` / `version(16)` 声明**保留为历史**，保证任意版本老存档都能平滑升级；Dexie 的 `stores()` 是逐版本累积合并语义（未声明=继承），必须显式赋 `null` 才会真正删除对象仓库
- 专用依赖移除：`mpegts.js`、`iptv-playlist-parser`；**`hls.js` 保留**（FM 电台的 HLS 播放仍在用），`window.api.file.download` / `fs.readText` 等通用能力未动

**2. 死代码清理**

- 删除零引用的导出常量 `REQUIRED_SIDEBAR_ICONS`（`config/sidebar.ts`）——其「必显图标」语义实际由 `SidebarIconsManager` 内联实现，该常量从未被任何代码使用
- 删除 `store/settings.ts` 中零消费者的向后兼容转发 `export { DEFAULT_SIDEBAR_ICONS }`
- 修复 `Router.tsx` 既有的 `simple-import-sort` 报错（此前会让 `pnpm lint` / `pnpm build:check` 整体失败）

**3. 开发者文档同步**

- `docs/wiki/` 五篇文档 + 索引页逐条纠正：删除已不存在的 `/iptv` 路由行、`pages/iptv/` 目录条目、「网络电视」产品定位与功能表条目、`iptvSettings` 切片条目、IPTV 数据写入约定、IPTV 模块测试约定；Dexie schema 版本更正为 v17、持久化迁移模型更正为 v5
- `docs/wiki/README.md` 按「每版本文档变更表」约定新增本版本变更节
- `docs/IPTV开发计划.md` 顶部加「已下线」横幅，避免后续开发者误当作在册功能

### 验证

| 项目 | 结果 |
|---|---|
| TypeScript 类型检查（node / web / aiCore） | ✅ 三项全部通过 |
| 单元测试（main / shared / aiCore / scripts 四个 project） | ✅ 902 项全绿（main 462 / shared 72 / aiCore 360 / scripts 8） |
| 渲染层测试 project | ⚠️ 本机无法收集：`tests/renderer.setup.ts` 的 `createRequire` 在 jsdom + rolldown-vite 下被 externalize 成 undefined。经 `git stash` 对照实验确认**改动前即如此**，与本次改动无关 |
| biome / eslint（本次改动文件） | ✅ 0 问题（typecheck 已通过；此前失败的那处 import 排序已修） |
| 迁移函数逻辑 | ✅ 用 Node 原生 TS 直跑真实 `migrate.ts` 的 11 项断言全部通过 |

### 说明

- 「电视」专属数据（播放列表 / 收藏 / 最近观看 / 本地视频记录）随表删除**永久清空、不可恢复**
- 本地构建前请先 `cp .env.example .env`：构建链路依赖其中的 `NODE_OPTIONS=--max-old-space-size=8000`

## [1.10.3] - 2026-09-17

### 核心主题：语音输入新增总开关 + 快捷键写死 `Ctrl + \``、小程序取消地区隐藏 + 双轴审查修复

**1. 语音输入总开关（设置 → 默认模型 → 语音输入模型）**

- 服务商下拉框右侧新增 Switch，关闭后按住快捷键**不再录音**（不是只隐藏 UI）。
- 开关状态**就是快捷键表 `voice_input` 的 `enabled`**，与「设置 → 快捷键 → 语音输入法」是同一份状态、互相联动。刻意**没有**给 `VoiceInputConfig` 另加 `enabled` 字段——reducer 内已自带 `window.api.shortcuts.update()` → IPC → 主进程重注册 → `voiceKeyboardManager.sync()` → 钩子 dispose，无需新增 IPC。
- 新增 `selectVoiceInputEnabled` selector，避免 `'voice_input'` magic string 散布。

**2. 语音输入快捷键写死 `Ctrl + \``（含一个真实 bug 修复）**

- 默认快捷键由 `Win + Shift + \`` 改为 **`Ctrl + \``**；代码里所有写死的 `Win+Shift+\``（默认值、设置页提示文案、两处注释）一并清除。
- **修复「修饰键被静默丢弃」**：`keyboardHook.ts` 的 `KEYCODE_MAP` 原本只认 `Meta/Shift/Ctrl/Alt/\``，未收录的键名会被 `parseShortcutToKeycodes` 过滤掉，于是 `['CommandOrControl','\`']` **退化成只按反引号就触发录音**（在聊天框打 `` ` `` 写代码块就会开始录音）。现按平台补上 `CommandOrControl → Meta/Ctrl` 兜底映射，老配置无需迁移即自动修正。
- `mergeDefaultShortcuts()` 增加升级特例：把仍是旧默认值 `['Meta','Shift','\`']` 的老配置改写为 `Ctrl+\``；用户自定义的组合保留不动。

**3. 小程序不再按地区隐藏**

- 移除「按地区过滤」机制：无论地区如何，**一律显示全部小程序**（内置 57 + 自定义），是否隐藏只由用户在设置页拖到「隐藏区」决定。原先 17 个标记为「仅中国」的应用（豆包 / 通义 / 讯飞星火 / 文心 / 智谱 / 百川 / 阶跃 / 海螺 / ima / 天工 / 纳米 / 小艺 / WPS AI / 知乎直答 / 商汤 / 百度 AI 搜索 / Minimax）会在地区判定为「全球」时（含挂代理被判境外）被静默隐藏，表现为「小程序凭空消失」。
- 设置页移除「小程序区域筛选」下拉框；「交换」按钮加二次确认（隐藏区为空时点它会把全部应用搬进隐藏区，页面变空）。

**4. 代码清理**

- 删除死代码链：`main/utils/ipService.ts`、IPC `App_GetIpCountry`、preload `api.getIpCountry`、`IpcChannel.App_GetIpCountry`。
- 删除死字段：`settings.minAppRegion` + `setMinAppRegion`、`runtime.detectedRegion` + `setDetectedRegion`、类型 `MinAppRegionFilter`。
- 保留 `supportedRegions` 数据与 `MinAppRegion` 类型（纯标注，无消费者）。

**质量验证**：tsgo web/node 类型检查 0 错误；改动文件 biome format / biome lint / oxlint / eslint 全绿；单测 renderer **119** + main **340** = **459 项 0 失败**（新增 `voiceKeyboardManager.test.ts` 5 例、`useMinapps.allVisible.test.tsx` 2 例、`keyboardHook` 键码 2 例、快捷键升级 2 例）；完整构建通过。

## [1.10.2] - 2026-09-13

### 核心主题：FM 电台重构为「国内 / 国外 × 综合 / 音乐」四大板块（121 台精选内置 + hls.js 播放 m3u8 流）+ 双轴审查修复

**1. FM 电台四大板块（界面与数据源重构）**

- 一级 tab 改为「国内 / 国外 / 搜索 / 收藏」，国内与国外下各挂「综合 / 音乐」二级 tab，共四个板块；二级 tab 带实际可播条数徽标。
- 数据源由 RadioBrowser 在线拉取改为**打包内置精选清单**：新增 `services/stations.json`（121 台：国内综合 30 / 国内音乐 31 / 国外综合 30 / 国外音乐 30）与 `services/radioBoards.ts`（转 `RadioStation` + 板块 key 映射表 `BOARD_KEYS` / `boardKeyOf()`）。板块列表零网络依赖，断网也能听。
- 电台行升级：台名按「 (」拆主副标题，新增地区/风格徽标（如「国家台」「香港」「巴洛克」）与频道简介一行，编码格式（MP3 / HLS / AAC）一并展示。
- 移除「热门」「中港音乐」两个旧 tab 及其在线拉取链路（`getTopStations` / `getCnHkMusicStations` / `getStationsBySource` / 内置兜底数组 / 7 天列表缓存）；`radioApi.ts` 只保留搜索链路，`radioCache.ts` 只保留 ✕ 隐藏清单。搜索 tab 能力不变（按名称 / 国家 / 标签三模式）。
- 自定义电台并入全部四个板块列表尾部（Redux `customStations`，上限 500、按 url 去重）。

**2. m3u8 直播流改用 hls.js 播放（关键修复）**

- 根因：Chromium 的原生 `<audio>` **不支持 HLS**，而精选清单里有 **31 台**是 m3u8 流（CCTV 系列、香港电台、NHK、KBS、BFM 等）。旧实现直接过滤掉这类电台，等于丢掉全部国家级电视/电台直播源。
- 修复：`audioEngine` 接入 hls.js（复用项目已有依赖，与 IPTV 同一套方案），HLS 流挂载到共享 `<audio>`（走 hls.js 的 MSE 通道），致命错误转发为 error 事件走既有的"失败自动换台"链路，切换归属 / 停止时销毁实例；对外的 `load/play/pause/stop` API 不变。
- 判定收敛到 `radioBoards.isHlsStation(url, codec?)` 单一入口：先看电台数据里的 codec，再查全板块 HLS 地址名单，最后用 `.m3u8` 后缀兜底（覆盖用户自定义与搜索结果）。**RTHK（`stm.rthk.hk/radio1`）、商业电台 881、新城电台等 HLS 流地址里没有 `.m3u8` 字样**，只靠 URL 后缀会漏判，必须查名单。

**3. 双轴代码审查修复（规范 / 需求两轴并行审查，7 项）**

- **自定义电台删不掉**：自定义台与板块台 url 撞车时，去重保留板块版导致列表判定为"非自定义"，✕ 变成隐藏而非删除。改为自定义优先：先剔除撞 url 的板块台再追加自定义（总数不变、该 url 只出现一次、用户命名保留、✕ 可正常删除）。
- **二级 tab 数量徽标不准**：改为该板块**实际可播条数**（含自定义、扣除被 ✕ 隐藏的），与列表严格一致。
- **HLS 判定重复三处**：`radioBoards` / `audioEngine` / `playerStore` 各写一遍正则，易漂移。收敛为唯一入口，播放引擎只认调用方给出的 `meta.hls` 提示，不再自己解析 URL 语义。
- **字符串拼接 + 类型断言**：`${tab}_${sub} as BoardKey` 绕过类型检查，且对 `tab` 的并列分支散落四处。改用 `BOARD_KEYS` 映射表 + `boardKeyOf()` + 类型收窄。
- **命名歧义**：组件里的 `sub`（二级板块）与电台行里的 `sub`（台名副标题）同名异义，分别改名 `boardSub` / `title`+`subtitle`。
- **搜索中切板块被转圈遮挡**：转圈限定仅在搜索 tab 显示（板块是内置数据，根本不需要 loading）。
- 补齐板块数据单测覆盖（映射表一致性、HLS 判定三路径、合并语义），删除无消费方的 `RawStation.id` 字段。

**4. 桌面挂件**

- FM 挂件（`widgets/music/FmRadioView.tsx`）**功能与逻辑零改动**：仍由「自定义电台 + Dexie 收藏」驱动，新板块的电台通过收藏机制自动流入挂件网格。

**质量验证**：tsgo web 类型检查 0 错误；改动文件 biome format / biome lint / oxlint / eslint 全绿；受影响模块单测 11 文件 **97 项 0 失败**（音乐模块 7 文件 69 项 + 便签/挂件相关）；完整构建通过；打包产物已生成。

## [1.10.1] - 2026-09-11

### 核心主题：语音输入升级为「边说边出字」（真·逐字输入，不再借用剪贴板）+ 快捷键更名「语音输入法」+ 全仓审查修复（双轴审查 + 三区巡检）

**1. 语音输入：流式逐字上屏（重构打字链路）**

- 旧方案为「松开快捷键 → 收最终文本 → 剪贴板 + 模拟 Ctrl+V 一次性整段输入」；新方案在按住说话期间，云端每返回一次累计全量识别文本就经 `StreamingTypewriter` 按**前缀差量**上屏（说话过程中光标持续出字），服务端修正前文时退格删掉分叉尾巴再补新文本；`finalize` 只做尾部校正，不再整段重复输出。
- **上屏方式由剪贴板粘贴改为 koffi FFI 调 `user32!SendInput`**：字符走 `KEYEVENTF_UNICODE`（WM_CHAR 通道，不受物理按住的 Win/Shift 影响——旧方案按住说话时 Ctrl+V 会被污染成 Ctrl+Shift+V），退格用真实 VK_BACK。剪贴板全程不被动用，备份/恢复逻辑删除。
- 新增 `focusGuard`（焦点漂移守卫）：录音期间检测到用户真实按键/点击即冻结退格修正，只追加不回退，避免把别处内容删掉；用「按住键集合 + 自维护 pressed Set」排除长按自动重复，用 120ms 注入回声窗口排除自身注入的事件。
- 退格计数按**码点**而非 UTF-16 码元（含 emoji 时按码元会多退一个字，属真机可见的文本损坏）；`commonPrefixLength` 对代理对切点回退一位，避免把 emoji 拆成半个码元。
- 腾讯适配器 `slice_type` 0/1 的中间结果改为实时上屏预览（此前回调的是未变化的旧文本，看不到逐字增长）。

**2. 快捷键更名**：快捷键设置页该功能显示名由 `voice_input` 改为「语音输入法」（`i18n/label.ts` 的 `shortcutKeyMap` 补映射），并新增 label 单测。

**3. 全仓审查修复（7 处真实缺陷，均带回归测试）**

- `BackupManager.restoreFromWebdav/restoreFromS3`：本地落盘路径补 `path.basename` 净化（远端文件名带 `../` 可写到备份目录外，`backup()` 侧本有此保护）；恢复完成后清理下载副本（与备份收尾对齐，此前越堆越多）。
- `WebDav.putFileContents` 未初始化时由 `return new Error(...)` 改为 `throw`（同文件 `getFileContents` 本就抛出），此前调用方把 Error 对象当成功结果，界面报成功但实际未上传。
- `store/assistants.ts` 的 `updateTopic` 改为纯函数：不再就地改写 action.payload（传入冻结对象时会抛错），并移除对全部话题的 `messages` 就地赋值（清空不变量改为产出新对象表达）。
- `useTopic.getTopicById` 话题不存在时如实返回 `undefined`（此前返回缺 `id/name` 的残缺对象），4 个调用点各自兜底。
- `scripts/before-pack.js` 的 `copyKoffiNativeBinding()` 找不到 koffi 平台绑定时由仅告警改为**硬失败**（否则会打出语音输入静默失效的安装包），并支持 `rootDir` 注入便于单测。

**4. 打包可靠性（koffi 原生绑定）**

- 根因：`@koromix/koffi-win32-x64` 只是 koffi 的 optionalDependency，pnpm 将其放在虚拟仓库内（koffi 包目录的同级），electron-builder 的依赖收集看不到 → 打包产物缺 `koffi.node`，语音输入在打包版完全失效。
- 修复：`before-pack.js` 按 koffi 官方加载器的回退路径，把平台包内的 `koffi.node` 拷入 koffi 包内 `build/koffi/<平台>_<abi>/`（`electron-builder.yml` 的 `asarUnpack` 覆盖 `node_modules` 下 koffi 目录）；不采用「根 package.json 加 optionalDependency 提升平台包」的方案（会触发 pnpm 全图重解析，且需同步产出新锁文件）。

**质量验证**：Vitest 全仓 259 个测试文件 **3963 项测试 0 失败**（main 455 / renderer 3068 / shared 72 / aiCore 360 / scripts 8，较上版新增 57 项回归测试）；tsgo node/web 双端类型检查全绿；改动文件 biome + eslint 0 error 0 warning；完整构建通过；打包产物经脚本校验（原生绑定在位可加载、asar 含新增文案）。

## [1.10.0] - 2026-09-08

### 核心主题：全局语音输入（按住说话，千问 / 豆包 / 腾讯三家可切）+ 闹钟「有时不响」根因修复 + 倒计时单例化

**1. 全局语音输入（首次交付）**

- 按住 `Win + ~` 说话、松开打字到光标处：`keyboardHook`（uiohook-napi 全局按下/松开 + 防抖）→ `ShortcutService` 特殊分支（不走 globalShortcut，需感知 keyup）→ 渲染层 `getUserMedia` 录音 → 重采样 16kHz 单声道 PCM 按 100ms 分块经 IPC 推主进程 → 按所选服务商建立 WebSocket 识别会话（千问 / 豆包大模型流式 / 腾讯云三套适配器，含豆包帧协议与腾讯 HMAC-SHA1 签名）→ 识别文本一次性输入光标处。
- 设置：默认模型页新增「语音输入模型」区块（三家密钥 / 模型名分存互不干扰，密钥校验收敛到 shared）；快捷键页新增「语音输入」行（可改键）。
- 生命周期状态广播（listening / inserting / done / error）+ 渲染层错误提示；音频缓存补发（连接建立前的音频不丢）、极短按键挂起收尾等 11 处竞态/边界修复。

**2. 闹钟「有时不响」根因修复（5 项）**

- 引擎挂载点移至 Router 根常驻 `AlarmEngineHost`（原只挂在便签页，未进过该页则调度器从未启动）；
- 睡眠跨点补响：调度器记录 `lastTickAt`，补响窗口扩为 `max(90s, gap)`（仅限当天）；
- `firedKeys` 当日去重（跨重启由 db 的 `lastTriggerKey` 兜底）；
- 试听与真响互斥（试听进行中到点的闹钟接管响铃）；
- 倒计时独立单例 `services/countdownEngine.ts`（页面切换不再被组件卸载杀掉计时）。

**质量验证**：Vitest 全仓 0 失败（3906 项）；typecheck 全绿；豆包用真实 Key 直连生产代码全链路验证通过。

## [1.9.4] - 2026-09-07

### 核心主题：主题系统自定义 CSS 解锁（内置主题与自定义 CSS 共存）+ 删除跨设备同步 + V2 死代码清理 + 全仓审查瘦身（净删约 2700 行）

**1. 主题系统：自定义 CSS 全面解锁（修"一点内置主题自定义 CSS 就被绑死"）**

- **根因**：内置主题分支选择器 `[theme-mode][theme-id]` 的 CSS 特异性（0,2,0）压过 cherrycss.com 主题与用户自定义 CSS 的常规写法 `body[theme-mode=...]`（0,1,1），导致选中任意非默认主题后自定义 CSS 全部失效（默认主题走 `:root` 打平且后加载取胜，故仅默认主题下可改）；
- **修复**：内置主题色板（8 款）整体包进 `@layer theme-color` 层叠层，首行显式声明层顺序（`theme-color` 高于 Tailwind 的 theme/base/utilities 层，防止 Tailwind 输出的同名 `--color-*` 映射翻身）。CSS 规范保证"不在任何层里的作者样式永远压过层内样式"——自定义 CSS 无需任何写法约束即可覆盖任意内置主题，8 款内置主题切换逻辑原样保留；
- **已知边界**（与原版行为一致，非回归）：`:root` 开头的自定义 CSS 作用于 `html`，会被 `body` 上的主题分支变量遮蔽，请用 `body[theme-mode=...]` / `body[theme-id=...]` 写法（cherrycss.com 主题均为此写法）；
- **回归防线**：新增 `scripts/cascade-check.js`（Electron 无界面窗口加载真实构建产物实测层叠，6 项断言），接线为 `npm run check:theme-cascade`。

**2. 删除跨设备同步功能（主人不再使用）**

- 整体移除设置→数据设置→跨设备同步（便签/待办/日历笔记/习惯打卡/提醒经 S3/WebDAV 与手机端同步）：`CrossDeviceSyncSettings`、`SyncAdapter`、`CherrySyncStorage` 三个文件与 IPC 三通道（`Sync_PutFile/GetFile/DeleteFile`）、preload `api.sync`、设置页菜单项全链路清除，全仓零残留；
- **不受影响**：窗口间 Redux 同步（StoreSyncService，窗口间状态通信）、WebDAV / S3 / 本地备份（云备份功能，与被删功能仅共享底层传输库）全部保留；
- 用户数据目录中的 `RKSyncStore` 索引库与 `rk-cross-device-sync` 本地配置为无引用残留，无害可不处理。

**3. V2 遗留清理（不再升级上游 V2）**

- 删除注释掉的 `loadTopicMessagesThunkV2` 死代码与 V2 历史迁移说明注释；
- 清除 26 个核心文件头部"V2 DATA&UI REFACTORING / Scheduled for removal in v2.0.0"迁移警告注释块（每文件 16-19 行，纯注释，不动任何可执行代码）；
- 依赖核对：`ollama-ai-provider-v2` 为现役 Ollama provider（包名的 v2 指 AI SDK v2 协议），保留。

**4. 全仓审查瘦身（code-review 双轴 + ponytail-audit 全仓，净删约 2700 行）**

- **死代码退役**：`is.ts` 6 个零调用类型守卫；`useProvider` 3 个死 hook + 2 个配套选择器；`getModelById`/`getProviderByModelId`/`requestUserConfirmation`/`getProviderNameById`/`isProviderSupportCharge`/`getEnableDeveloperMode`/`fetchRedirectUrl` 等 0 引用死函数；shared 库 6 个死导出（`toNullIfUndefined`/`toUndefinedIfNull`/`getFunctionalKeys`/`sanitizeEnvForLogging`/`isDataUrl`/`isBase64ImageDataUrl`）与 2 个孤儿常量；配套测试段同步清理（拼写错误弃用别名 `filterAdjacentUserMessaegs` 的测试改挂正名，覆盖保留）；
- **collection.ts 整体退役**：65 行手写泛型集合工具 + 268 行测试，仅有的两个生产调用点改用已有依赖 lodash（`union`/`difference`/`unionBy` 各一行）；
- **重复收敛**：画图 / 视频历史列表两份逐字相同的 `fmtTime` 合并为 dayjs 一行（TodoPanel / IPTV / 音乐的格式确实不同，不强凑）；
- **设置页去重**：本地备份与 WebDAV 设置页逐字重复的"自动同步间隔 / 最大备份数 / 备份管理弹窗"逻辑抽取共享 `useBackupSettings` hook（S3 页为整包更新模式，形状不同，保持原样）；
- **脚本治理**：`scripts/scan-unused-deps.mjs` 名实修正（实为"编译+打包 EXE"脚本，补用途说明），硬编码版本号改为自动读 `package.json`；清理误留仓库根目录的 `dist-build.log`；
- **依赖审计**：package.json 全部依赖逐一核对，零冗余（冷门依赖均有真实引用）。

**质量验证**：Vitest 全仓 **237 个文件 3794 项测试 0 失败**（较上版减少的 1 文件 / 46 用例即退役的死码测试）；TypeScript 三端类型检查全绿；CI（oxlint/eslint/biome）0 error 0 warning；完整构建通过；主题层叠回归 6/6 通过。

## [1.9.3] - 2026-09-06

### 核心主题：电视播放器交互增强（单击暂停/继续 + 右上角一键关闭）+ 打卡备注功能与图标色板扩容 + 三线审查修复（含 2 个数据级 bug）

**1. 电视详情页播放器交互增强**

- **单击画面 = 暂停/继续**：左键点一下暂停、再点一下继续（直播与本地视频通用；播放失败态点一下 = 手动重试）。单击延迟 250ms 生效以与双击全屏消歧——双击仍是全屏/退出全屏，不会"顺手暂停"（成熟播放器标准做法）；
- **右上角新增 ✕ 关闭按钮**：点击彻底停引擎并掐断网络流（`removeAttribute('src')`+`load()`，非仅暂停），回到"从列表选择"待机画面；修复此前一旦打开电视/本地视频就无法关闭、只能退出软件的问题。配套防御：关闭后浏览器异步补发的 `pause` 事件与旧引擎迟到错误不再把待机态翻成"已暂停"（防黑屏）。

**2. 打卡：备注功能 + 图标色板扩容**

- **备注（可选）**：添加/编辑习惯弹窗新增备注输入框（≤100 字，"每天至少 2000ml"这类具体要求）；展示于单习惯详情页（习惯主题色引用式卡片）、习惯管理列表（灰字省略）、弹窗实时预览三处；留空不落库、清空保存真正删字段；
- **跨设备同步携带备注**：`SyncHabitDto` 补 `note` 字段全链路（导出/导入/合并）；远端（旧版手机端 schema）未携带时不抹掉本地已有备注；
- **图标 16 → 40 个、颜色 10 → 24 个**（满足"翻一倍以上"）：图标按生活场景排列且只用 Unicode ≤13 字符（Windows 10 表情字体兼容，不出现方框）；色板按色系排布（红橙→金绿→青蓝→紫粉→棕灰），浅色/深色主题下均清晰；图标网格 10 列布局 + 160px 兜底滚动，弹窗小窗不撑爆。

**3. 三线代码审查修复（规范轴 / 需求轴 / 过度设计轴 + 模块深审，全部逐条人工核实）**

- 【数据正确性】**自动重连误杀自愈流**：重连等待期内引擎自愈出画后，未撤销的退避定时器会把健康流销毁重启 → `playing` 事件监听中撤销定时器并复位重试状态；
- 【数据正确性】**自动重连违背暂停意图**：用户暂停后直播流断，自动重连会重新起播 → 暂停态下直接进失败态，等用户手动处理；
- 【数据完整性】打卡格子快速连点存在读-改-写竞态 → `toggleRecord`/`setSkip` 包进 Dexie 事务；电视历史记录裁剪同理加事务；
- 【数据完整性】打卡备份导入不校验日期 → 新增"记录日期必须落在对应习惯 [创建日, 今天] 窗口"校验，未来/创建前日期在写入前拦截；
- 【健壮性】极速连拖两批视频触发 `&path` 唯一索引冲突且 Promise 静默拒绝 → 冲突容忍（已入库部分保留）+ 入口统一报错提示；添加习惯保存失败不再静默（弹窗保留 + 错误提示）；
- 【历史遗留】主进程 electron 桩补 `app.on/once/off`（BrowserServer 单例模块加载期注册监听导致 MCPService 测试全挂）；aiCore StreamEventManager 过时断言对齐现行语义（finish 事件转发保留 totalUsage）；2 处历史 lint 报错清零。

**4. 过度设计轴瘦身（Ponytail，净减约 60 行）**

- 删除 `muted` 死参数链（IptvPage→PlayerArea→PlayerControls 硬编码 false，音量 0 即静音语义）；
- 手写闰年/月份天数表改用平台 `new Date(y, m, 0)`；两处重复的中文星期数组合并为 `calendar.WEEK_DAYS_CN`；统计模块内联重写的周几计算复用既有 `weekdayOf`；
- 收回 6 处仅内部使用的导出（`PlayerStatus`/`MonthDay`/`YearHeatCell`/`YearHeatData`/`MonthRecords`/`HISTORY_LIMIT`）、删除无人传递的 `HeatmapGrid height` prop、频道项杂散 JSX 空格、SyncAdapter 文件尾"防未使用告警"的假导出 `Table`；
- `play`/`stop` 共用拆卸序列抽取 `teardown()`；`onProgress`/`onResizeEnd` 由"可选但人人传"收紧为必填；导出备份 `URL.revokeObjectURL` 延迟回收防个别环境下载被掐。

**质量验证**：Vitest 全仓 **3840 项测试 0 失败**（本版本净增 20+ 项：重连边界 / 备注读写 / 备份日期窗口 / 图标色板数量达标等）；TypeScript 类型检查全绿；oxlint 0 告警、eslint 0 error。

## [1.9.2] - 2026-09-06

### 核心主题：电视页满版布局重塑（贴边 1:8:1 + 三栏可拖拽调宽）+ 本地视频播放器（方案 A 原生引擎）+ 闹钟关铃彻底修复 + 三轴代码审查加固

**1. 电视详情页（IPTV）满版布局重塑**
- 修复页面容器缺 `width:100%` 导致整页被压成窄条、播放器只占小空间的根因：页面现铺满窗口内容区，播放器贴边满版（与知识库页同款布局）；
- 三栏按 **1:8:1**（分组栏 10% / 播放器 80% / 列表栏 10%）对齐，比例按百分比记忆，任何窗口尺寸不走样；
- 左右两根**竖向拖拽手柄**（悬停高亮）可调整三栏宽度，占比持久化（6%~30% 夹取），带卸载防泄漏清理与交互测试。

**2. 本地视频播放器（与 IPTV 同屏融合，原生引擎方案）**
- 右栏新增「电视台 / 本地视频」双 Tab；「添加本地视频」支持多选，`&path` 唯一索引自动去重（Dexie v16 新表 `iptv_locals`，纯追加无迁移）；
- **拖拽视频文件进播放器即自动加入并起播**（Electron 41 `webUtils.getPathForFile` 取路径）；
- 腾讯视频式控制条：**进度条拖动跳转 + 时间显示、上一个/下一个、倍速菜单（0.5x~3x）、播放模式（顺序/单曲循环/随机）、画面顺时针 90° 旋转（点一次转一次）、截图、画中画**；
- **断点续播**：播放中每 3 秒存档，>5s 且未临近片尾自动从上次位置继续并提示；列表项显示"已看 X / Y"；
- 播完自动连播按模式接续（顺序播到末尾停止）；键盘快捷键：空格播放/暂停、←→ 快退快进 5s、↑↓ 音量；
- 本地文件强制原生引擎（防 `.flv` 误路由直播引擎）、失败不自动重连（直接失败态 + 手动重试）；单 video 元素复用，零新增依赖、安装包零增大。

**3. 效率助手闹钟「关不掉铃声」彻底修复（三重根因）**
- 点「关闭闹钟」后会自动"接着响下一个排队的" → 现在点一次**整批清空、立刻安静**；
- 同一闹钟在 90 秒补触发窗口内每秒重复入队（页面数据未回流时） → 触发标记**立即合并进内存**，绝不重复响；
- 音频环境异常导致停止流程卡死 → 全链路容错；停止时立即静音主增益，消除约 1.2s 余音。

**4. 严重崩溃修复（老存档缺新字段）**
- 修复电视页打不开报 `Cannot read properties of undefined (reading 'icon')`：redux-persist 装回老存档整体替换切片导致新增字段缺失 → 接入 `mergeDefaults` 启动补默认值机制（与 shortcuts 同套路，未来新字段自动愈合），控制条防御式查表 + 倍速防非数字双保险。

**5. 三轴代码审查加固（规范轴 / 规格轴 / 过度设计轴，共 30+ 项发现逐项裁决）**
- 收敛 5 处重复设计：`VIDEO_EXTENSIONS` / `isLocalUrl()` / `hasResumePoint()` / `clampRate()` / `clampPanePercent()` 单点化；
- 修复拖拽手柄监听器泄漏、进度条拖动与播放位置"打架"（拖动中只跟手指，松手才 seek）；
- 修正 3 个历史遗留坏测试（对齐实现既有语义），全仓格式化遗留漂移清零。

## [1.9.1] - 2026-09-06

### 核心主题：IPTV 1:8:1 大屏三栏重塑 + 效率助手置顶防遮挡闹钟 + 全仓深度性能瘦身与 50+ 处缺陷彻底修复

**1. 电视详情页（IPTV）1:8:1 大屏三栏重构**
- 布局彻底颠覆：由原先左右颠倒重构为【左：全部频道/收藏(flex:1) - 中：超大播放器(flex:8) - 右：电视台播放列表(flex:1.2)】三栏架构；
- 大屏霸屏体验：大屏及窗口最大化时，中央主播放器占据 80% 视觉中心，全屏模式下 100% 铺满视口；
- 细节优化：播放器中心引导文案同步纠正为"从右侧播放列表选择频道，开始观看"。

**2. 效率中控台闹钟关闭提醒 UI 彻底重构（防遮挡、强感知、秒响应）**
- 全新创建 `AlarmRingingBanner` 全屏置顶浮层（`z-index: 99999`），彻底根治原关闭按钮被列表挤出视口或遮挡的问题；
- 晨间绿洲亚克力玻璃拟态 + 呼吸红光脉冲铃铛动效 + 超大珊瑚红渐变防误触按键；
- 独家全键盘一秒关闹钟：全局监听 `Escape`（ESC 键）与 `Space`（空格键），闹钟响时敲键盘瞬间秒关；
- 卡片内部时钟下方新增常驻警告条，并注入 `stopPropagation` 彻底根治"点击没反应"。

**3. 全仓深度代码审计与致命 BUG 修复（P0 / P1）**
- 修复 `messageThunk.ts` 分支话题克隆整行 put 覆盖导致标题、类型、时间戳抹空的数据丢失隐患；
- 修复 AI 工具流式调用 `textBuffer` 漏清导致同一流二次 finish-step 重复执行工具的问题；
- 修复通用弹窗 `{...rest}` 覆盖调用方 `onOk/onCancel` 确认回调的隐患；
- 消除 MCP 浏览器服务进程级监听器累积泄漏（单例化）；
- API Key 及 Prompt 全文日志脱敏；
- 修复模型选择弹窗共用 TopViewKey 导致 Promise 悬空冲突。

**4. 全仓瘦身、算法优化与死依赖清理（Ponytail Audit）**
- 彻底移除全仓 0 引用的 30MB+ 巨型死依赖 `pdfjs-dist`；
- 消息指纹比对 O(n)→O(1) 优化，长会话流式渲染打字流畅度大幅提升；
- 消息过滤管线消除 O(n²) 循环嵌套，改用 Set 单趟线性扫表；
- 消除三大备份设置页（S3/Local/WebDav）重复的 40+ 行下拉选项，抽取 `backupOptions.ts` 单点收敛；
- 修复 `runAsyncFunction` 注入全局异常捕获日志防御；
- 全仓 oxlint 严格模式 1268 文件 0 告警 0 错误，TypeScript 全绿通过。


## [1.8.4] - 2026-09-05

### 核心主题：剪贴板排序/双保护/双击详情三项交互升级 + 全仓 6 模块并行审查与 20 处问题修复

**1. 剪贴板交互三连（按需求逐条落地）**

- **点击复制不再自动置顶**：同内容再次复制（含点击历史条目复制回剪贴板）时，保留原时间戳与列表位置，不再刷新时间、不再提到第一位——除固定/收藏区在前外，其余严格按复制时间顺序排列
- **收藏与置顶双保护**：【上限】（条数/天数修剪）与【清空】两条清理链路统一为「收藏或置顶的消息永不清理」；上限面板、清空确认弹窗文案同步明示双保护
- **双击查看完整内容**：鼠标左键双击任一历史条目，弹出小窗显示完整内容（文本/色号全文、富文本保留换行的纯文本、图片原图、文件路径列表），窗内文字**可选中复制**，另设「复制/关闭」按钮；单击复制采用 300ms 延迟执行以区分双击，避免「只想看详情却被覆盖剪贴板」

**2. 全仓 6 模块并行审查（主进程服务 / 剪贴板挂件 / 渲染核心层 / 页面组件 / 共享包·AI核心 / MCP·依赖）共修复 20 处问题**

**高危（功能失效/数据丢失/崩溃）**
- 修复 Hub `worker.ts` 模板字符串内混入 TS 语法 `(error as …)`：该字符串被 `new Worker(src,{eval:true})` 当纯 JS 执行，**打包产物中 Hub exec/invoke 100% 失败**（vitest 因拦截 worker 属假绿），已改纯 JS 写法并用 Node 实测验证
- 修复桌面挂件 2 秒「假未连接」：收到快照/更新后未清除超时定时器，挂件打开 2 秒必被切成未连接
- 修复剪贴板清空后再复制同内容无法重新入库（`lastCheapKey` 闸门清空后不重置）
- 修复输入框发送后 500ms 二次清空会吞掉用户立即开始的新输入
- 修复翻译/检查 API 完成后 abort 注册永久残留（模块级 Map 无界增长的内存泄漏）
- 修复 DXT 上传临时文件成功后不删除（每次上传泄漏一个文件）

**中危（边界 bug / 资源泄漏 / 安全）**
- `ConfigManager.subscribe` 返回解绑函数；划词助手反复开关不再累积 5 组配置订阅且 stop 清空预载窗口队列
- 修复主窗口重建时 webview `onBeforeSendHeaders` 重复注册累积
- MCP 截图 / 网络抓取 / 滴滴请求补 30s 超时（页面挂起不再永久阻塞）
- didi-mcp 由明文 `http://` + URL query 传 key 改为 **HTTPS + header 传 key**（杜绝 key 泄漏到日志/代理）
- MCP OAuth 超时后 `waitForAuthCode` 不再永久挂起（新增 `abort()`），端口占用时 `close()` 不再产生 unhandled rejection
- 代理配置并发时「静默丢失」改为「最新请求获胜」重放
- 移除 `abortTool` 上从未使用的 `IpcMainInvokeEvent` 参数（消除 `null as any` 类型谎言），并防住 IPC 直接绑定导致的参数错位回归
- 迷你窗口 `removeAllListeners` 改精准清理，不再误伤同通道其他监听
- 消息列表静默搜索标志改 `useRef` 持久；Markdown 流式内容含/不含 `<style>` 的渲染残留修复（移入 useMemo）
- 图片捕获字体样式由「追加」改「覆盖」并在 finally 移除（反复截图不再膨胀）

**死代码清理**
- 删除零引用 `buildGenerateTextParams`（仅 re-export 且只是包装）与 `extractFileContent`（0 调用）及连带失效 import

**依赖核查结论**：全仓无可移除的无用依赖——逐个 grep 验证所有候选（fuse.js/fuzzysort 不在 package.json、jest-styled-components 用于测试、code-inspector-plugin 用于 dev 构建等）均有真实引用。

**3. 质量验证**

- Vitest 全量：主进程 27 文件/328 测试、渲染进程 182 文件/2956 测试、AI 核心 11 文件/360 测试、共享包 4 文件/89 测试，**合计 3733 项全部通过（0 失败）**
- TypeScript Main / Web 对改动文件零错误（既有无关文件错误与基线一致）；oxlint 对全部改动文件 0 error
- 二次审查抓回 3 处自引入问题（`abortTool` IPC 绑定参数错位、OAuth close 日志类型、死代码遗留 import）并全部修复

## [1.8.3] - 2026-09-04

### 核心主题：桌面助手剪贴板挂件（历史/收藏/多类型）+ 侧边栏与主题体验升级 + 全仓审查修复

**1. 桌面助手新增第 5 个视图：剪贴板历史（轻量剪贴板工具，复用挂件窗口，零新增进程）**

- 后台常驻监听剪贴板变化（主进程轮询，内存/CPU 占用可忽略），窗口开关不影响记录，随时呼出历史都是全的
- 每条记录自动带**复制时间戳**（列表右侧 `MM-DD HH:MM`）与**类型识别**（文本/色号/富文本/图片/文件路径）
- 支持拖动窗口边框调整大小，位置/大小按视图独立记忆；点击条目一键复制回系统剪贴板，手动 Ctrl+V 粘贴

**2. 剪贴板五项核心功能（按需求逐条落地）**

- **收藏**：每条消息「★收藏」键（固定在「钉」键左侧），点击即收藏/取消；收藏的消息是最高优先级保护对象
- **收藏夹切换**：右下角「收藏夹」键，点一下只显示收藏、再点恢复全部，按钮文案随状态切换
- **清空（带确认）**：收藏夹键右侧「清空」键，弹出确认/取消两个键；确认后**只删除未收藏的消息**——★收藏的消息永不会被清空删除（弹窗文案明示）
- **时间戳 + 容量限制**：自动记录复制时间；「上限」设置面板可配**保留条数 + 保留天数**双上限（默认 500 条 / 30 天），防历史无限膨胀占用磁盘；收藏条目不参与任何清理
- **多数据类型**：纯文本、十六进制色号（#RGB/#RRGGBB/#RRGGBBAA，色块展示，点击复制色值）、富文本 HTML（完整保留原文可回贴格式）、RTF（完整保留）、图片（**原件完整保留** + 预览缩略图双文件，点击复制回原图）、文件/文件夹复制路径（Windows CF_HDROP）

**3. 侧边栏体验升级**

- 移除设置键下方的「桌面助手」按钮（改为仅快捷键呼出，界面更简洁）
- 底部【小程序/效率助手/打卡/知识库/AI助手】五个功能键支持**鼠标按住拖动换位**，顺序即时持久化，与「显示设置→侧边栏设置」共享同一份配置

**4. 主题系统扩展与跟随修复**

- 新增「米白」「白灰」两款**护眼浅色主题**（暖米色/冷灰白低饱和配色，正文对比度约 10:1，久看不累），主题选择器自动出现
- 修复桌面助手小窗主题色不跟随/恢复默认绿色的问题：主进程缓存最新主题 token，挂件创建即补发；挂件端启动主动拉取；后台窗口 rAF 被系统节流时以 setTimeout 兜底，三重保障

**5. 挂件窗口控制补齐**

- 顶栏新增「最大化/还原」按钮（无边框窗口系统级 maximize，自动铺满工作区并记忆还原位置）；切视图时自动先还原再应用视图尺寸，避免状态串扰

**6. 代码质量审查与修复（2026-09-04 全仓审计）**

- 修复：色号检测缺 `^` 锚点导致 URL（如 `https://x/#abc`）误判为色号（补回归测试锁定）
- 修复：剪贴板设置弹窗 CSS 遗留孤立 `}` 导致全量构建失败的隐患
- 修复：RTF 条目搜索弱匹配（输入单字母即命中全部 RTF）
- 上限设置弹窗改为弹性比例布局（输入框随窗口缩放自适应，不再超出界面）
- 清理全仓库 4 处 import 排序违规；恢复误删的 `APK开发方案.md`

## [1.8.1] - 2026-09-02

### 核心主题：知识库「三栏式智能工作台」UI 重构 + 重排模型（Rerank）+ 全仓过度工程清理

**1. 知识库详情页彻底重构（大屏全屏自适应，告别留白与四栏挤压）**

旧版四栏（知识库/文件/查询/内容）在大屏最大化时右侧大片留白、文件一两个时中间空旷难看。重构为**现代化三栏工作台**：

- **左侧**：知识库导航（模型标识、悬停删除确认、新建入口）
- **中间主舞台（Flex 撑满大屏）**：「智能语义召回调试工作台」——沉浸式提问框（Enter 快速检索、Shift+Enter 换行）→ 召回命中卡片列表（相似度百分比、来源页码/行号）→ 右侧**全景全文阅读器**（大字号、1.8 行高、一键复制、选中态高亮）
- **右侧（340px 固定）**：「文档资产抽屉」——导入文件/文件夹、刷新、就绪数/切块数/体积统计胶囊、按文件名实时过滤、紧凑文件卡片（格式专属彩色图标、处理状态、切块数），文件多少都不显空旷
- 新增**智能检索沙箱引导空态**（展示库模型信息与三步上手指引）；头部参数徽标实时展示切块/重叠/TopK/重排模型

**2. 新功能：重排模型（Rerank）可选，检索相关性显著提升**

- 模型服务中所有被识别为重排类型（`isRerankModel`）的模型，可在**新建知识库弹窗**（可选预选）与**知识库设置**（可随时更换、即时生效）中选择
- **检索链路**：BM25 + 向量双路 RRF 融合（候选池扩大 2 倍）→ 调用 OpenAI 兼容 `/rerank` 端点交叉编码精排 → 取 TopK
- 重排失败/无配置时**自动降级为 RRF 结果**，绝不阻断检索；清空选择即可关闭重排
- 支持 jina / qwen / cohere / dashscope 等 OpenAI 兼容 rerank 端点（Bearer 鉴权、60s 超时、响应双格式兼容）

**3. 过度工程清理（ponytail 全仓审计 + 修复）**

- `SearxngProvider` 移除 `@agentic/searxng` + `ky` 两个依赖，改为直连 axios（同文件曾 axios/ky 混用；顺带补 15s 搜索超时、URL 缺失防御、`basicAuthPassword` 类型收窄）
- 删除自研死文件扫描脚本 `scripts/find-dead-files.mjs`（正则误报率高，误判 24 个配置/声明文件；由 `tsgo noUnusedLocals` + 人工 review 替代）
- 清理 `filters.ts`（整段注释残留的 `getGroupedMessages` 副本 + 过时 import 注释 + 合并 lodash import）、`MessageWebSearch.tsx`（注释掉的死组件）
- `docs/OVERENGINEERING_REVIEW_2026-08-28.md` 同步标注脚本移除原因

**4. 代码审查（code review）修复**

| 问题 | 修复 |
|---|---|
| Dexie `update()` 跳过 `undefined` 属性，清空重排模型后旧值残留、重排仍生效 | 显式传入的重排字段归一化为空串 `''`（可正常写入覆盖），创建时同步 `?? ''`，与 `makeRerankModel` falsy 检查全链路闭环 |
| 新建知识库弹窗取消后 state 残留上次输入 | `onCancel` 时清空名称/嵌入模型/重排模型 |

## [1.7.3] - 2026-08-31

### 核心主题：修复生图助手「新建会话后无法生图 / 生成结果不可见」+ 全功能链路代码审计加固

**1. 根因修复：生图助手新建会话后生成结果看不见（P0）**

现象：新建会话后无法在其中生图；强行删除后仍看不到新图，但图片确实已生成并自动保存到默认目录。

根因是 **`HomePage` 把 assistant 整个对象存进了 `useState`，成为永不刷新的快照**：`addTopic` / `removeTopic` 经 Immer 会换掉 store 中的对象引用，快照的 `topics` 永远停在挂载那一刻；而 `PaintWorkspace` 恰恰用 `assistant.topics` 做会话归属守卫，于是新建的话题一律被判为「不属于本助手」。

```
新建话题 → Redux 已有、快照没有 → 守卫判定不属于本助手 → validTopicId = null
        → 内容区空态 + 输入区 topicId=null → 每次生成都再建一个孤儿话题
        → 图片照常落盘（回调与 UI 无关）→ 用户在当前会话里永远看不到
```
「历史列表能看到、点进去却空白」也由此而来——列表组件此前已自行回 Redux 取数，两个数据源不一致。

- **根治（B）**：`HomePage` state 只存 `activeAssistantId`，`activeAssistant` 改用 `useMemo` 从 Redux 派生；模块级缓存拆为 `_activeAssistantId` / `_activeAssistant`（后者仅作删除兜底）。
- **防御（A）**：新增共享约定 `hooks/useAssistant.ts` —— `resolveLiveAssistant`（纯函数）/ `useLiveAssistant`（hook 版）/ `resolveValidTopicId`（会话归属守卫，两个 Workspace 共用）。`PaintWorkspace`、`VideoWorkspace`、`AutomationWorkspace.RecordsView` 及两个历史列表统一改用实时助手。

**2. 顺带修掉：会话记录缺失时内容区永远转圈**

`PaintContent` / `VideoContent` 把 `!data` 一律当加载态渲染 `<Spin>`，但 `useLiveQuery` 首屏返回 `undefined`（真加载中）、查询结果为 `null`（**库中已无此会话**）。已拆分为 `data === undefined`（转圈）与 `data === null`（提示「会话不存在或已被删除」）。

**3. 全功能链路代码审计加固（`/code-review` 严格审计）**

| 问题 | 说明与修复 |
|---|---|
| **生成期间新建话题会吞掉结果**（4 处） | `PaintInputbar` / `PaintHistoryList` / `VideoInputbar` / `VideoHistoryList` 的 `handleCreateNewTopic` 均无 `isGenerating` 守卫。按钮虽 `disabled`，但 **`new_topic` 快捷键走同一入口、绕过了禁用**；切到新会话后在途结果仍写回旧会话，表现与本次 P0 完全一致。四处统一加拦截，两个「+」按钮加 `disabled` + 置灰 |
| **视频 `isGenerating` 无法跨组件共享** | 原为 `VideoInputbar` 局部 state，历史列表拿不到 → 提升到 `VideoWorkspace` 以 props 下发（生图侧本就走 Redux `paint.isGenerating`，无需改造） |
| **删除会话时造幽灵话题**（2 处） | 两个历史列表的 `handleDelete` 用 `getDefaultTopic()` 生成随机 id 话题（不在 db、不在 Redux），还会往 `newMessage` slice 写入永远清不掉的 topicId。改为从**剩余 topics** 挑下一个；没有剩余则不动 `activeTopic`，交给归属守卫判空态。两处同时补 `try/catch` + 错误 toast |
| **自动化工作台 5 处浮空 Promise** | `toggleEnabled` / `runNow` / `duplicate` / `remove` / `TaskForm.onSave` 均为 `void xxx()` 且无 `try/catch`，IPC 失败 = 未处理 rejection + 零反馈。全部补 `logger.error` + `message.error` |
| toast 配置字段 | `window.toast.error` 的正文项是 `description` 而非 `message`（`components/TopView/toast.tsx` 的 `ToastConfig`） |

**4. 审计中核实为「不是 bug」、避免误改的项**

图生图 UI 显示「1 张」而 `batchSize` 仍为 4（`fetchPaintGeneration` 走 `editImage` 分支，不传 batchSize，实际就是 1 张）；`videoService.onStatus` 整体覆盖 `metadata`（生成期只有 `progressText`，无损失）；`saveImageToDirectory` 不注册进内部 FileStorage（不重复占存储）；`persistRemoteImages` + `saveGeneratedImages` 不重复保存。

**5. 文档与测试**

- 新增回归测试 `src/renderer/src/pages/paint/__tests__/workspaceTopicGuard.test.ts`（8 用例，用**真实 reducer** 驱动纯函数守卫：新建放行 / 快照拒绝 / 连续新建 / 删除收缩 / 边界）。
- 开发者文档新增 `docs/wiki/06-数据存储与状态管理.md §6`「状态陷阱：assistant 快照 vs Redux 实时对象」，把上述约定写成强制规范；同步更新 `docs/wiki/04-渲染进程模块.md`。

**6. 质量验证**

- Vitest：renderer **174 个测试文件 / 2892 个测试全部通过**；shared 89、aiCore 360 全通过；main 25/26 文件通过（7 个 filesystem 用例失败为沙箱 `safe-delete` 对 `fs.rm` 的拦截，已用 `git stash` 在干净工作区复跑确认为**改动前既有**，main 项目只含 `src/main/**` 与本次改动无交集）。
- TypeScript Main / Web 全量类型检查零错误；Biome 格式与 lint、ESLint、oxlint 对全部改动文件 0 error。

## [1.7.2] - 2026-08-29

### 核心主题：打卡 TAB「自然年统计」新模块 + 打卡页排版与 UI 重设计 + 全仓代码审计加固

**1. 新功能：打卡「自然年统计」模块（按习惯 · 按自然年）**
- 统计视图新增【自然年统计】内容框（原「年度热力图」模块已移除）：名字栏 = 模块名 + 年份切换（创建年→今年，默认今年）+「共打卡 N 天」；下方为选中习惯的**整年 365/366 天 GitHub 风格热力图**。
- 习惯 chips 按 order 排序，点击即切换该习惯的年度热力图与计数；未满的自然年按今天截断（如 8 月 29 日统计 1/1~8/29，共 241 天），完成率分母沿用「跳过日不算应打卡日」口径。
- 格子三态：打卡 = 习惯主题色深格、跳过 = 同色浅格、未打卡 = 空白；今天加描边；鼠标悬停显示「8月2日 · 已打卡」。
- 数据层新增纯函数（`pages/habits/services/stats.ts`）：`yearWindow` / `yearlyCheckinStats` / `yearlyHeatCells`，组件禁止自算口径；TDD 交付，新增 11 个纯函数测试（闰年 366 格、年中创建、未满年截断、创建前空窗口、12-31 边界、skip 排除）+ 5 个组件测试。

**2. 打卡页排版与 UI 重设计**
- 趋势图重做：由「一根裸折线」升级为渐变面积填充 + 25/50/75 参考虚线 + 当日完成率标注。
- 完成率对比条增加表头（习惯 / 完成率 / 强度），修复强度指数列无说明的裸数字问题。
- 文字排版成体系：区块标题统一 eyebrow 风格（12px/600/字距/弱色），大数字统一行高与 tabular-nums。
- 防挤压修复：指标卡 `repeat(4, minmax(0, 1fr))`、热力图格子最小 14px + 窄窗横向滚动（原先 53 列会被压成细丝）。
- 细节：返回按钮胶囊化、月份标题两段式（年小月大）、「回到今天」仅非当前月显示、星期分布图卡片化 + 100% 基准虚线、习惯管理列表色点前置。

**3. 全仓代码审计加固（`/code-review` 严格审计）**
- **React Hooks 规则违规修复**：热力图 memo 化时一度把 `useMemo` 置于条件 return 之后，二次审查自抓并修正为全部 hooks 无条件调用。
- **memo 失效修复**：`allRecords.get(id) ?? { 新建 Set }` 每次渲染产生新对象，导致依赖它的 useMemo 每帧重建 366 格 → 改为模块级 `EMPTY_SETS` 单例。
- **浮空 Promise**：`ShortcutService` 截图快捷键补 `void`；`scripts/screenshot-smoke.js` 补 `.catch` 拒绝处理。
- **lint 配置根因修复**：`no-unused-vars` 开启 `varsIgnorePattern`/`argsIgnorePattern: '^_'`（下划线前缀 = 有意忽略的既有约定），消除 3 处误报 → **oxlint 由 5 警告降至 0 警告 0 错误**。
- 清理死导出 `monthTitle`（连带测试）；核查确认 10 个运行时依赖全部在用、无死文件、定时器与事件监听清理正确、Dexie v13 表结构与索引正确。

**4. 质量验证**
- Vitest：renderer 173 个测试文件 / 2884 个测试全通过；shared、aiCore 全通过；main 303 通过（7 个 filesystem 用例失败为沙箱 safe-delete 环境拦截，与代码无关）。
- TypeScript Main / Web 全量类型检查零错误；Biome 格式与 Oxlint 静态检查全绿。

## [1.7.1] - 2026-08-28

### 核心主题：全仓深度过度设计审查与瘦身重构（Ponytail Review & Audit）+ 原生化升级

**1. 手写包装原生化与标准库对齐**
- **UUID 生成原生化**：移除冗余的 `uuid()` 工具包装，全仓统一直接调用现代 Web/Node.js 原生标准 `crypto.randomUUID()`，调用链减少一层间接，执行效率更高。
- **对象属性判断原生化**：移除手写 `hasObjectKey()` 包装函数，全面迁移至 ECMAScript 原生 `Object.hasOwn()`。
- **延迟函数内联简化**：移除 `delay()` 手写封装，直接使用内联 `new Promise(resolve => setTimeout(resolve, ms))`，毫秒粒度更直观。
- **类名合并规范化**：移除 `classNames = clsx` 别名层，全仓组件统一直接 `import { clsx } from 'clsx'`。

**2. 核心服务脱离第三方冗余依赖（fs-extra 彻底剥离）**
- **原生 fs 升级**：`src/main/services/BackupManager.ts`（备份管理器）全面迁移至 Node.js 原生 `node:fs/promises` 与 `node:fs`。
- **依赖瘦身**：彻底从 `package.json` 及 `pnpm-lock.yaml` 移除 `fs-extra` 与 `@types/fs-extra`。
- **孤儿依赖清理**：清理无代码引用的 `react-player` 与 `tsx` 孤儿包。

**3. 全仓死代码深度清理（净减 1000+ 行）**
- **死逻辑/无用导出剔除**：删除 `formatPrivateKey`（83行）、`formatAzureOpenAIApiHost`、重复的 `getErrorMessage`、未调用的 `clearAllQueues`/`getTopicPendingRequestCount`、仅测试引用的 `getIntersection`、`updateFileCounts` 方法链、`getFileContent`、`getRawTopic`、废弃的 `Navbar.tsx`、死 barrel 桶文件等。
- **TopView 弹窗死字段清理**：移除全仓 26 处无读取的 `static topviewId = 0` 死字段。

**4. 重复架构合并与多窗口启动规范化**
- **弹窗家族重构**：`BackupPopup` 与 `RestorePopup` 深度合并为 `BackupRestorePopup.tsx`；`SearchPopup`、`TextFilePreview` 改为基于 `GeneralPopup` 的轻量化呈现，消除数百行样板代码。
- **多窗口引导统一**：抽象 `src/renderer/src/windows/bootstrap.ts`，统一多子窗口的 Keyv 初始化、Store 同步订阅与 Provider 容器。
- **错误与失败响应统一**：`BaseFileService` 统一收口 7 处失败响应模板；`FmRadio` 统一复用 `dedupStationsByUrl`。

**5. 严格质量与回归验证**
- 全仓 214 个测试文件、3644+ 单元与集成测试全部 100% 通过。
- Main 进程与 Web 渲染进程 TypeScript 类型检查零错误，Biome / Oxlint 规则全绿。

## [1.7.0] - 2026-08-27

### 核心主题：全新「习惯打卡（Habit Tracker）」TAB 工作台

- 详见 `release-notes-1.7.0.md`。


## [1.6.3] - 2026-08-26

### 核心主题：动感视频助手全面打通三家厂商 + 视频结果可复制/可下载/自动保存

**1. 新功能：添加提供商内置「视频生成」商家模板**
- 「添加提供商 → 提供商类型」下拉新增三项：`阿里云百炼 · 视频生成`、`火山豆包 · 视频生成`、`腾讯混元 · 视频生成`
  （内部统一以 openai 类型存储，不新增 ProviderType，零迁移成本）。
- 选中即自动预填服务商名称与官方 API 接入点（百炼 `dashscope.aliyuncs.com` / 火山
  `ark.cn-beijing.volces.com/api/v3` / 腾讯 `vclm.tencentcloudapi.com`），创建后仍可在设置页自行修改地址；
  表单下方实时显示该家的密钥格式提示（如腾讯的 `SecretId:SecretKey` 冒号格式）。

**2. 修复：腾讯混元视频接口参数全面过期（此前必然调用失败）**
- 按官方现行文档逐项核对并修正：域名 `hunyuan.tencentcloudapi.com` → `vclm.tencentcloudapi.com`；
  Action `SubmitHunyuanVideoJob/QueryHunyuanVideoJob` → `SubmitHunyuanToVideoJob/DescribeHunyuanToVideoJob`；
  Version `2023-09-01` → `2024-05-23`；补必填公共参数 `X-TC-Region`（默认 `ap-guangzhou`）。
- 提交/轮询字段对齐：返回 `TaskId` → `JobId`，状态 `Done/Fail/Processing` → `DONE/FAIL/RUN/WAIT`，
  结果 `VideoUrl` → `ResultVideoUrl`；图生视频图片字段改为官方 `Image: { Url | Base64 }` 结构。
- TC3 签名模块支持可选 region：仅附加 `X-TC-Region` 头，不参与签名计算（固定向量测试保持不变）。

**3. 修复：阿里云百炼视频生成的分辨率大小写与万相 3.x 双协议适配**
- resolution 档位自动归一化为大写 P（对话框 `720p` → 百炼要求的 `720P`），消除 `Input should be '1080P'...` 报错。
- 按模型代际路由请求协议：wan2.x-t2v/-i2v、wanx 系列沿用 `input.img_url`；wan3.x 全能参考系列改用
  `input.media` 数组（上传首帧图自动转为 `{ type: 'first_frame', url }`），并接入 `parameters.ratio` 宽高比。
- 服务端要求素材（`Field required: input.media`）时不再盲目去参重试，直接给出中文操作提示：
  「wan3.x 为参考生视频模型需上传图；纯文生请用 wan2.x-t2v 系列」。

**4. 改进：视频页模型选择移除命名白名单**
- 删除按模型名正则过滤的白名单（`config/models/video.ts` 及其 `isVideoModel`）：视频模型命名无统一规范，
  白名单会漏掉新模型（如 `wan3.0-video`）。现在用户添加的全部模型均可在视频页选择，选错模型时生成入口报错提示。

**5. 新功能：视频结果操作栏（复制 / 另存为 / 定位文件）+ 自动保存可见化**
- 生成成功的视频卡悬浮显示三个操作：复制视频链接、另存为…（系统保存对话框）、打开所在文件夹。
- 消息 metadata 补充记录 `fileName/filePath`，支撑另存与定位。
- 自动保存到「设置 → 图片保存路径」目录的结果改为 toast 明示（成功含目标路径，失败提示手动另存），
  不再静默吞掉失败。

### 测试与验证
- 相关测试 23 个文件 1064 用例全部通过；改动文件 TypeScript 类型检查零错误。

## [1.6.0] - 2026-08-22

### 核心主题：桌面助手快捷键 + 全仓死代码清理与启动/内存性能优化

**1. 新功能：桌面助手全局快捷键（默认 `Alt + ~`）**
- 设置 → 快捷键新增「桌面助手」条目，与其他快捷键一致支持自定义录入、单行重置、清除、启停开关、全量重置。
- 主进程注册为 **universal 快捷键**（`UNIVERSAL_SHORTCUT_KEYS`），主窗口失焦时仍可全局呼出/隐藏桌面助手挂件；
  handler 复用 `windowService.toggleMusicWidget()`（与托盘/设置页开关同一入口）。
- 老用户升级自动生效：redux-persist rehydrate 后 `mergeDefaultShortcuts()` 自动补入新条目，无需手动迁移。
- 新增单测：默认值断言（`['Alt', '`']` / editable / system）+ `convertShortcutFormat` accelerator 转换。

**2. 死代码清理（约 -700 行）**
- 删除零引用文件：`packages/shared/config/providers.ts`（5 个导出全仓无引用）、`packages/shared/anthropic/__tests__/index.test.ts`
  （随 `getSdkClient` 一并删除）、重复启动脚本 `start.cmd`（与 `start-dev.bat` 逐字节相同）、空目录
  `resources/binaries/win32-arm64`（项目仅面向 win-x64）。
- 删除 `getSdkClient()` 及其 OAuth 分支（`packages/shared/anthropic/index.ts` 172→63 行，生产代码仅用
  `buildClaudeCodeSystemMessage`）。
- 删除渲染层死 prompt（`config/prompts.ts` -330 行）：`AGENT_PROMPT`、`SUMMARIZE_PROMPT`、`SEARCH_SUMMARY_PROMPT`、
  `SEARCH_SUMMARY_PROMPT_KNOWLEDGE_ONLY`、`FOOTNOTE_PROMPT`、`WEB_SEARCH_PROMPT_FOR_ZHIPU/OPENROUTER`（含连带 dayjs import）。
- 删除其他零引用符号：`fetchNoteSummary`、`fetchAllActiveServerTools`（ApiService）、`selectActiveTodoInfo`+
  `ActiveTodoInfo`（messageBlock）、`SimpleFieldInputTool`、`hasTokenLanYunToken`、`hasBailianToken`、
  `deleteMessageFiles`、`moveProvider`、`isModernSdkSupported`、3 个 `is*Block` 类型守卫、`isThinkModelType`、
  `isServiceTier`、`isAwsBedrockAuthType`、`MdiLightbulbOn10`、`ZHIPU_RESULT_TOKENS`、`NOT_SUPPORTED_RERANK_PROVIDERS`、
  `ONLY_SUPPORTED_DIMENSION_PROVIDERS`、`builtinLangCodeList`、`validateMcpConfig`、`safeValidateMcpServerConfig` 等。
- 收紧可见性：`messageThunk.ts` 的 4 个文件内辅助函数去掉多余 `export`。
- 清理 `renderer/utils/api.ts` 的"向后兼容"re-export 层：6 个消费方改为直接从 `@shared/utils` /
  `@shared/aiCore/provider/utils` 导入；`hasAPIVersion`/`withoutTrailingSharp`/`formatAzureOpenAIApiHost` 确认全仓
  零消费者后随层删除。

**3. 性能优化：按需加载重组件（首屏 JS 与主进程常驻内存双降）**
- **`@e965/xlsx`（7.8MB）**：由 Markdown Table 静态链进首屏 bundle → 改为点击导出时 `await import`，
  空表格提前返回不触发加载。
- **rehype-mathjax（mathjax-full ~37MB 源码）**：与 KaTeX 双引擎原先同时静态加载 → 改为用户切换到 MathJax
  时才懒加载（useState+useEffect 预载）；默认 KaTeX 引擎保持静态，零延迟不受影响。
- **@aws-sdk/client-s3**：原经 `ipc.ts → BackupManager → S3Storage` 静态链在主进程启动即常驻 → S3Storage 重构为
  SDK 懒加载（模块级单例 Promise + `getClient()` 延迟创建 client），构造签名不变、BackupManager 6 个调用点零改动；
  未配置 S3 备份的用户完全不再加载该 SDK。
- **docx**：ExportService 顶层静态 import → 仅导出 Word 时动态加载（转换函数改为接收 docx 模块参数）。
- **music-metadata**：MusicService 静态 import → 读元数据时动态 import。

### 依赖治理（-2 直接依赖，lockfile -78 包）
- 移除 `react-player`：`MessageVideo` 仅用到 src/controls/currentTime/onReady，原生 `<video>` 元素全覆盖
  （onLoadedMetadata 在 src 变化时会重新 seek，行为比 react-player 单次 onReady 更正确）。
- 移除 `tsx`：无任何 script/文档/配置引用（vitest 依赖树内的 tsx 为独立 peer 解析，不受影响）。
- 复核确认保留：`pako` 在 devDeps 是打包契约（仅 renderer 使用、vite 内联；main 进程 external 仅限 dependencies 区）；
  dotenv/dotenv-cli 各有用途；全部 @types/* 均有真实消费。oxlint/eslint/biome 三工具分工明确非冗余。

### BUG 修复
- **修复 S3 懒加载失败缓存导致的永久失败**：动态 import 或 S3Client 构造失败后 rejected promise 被永久缓存，
  网络恢复/配置修正后所有 S3 调用仍失败 → `getClient()` 与 `loadS3Sdk()` 均改为失败时清除缓存允许重试
  （`===` 守卫防止并发场景误清后续新建的 promise）。
- **修复 listModels 测试 mock 缺陷**：`vi.mock('@shared/utils')` 部分 mock 缺 `importOriginal`，import 路径调整后
  15 例失败 → 补上真实模块展开。
- 修复删除死代码后暴露的 5 处未用 import（TS6133）；`console.error` 违反仓库 LoggerService 规范改回
  `loggerService.error`；4 处 `import()` 类型标注违反 oxlint consistent-type-imports 规则改类型别名+disable 注释。
- 安全卫生：`tests/apis/*.http` 中硬编码的本地 API token 替换为占位符。

### 测试与验证
- `pnpm typecheck`（node / web / aiCore）零错误。
- 全量测试 **206 文件 / 3582 用例通过**（8 skipped 与基线一致），较上版本净增用例。
- oxlint 6 warnings + 0 errors、eslint 0 errors（warning 均为存量且位于本次未触碰文件）。
- 死代码删除均经全仓 grep 二次验证零引用；lockfile 移除的 78 个包逐一核对均为被删依赖的传递依赖。

## [1.5.6] - 2026-08-21

### 核心主题：桌面挂件四合一（桌面助手）+ 本地音乐收藏按钮

**1. 桌面便签挂件并入音乐挂件，合并为四模块「桌面助手」小窗口**
- **合并方式**：以原音乐挂件窗口为宿主（沿用 `musicWidget.html` 入口、`MusicWidget_*` IPC 通道与
  `music-widget-state.json` 状态文件），便签/待办视图从 `widgets/sticky/` 原样迁入
  `widgets/music/NotesTodosView.tsx`（数据层仍为 Dexie 直读写，零新增 IPC、零新增依赖），
  删除便签挂件窗口及其全部外围代码（WindowService 控制器、`StickyWidget_*` IPC 通道、preload 命名空间、
  `stickyWidget.html` 构建入口、托盘/侧边栏/设置页双入口、开机自启双分支）。
- **四视图切换**：头部 `mode-btn` 单按钮替换为 4 图标切换组（本地音乐 / FM 电台 / 便签 / 待办），
  当前视图高亮；视图选择持久化（`localStorage['musicWidgetView']`，旧值兼容）。
- **关键防丢字设计**：4 视图**始终挂载、CSS 隐藏切换**（`.view-panel.hidden`），而非切换时卸载——
  便签 500ms 防抖草稿、`pagehide`/`visibilitychange` 落库兜底、关闭按钮「先冲刷草稿再关窗」全部保持原语义，
  杜绝「切视图/关窗丢字」回归；代价仅是常驻两个轻量 LiveQuery，可忽略。
- **窗口尺寸按视图自适应**：`WidgetWindowController` 新增 `setSize`（`setContentSize`，窗口本就
  `useContentSize:true`），新增 `MusicWidget_SetSize` IPC 与 preload `musicWidget.setSize`；
  切换视图时应用 per-view 记忆尺寸（默认 local/fm 380×220、notes 320×480、todos 320×440），
  手动拉伸按视图防抖回存（程序化 setSize 用 400ms 时间戳守卫，避免把默认值回写覆盖用户调整）。
- 托盘/侧边栏/设置页入口统一为「桌面助手」；开机自启兼容迁移（`music || sticky`，老用户配置不丢）。

**2. 本地音乐视图新增收藏按钮（歌曲名右侧 ☆/★）**
- **协议扩展**：`WidgetTrack` 增加 `favorite: 0|1`；`WidgetCmd` 增加 `{ a: 'toggleFavorite', id }`。
- **单一写入方**：收藏命令由主窗口侧 `widgetBridge.toggleFavoriteFromWidget` 统一处理——
  写 Dexie `music_tracks` → 收藏夹模式联动（取消当前曲收藏触发 `playerStore.markPendingReturn`，
  播完落回收藏池，与主窗口 `LocalMusicPlayer.onToggleFavorite` 完全同语义）→ 重载曲库 `setTracks`
  同步 `playerStore`（覆盖主窗口未开音乐页、LiveQuery 未挂载的场景）→ 状态广播回推挂件星标校准。
  挂件与主窗口共享同一 IndexedDB，收敛为单一写入方避免两端直接写库竞态；星标不做乐观更新，靠
  update 消息回推，杜绝 UI 与数据源不一致。
- **双向一致性链路**：挂件收藏 ⇄ 主窗口收藏均收敛到 `playerStore` 单一数据源，两端星标实时同步。

**3. 其他清理与优化**
- `electron.vite.config.ts` 移除 stickyWidget 构建入口，`manualChunks` 注释同步更新；
- `IpcChannel.ts` 删除全部 `StickyWidget_*` 通道（Theme 广播只发合并挂件）；
- 设置页「桌面便签挂件」「桌面音乐挂件」两个区块合并为「桌面助手挂件」；两个开机自启配置键
  （`stickyWidgetLaunchOnBoot` / `musicWidgetLaunchOnBoot`）保留读写兼容，UI 切换时同步写入两者。

### 测试与验证
- `pnpm typecheck`（node / web / aiCore）零错误；oxlint / eslint 零错误。
- 渲染层全量测试 **164 文件 / 2817 用例全部通过**；主进程 309 用例、共享层 96 用例全部通过。
- `electron-vite build` 完整构建成功：`musicWidget` 入口 bundle 32.6KB（四模块代码均在），
  无 antd 混入（`manualChunks` reactcore/lucide/vendor-dexie 隔离生效，挂件内存不回归）。

## [1.5.5] - 2026-08-21

### 核心主题：修复主题颜色切换失效 + 安全与隐私全面加固

**1. 修复「部分主题颜色无法切换」的严重 BUG**
- **根因**：`color.css` 中浅色变体选择器 `[theme-id='sky']`（特异性 0,1,0）与深色默认
  `[theme-mode='dark']`（特异性 0,1,0，源码顺序靠后）特异性相同。当 `theme-mode` 属性在切换
  时序中短暂残留为 `dark` 时，深色规则把 sky/pink/butter 全部覆盖成深灰绿 slate —— 表现为
  「粉色/蓝色/黄色无法切换，而绿色/灰色/深蓝正常」的不对称现象（deepblue 因 0,2,0 特异性幸免）。
- **修复（选择器对称化）**：
  - 浅色变体统一加 `[theme-mode='light']` 限定：`[theme-mode='light'][theme-id='sky'|'pink'|'butter']`
  - 深色默认补 `theme-id` 限定：`[theme-mode='dark'][theme-id='slate']`，与 deepblue 对称
  - deepblue 分支补全 11 个自包含变量（`--color-white`、`--color-text`、`--color-hover`、
    `--color-active`、`--glass-border`、`--glass-shadow`、`--chat-*`、`--color-highlight*` 等），
    避免改选择器后从 `:root` 继承浅色值导致深蓝背景下文字不可读
- **修复（JS 层时序加固）**：`ThemeProvider` 新增 `themeRef`（useRef 保存最新 mode/themeId），
  `ThemeUpdated` IPC 回调与主题 token 推送改从 ref 读取最新值，彻底消除闭包捕获过期值导致的属性残留。
- 验证：新增 5 个组件级测试（首次挂载、原子切换、深→浅回切无残留、事件重放用最新值）；Playwright
  真实 CSS 矩阵实验确认 6 主题切换全部正确、残留 dark 时兜底为 oasis 默认绿、deepblue 深色文本可读。

**2. 高危安全漏洞修复：`useBridge` 全量 API 暴露**
- **漏洞**：小程序桥 `useBridge` 原实现允许**任意 `file://` 页面**通过 postMessage 动态调用
  **整个 `window.api`**（含 `file.delete`、`fs.read`、`automation.sysFileWrite` 等敏感能力），
  且未校验 `event.source`。攻击者只需将自定义小程序指向本地恶意 HTML，即可读取/删除/篡改用户任意文件。
- **修复**：
  - 方法**白名单**：仅放行只读方法（getAppInfo/getDiskInfo/getSystemFonts/resolvePath/isPathInside 等）
    与受协议校验的 openWebsite；绝不放行 file 写删、fs、automation、backup、config.set、shell
  - **来源校验**：`event.source` 必须是当前文档内某个 `<webview>` 的 contentWindow，
    杜绝普通 iframe / 独立窗口 / 注入页面伪造调用
  - **结构校验**：type === 'api-call'、method 为字符串、args 为数组，任一不满足即静默忽略
- 验证：新增 9 个测试覆盖全部拒绝路径（敏感方法、非 webview 来源、非 file:// origin、非法结构、退订）。

**3. 中危修复：OAuth 回传缺少 origin 校验**
- **漏洞**：`oauth.ts` 中 4 个 `message` 监听（siliconflow / aihubmix / 302ai / aiionly）
  未校验 `event.origin`，任意网页可注入伪造的 API key。
- **修复**：各自加上官方域名 origin 校验，仅接受对应服务商域名回传。
- 验证：新增 4 个测试覆盖合法/非法 origin 双路径。

**4. 其他优化**
- `ThemeProvider` 主题 token 推送统一从 `themeRef` 读取最新 mode，消除挂件配色极端时序下的旧值推送。

### 测试与验证
- 新增 18 个单测（主题 5 + useBridge 9 + oauth 4）；renderer 全量测试 164 文件 / 2817 用例全部通过。
- `pnpm typecheck`（node / web）与 eslint 零错误。
- 隐私审查确认：无遥测/分析 SDK，日志本地存储无网络上报；已记录待后续评估项：
  主窗口 `webSecurity:false`、CSP `script-src *`、WebDAV/S3 密钥明文存储、IP 地区检测单次外传。

## [1.5.4] - 2026-08-21

### 核心主题：桌面随手便签与音乐播放双独立挂件 + 播放器架构全局化升级

**1. 新增桌面便签待办小挂件（Sticky Widget）**
- **极简独立入口与低内存常驻**：采用定制独立入口（零 Redux/零 Antd 冗余），单进程常驻内存仅 ~50-70MB，关闭即彻底销毁进程释放内存。
- **全功能复现与双向实时同步**：同源直接共享底层 Dexie 数据库，便签创建/修改（500ms 防抖自动保存）及待办事项新增/状态筛选/打勾完成毫秒级双向同步。
- **贴心速记兜底机制**：关闭窗口时自动冲刷未保存草稿，防止快速输入后直接关窗导致内容丢失。
- **桌面常驻控制**：支持一键置顶悬浮在全屏应用之上、一键锁定防止鼠标打字误触拖拽、自由八向拉伸与位置尺寸记忆。

**2. 新增桌面音乐播放小挂件（Music Mini Widget）**
- **纯控制器架构与零音频中断**：挂件作为轻量遥控器运行，100% 复用主窗口底层 `AudioEngine` 单例；关闭/打开挂件绝不打断音乐连贯播放。
- **本地音乐 + FM 电台双模式无缝切换**：
  - 本地模式：显示曲名、歌手、专辑文字信息，支持播放/暂停/切歌/模式切换/音量调节/拖动进度条，内置曲库歌单抽屉。
  - FM 电台模式：实时显示电台流连接状态与码率，展示电台网格快速换台。
- **高能效视觉呈现**：CSS 模拟律动频谱，播放时律动、暂停即静止，完全杜绝 Web Audio 跨进程高频分析带来的无谓 CPU 消耗。

**3. 核心重构：播放器大脑全局化（playerStore）**
- 将原挂载在页面组件 hook 内的播放状态机、曲目队列与 FM 连接逻辑彻底提升为模块级全局单例 `playerStore`。
- **修复主程序切页丢播放控制的历史隐患**：在主程序切换到 AI 聊天、设置或其他页面时，后台播放与全局控制均不丢失。
- 建立主进程中转的双向安全消息桥 `widgetBridge`，实现挂件命令秒级响应与播放进度限频平滑同步（4次/秒 + CSS 过渡）。

**4. 视觉与主题深度融合**
- **晨间绿洲设计语言对齐**：挂件全面适配主程序默认圆角、主色调（#10b981）、灰绿系柔和背景与渐变样式。
- **动态主题 Token 跨窗口广播**：在主程序切换内置 6 套主题时，挂件通过 IPC 实时同步接收 CSS 变量，外观配色与主程序完美统一。

**5. 快捷入口与开机自启体系**
- 侧边栏专属按键：左侧窗口控制栏新增便签与音乐专属图标，点击一键唤醒/关闭挂件。
- 系统设置中心：常规设置新增「桌面便签挂件」与「桌面音乐挂件」控制区块，支持独立开启/关闭及开机自动随软件启动。
- 系统托盘菜单：托盘右键菜单补全便签与音乐挂件唤起入口。

### 测试与验证
- 新增/更新单测：`playerStore` 状态机 12 例覆盖、`useLocalPlayer` 切页恢复用例、音频引擎单测等。
- `pnpm typecheck`（node / web / aicore）与 eslint / oxlint 全部零错误；全量测试 3568 项全部通过。

## [1.5.3] - 2026-08-21

### 核心主题：通知系统自定义提示音 + 全面 BUG 修复

**1. 通知系统升级：每个来源独立开关 + 自定义提示音（新增）**
- 设置 → 常规设置 → 通知：每个通知来源（通用对话助手 / 备份 / 自动化任务助手 / 灵感生图助手）新增「选择声音」按钮，位于开关左侧。
- 支持选择本地音频文件（MP3/WAV/OGG/M4A/FLAC/AAC，≤20MB），选择后立即试听；可一键清除恢复默认提示音。
- 未配置本地文件时使用软件内置柔和「叮」提示音（Web Audio 合成，无文件依赖，主窗口/后台都能播）。
- 新增「灵感生图助手」通知来源开关：生图完成且应用在后台时，弹出系统通知并播放对应提示音。
- 通知设置数据结构升级为「开关 + 声音」独立配置，老版本布尔数据自动迁移兼容，无需手动操作。

**2. 修复生图助手打不开的严重崩溃**
- 空会话的生图助手点击后崩溃：话题列表为空时 `activeTopic` 为 `undefined`，多处读取 `.id` 抛
  `Cannot read properties of undefined (reading 'id')`。已对所有 `activeTopic` 访问加判空保护
  （Topics / HomePage / TopicManageMode / useTopic）。

**3. 修复自动化任务偶发丢失**
- 主窗口不可用（应用退出中等）时，任务调度状态仍被消耗：一次性任务被永久关闭、周期任务触发点错位。
  改为先确认窗口可用再变更调度状态；窗口不可用时本次跳过，窗口内下次触发自动补上。

**4. 修复生图历史删除后列表不刷新**
- 删除生成记录后历史列表不更新：改用 Redux 实时读取最新助手数据驱动列表刷新（useLiveQuery 依赖更新）。

**5. 修复通知「双重发声」**
- 系统通知原本由操作系统再播一次默认提示音，与自定义提示音叠加成双重声音。
  已让系统通知静默（silent），声音统一由渲染进程按配置播放。

**6. 修复声音资源泄漏**
- 通知频繁触发时振荡器/增益节点堆积；选择声音文件时每次创建 AudioContext 不释放。
  均改为播放完毕后自动断开节点 / 关闭 context。

**7. 修复类型错误**
- 修复 `OscillatorNode.stopTime` 非标准类型导致 typecheck 报错的问题。

**8. 其他优化**
- 效率助手四宫格布局调整：左上 闹钟 / 右上 便签 / 左下 日历 / 右下 音乐（对调了左右功能块）。
- Windows 开发启动脚本重构：`start-dev.bat` 瘦身并迁移到 `node scripts/start-dev.js`，新增 `start.cmd`，启动逻辑统一。

### 测试与验证
- 新增/更新单测：通知服务拦截、声音选择工具、通知数据迁移、activeTopic 崩溃修复、自动化调度（AutomationService 28 例）。
- `pnpm typecheck`（node / web / aicore）与 lint 全部通过；相关模块 497 项测试全绿。

## [1.5.2] - 2026-08-20

### 核心主题：UI 细节优化与核心交互/便签 BUG 修复

本次版本针对桌面交互细节、图片生成历史管理、设置项展示以及便签模块的严重初始化 BUG 进行了集中排查与彻底修复。

**1. 修复左侧导航栏拉动小程序固定图标往右时多出边框的问题**
- 修复无边框毛玻璃布局下 `SidebarGlass` 样式在左侧导航栏模式下误挂载 `border-left` 的问题，仅在右侧导航栏模式下保留内侧分割线，彻底消除图标向右拖拽时左侧导航栏暴露多余边框的异常。

**2. 修复图片生成历史列表删除按键无反应的问题**
- 将历史记录项中的 `DeleteBtn` 从普通 `div` 重构为标准 `<button>`，补充 `pointer-events: auto` 与独立 `z-index`，并优化悬浮透明度与交互层级，确保点击删除时可靠触发删除并正确阻止冒泡。

**3. 设置-常规设置【关注】更名为【关于】并支持直达发布地址**
- 常规设置中底部信息分组名称由「关注」修正为「关于」。
- 点击「发布地址」由原先仅复制 URL 到剪贴板，优化为自动调用系统默认浏览器弹出 GitHub 发布地址网页（`https://github.com/HaiSeaman/cherry-studio-BB`）。

**4. 修复打开软件或切换 TAB 页自动新增空白便签的严重 BUG**
- 移除 `NotesPanel` 在空状态时自动插入空白便签的副作用逻辑，彻底解决每次软件冷启动或在「效率助手」与其他 TAB 页之间切换时误创建大量空白便签的问题。

### 测试与验证
- 全量单元测试：200 个测试套件，3542 个测试用例全部通过（`npm run test`）。
- 类型与代码检查：`pnpm typecheck`（node / web / aicore）与 `npm run lint` 全部通过。

## [1.5.1] - 2026-08-20

### 核心主题：AI 自动化任务改版 + 常规设置新增「关注」

本次把**自动化任务的执行配置从「绑定助手」改为「任务自包含」**：任务不再依赖某个助手，直接在任务里选模型、写提示词、勾 MCP，也更灵活可控。

**自动化任务编辑：执行助手 → AI 模型**
- 原「执行助手」下拉改为直接选择**软件里已配置的 AI 模型**（按服务商分组），不再需要先建助手再选。
- 新增**自定义提示词**输入框（选填）：为任务设定角色或思考方式，运行时作为系统提示词；留空使用默认。
- 原任务绑定的助手被删、或模型未设置，过去会导致任务跑不了；现在模型被删/服务商被删时运行会给出明确报错提示（引导重新选择），不再静默失败。

**自动化任务编辑：MCP 开关 + 任务级选择**
- 保留「启用 MCP 工具」开关，开启后会出现多选框，让你**明确勾选任务要使用的 MCP 服务器**（默认空选）。
- 勾选的服务器后来被停用/删除时，运行会自动跳过该服务器并在时间线记一条黄色「提示」，不再无声中断。

**自动化任务编辑：每周多选星期**
- 「每周定时」的星期从单选改成**多选**：可以一次设置周一、周三、周五等多个运行日（例如「每周一/三/五 08:00」），不用再为每个运行日各建一个任务。

**旧任务自动兼容（无需任何操作）**
- 老任务的每周单选星期自动转成多选；老任务（未选模型）运行时自动沿用原绑定助手的模型/提示词/MCP 配置。编辑保存一次后即转为新格式。

**常规设置新增「关注」**
- 常规设置 → 开发者模式下方新增「关注」分组：显示软件名 `cherry-studio-BB` 和当前版本号。
- 右侧「**发布地址**」按钮：一键复制 `https://github.com/HaiSeaman/cherry-studio-BB` 到剪贴板。

### 测试与验证
- 调度器与旧数据迁移新增/更新测试，`AutomationService` 单测 21 → 28 例全绿；`pnpm typecheck`（node/web/aicore）、eslint、oxlint 全部通过。

### 验证方式
```powershell
npx vitest run src/main/services/__tests__/AutomationService.test.ts
```

## [1.4.0] - 2026-08-19

### 核心主题：常驻内存大幅下降（资源优化重构）

本次版本聚焦**降低应用常驻内存与后台资源占用**，不动界面、不动操作习惯，纯性能优化。实测内存峰值从 **约 1.35GB → 约 0.8GB**（约 -40%，场景不同浮动），后台挂机 CPU 占用同步下降。

**为什么能省这么多**：旧版启动后会在后台常驻 4 个隐藏渲染进程（迷你窗口预加载 + 划词助手工具栏 + 划词动作窗口 + 系统保留渲染器），合计约 580MB，用户什么都没干也在烧内存。本次将大部分改为「首次用到时再创建」。

**删除预加载窗口（省 ~500MB）**
- 快捷助手迷你窗口：不再随启动预创建，改为首次唤出时创建（首唤约慢 0.5 秒，之后复用无感）。该预加载原本仅用于规避 macOS 窗口问题，Windows 上纯属浪费。
- 划词助手工具栏 + 动作窗口：同样改为首次划词时创建（首次慢 ~0.5 秒，之后复用）；启动即预建的两个渲染进程（约 320MB）消失。

**主进程瘦身（省 ~50-80MB）**
- 删除 93 行死代码：主进程的 `@napi-rs/canvas` DOMMatrix polyfill 实际无人使用（主进程从未加载 pdf-parse），连同依赖与打包配置一并移除。
- `officeparser`（Office 文档解析）、`jsdom`（网页文本提取）改为按需动态加载，不再随主进程启动常驻。
- 删除本地崩溃收集器 `crashReporter`（`uploadToServer: false`、无人查看），其常驻 crashpad 进程（约 39MB）不再拉起。

**后台节流恢复**
- 移除 `backgroundThrottling: false`（1.0 模板遗留）：窗口最小化 / 隐藏到托盘后，Chromium 恢复对隐藏页的定时器节流，后台 CPU 占用明显下降。闹钟有 90 秒补触发窗口兜底、正在播放音频的页面不受节流影响，功能不受损。

**小程序闲置回收**
- 新增：后台小程序闲置 30 分钟后自动销毁其 webview 进程（约 300MB/个），重开时自动恢复到关闭前页面。
- 正在播放音频/视频的小程序（如后台听歌）**永不回收**，不会打断播放。

**其他**
- 全量验证：`typecheck` 通过、3506 项测试全绿、构建产物确认动态依赖正确分包。
- 安装包进一步瘦身（移除 @napi-rs/canvas 原生模块）。

### 验证方式
```powershell
# 对比优化前后进程数与总内存
Get-CimInstance Win32_Process -Filter "Name='Cherry-Studio-BB.exe'" |
  Measure-Object WorkingSetSize -Sum |
  ForEach-Object { [math]::Round($_.Sum/1MB) }
```
优化后进程数由 9 个降至约 5 个。

## [1.3.2] - 2026-08-18

### 新增：截图「识别文字 / 翻译图片」

- 截图框选工具栏新增「识别文字」「翻译图片」两个按键：点击后自动将截图发送到快捷助手并交给多模态模型处理，无需再次确认。
- 快捷助手输入框新增同名快捷按钮：截图后或从外部复制图片粘贴进输入框时，点击即自动识别 / 翻译。
- 识别 / 翻译复用软件已配置的多模态 AI 模型（发图给模型），不引入额外 OCR 引擎。
- 技术实现：pnpm `patchedDependencies` 固化 `react-screenshots` / `electron-screenshots` 两个补丁，扩展截图工具栏与 `ocr` / `translate` 事件通道。

**修复 / 加固**
- 打包配置：`node-screenshots` 原生模块加入 asarUnpack（修复打包后截图功能不可用的问题）。
- 截图空 buffer 防御、快捷助手加载中防重复自动发送、无视觉模型时明确提示。

**其他**
- 修复全量 lint 中 14 个 import 排序 / `prefer-const` 错误。

## [1.3.1] - 2026-08-17

### 精简代码（重构 / 死代码清理，无功能变更）

本版本为纯"精简代码"优化：不新增功能、不改变界面与操作，全部为等价重构与不可达代码删除，低风险、无回归、用户数据零丢失。

**删除**
- 移除约 2900 行历史 Redux-persist 迁移函数（216 个，已不再运行），持久化版本压回基线 0。
- 删除约 500 行不再被引用的 `test_utils` 死代码群。
- 删除约 238 行不可达的 GitBash 死链路。

**重构 / 收敛**
- 将本地 / WebDAV / S3 三个备份管理器（约 620 行重复）合并为单一通用 `BackupManager` + thin wrapper。
- 收敛便签页重复代码：铃声展示名 `soundLabel` 去重、两套便签面板 9 个重复 styled 组件抽到设计系统层、本地音乐 / 便签两页设计系统单一化。
- 备份同步状态展示收敛为一个共享 `SyncStatus` 组件。
- 输入端工具条 12 处重复的 `<Tooltip>` 按钮外壳收敛为一个 `ToolActionIconButton`。

**带来的好处**
- 累计净删约 4500 行代码，包体积更小、加载更轻、启动更快。
- 单一事实来源：同类型 UI 与逻辑只维护一处，改一处全局生效。
- 三个备份来源、各工具按钮行为与可访问性更统一、更易维护。

**验证**
- `typecheck` 通过；相关单测全部通过；用户持久化数据零丢失。