# Cherry-Studio-BB v1.13.0 Release Notes

## 核心主题：下线语音输入 / 快捷短语 / 打卡 + 全仓 P0 稳定性与安全修复 + 生图 / 生视频排版优化

> ⚠️ **升级前务必先备份**：本版数据库从 **v17 升级至 v18**，将永久删除 `quick_phrases`（快捷短语）、`habits`（打卡习惯）与 `habit_records`（打卡记录）三张表；界面持久化配置从 **v5 升级至 v6**，移除侧边栏 `habits` 入口与输入栏工具 `quick_phrases`。上述三项功能的数据升级后**不可恢复**；另外，自动化任务 `AutomationService` 改为默认拒绝模式，升级后若原有任务未配置输出目录或关联文件目录，需要重新指定目录后才能读写本地文件。

本次变更规模：**140 个代码文件（+836 / -10,776 行，删除 64 个文件、修改 76 个文件）**，加上开发者文档与版本发布记录更新。

---

## 一、下线三个不再使用的模块

### 1. 语音输入模型（`voiceInput`）

- 删除主进程语音识别与打字注入链路（`src/main/services/voiceInput/` 全部文件及单测）、共享配置（`packages/shared/config/voiceInput.ts`）、音频采集脚本（`src/renderer/public/voiceCapture.worklet.js`）、渲染层 Hook（`useVoiceInput.ts`）以及设置页卡片和弹窗（`voiceInputFields.ts`、`VoiceInputSettingsPopup.tsx`）。
- 卸载不再使用的原生依赖：`koffi`、`uiohook-napi`（同步移除 `electron-builder.yml` 中的 `koffi`/`@koromix` 解包规则、`pnpm-workspace.yaml` 中的 `uiohook-napi` 配置以及 `scripts/before-pack.js` 中的 `copyKoffiNativeBinding`）。
- 清理 `ConfigManager`、`ShortcutService`、`src/main/ipc.ts`、`src/preload/index.ts`、`IpcChannel.ts`、`store/shortcuts.ts`、`i18n/label.ts`、`InputbarCore.tsx` 与 `utils/input.ts`（删除 `resolveTextareaAutoSize`）。
- `mergeDefaultShortcuts` 新增 `if (!def) continue`，老用户升级时会自动清掉已废弃的语音输入快捷键。

### 2. 快捷短语（全局设置页 / 输入栏工具 / 数据库表）

- 删除 `QuickPhraseSettings.tsx`、`QuickPhraseService.ts`、`quickPhrasesTool.tsx`、`QuickPhrasesButton.tsx`，清理 `SettingsPage.tsx`、`Inputbar/tools/index.ts`、`store/inputTools.ts`、`types/chat.ts`、`QuickPanel/types.ts`、`NavigateTool.tsx`。
- **特别保留**：`src/renderer/src/types/index.ts` 中的 `QuickPhrase` 类型接口以及 `Assistant.regularPhrases` / `AssistantRegularPromptsSettings.tsx`（助手常用提示词）仍被正常使用，本次**没有**删除。
- `store/migrate.ts` 自动从老存档 `inputTools.toolOrder`（显示/隐藏列表）中剔除 `quick_phrases`。

### 3. 打卡（Habit Tracker）

- 整目录删除 `src/renderer/src/pages/habits/`（21 个文件）。
- 清理 `/habits` 路由、`Sidebar.tsx`、`SidebarIconsManager.tsx`、`config/sidebar.ts`（默认侧边栏改为 **AI 助手 / 小程序 / 效率助手 / 知识库** 4 个入口）和 `SidebarIcon` 类型。
- 数据库 Dexie 新增 **v18** 删除 `quick_phrases`、`habits`、`habit_records` 三张表；`redux-persist` 升至 **v6**，将 `habits` 加入 `DEPRECATED_SIDEBAR_ICONS` 并停止在迁移中自动补回。

> 说明：`src/main/utils/zh-cn.json` 属于大型历史遗留词典，其中少量旧 `quickPhrase` 词条未改动，不影响运行。

---

## 二、生图与生视频模块修复与排版对齐

### 灵感生图（`paint`）

- **修复多服务商同名模型串用**：`lastGeneration` 记录从 `modelId` 改为 `modelUniqId`（含服务商标识）。
- **交互与提示**：优化提示词期间禁用按钮；非 Gemini 模型切换到自定义比例时，自动把 `resolutionTier` 从 `'auto'` 切为 `'1K'` 并弹出提示；输入框支持 `Enter` 提交（跳过 `Shift+Enter` 和中文输入法组字）。
- **排版与无障碍**：按钮行允许自动换行（`flex-wrap: wrap`）；预览关闭按钮与操作按钮改为语义化 `<button type="button">`，补齐 `:focus-within` 显示和 `focus-visible` 焦点轮廓。
- **历史列表更准确**：计数和缩略图仅统计成功（`SUCCESS`）的图片块，缩略图倒序查找最后一张非空图片。
- **流式与 Gemini 参数**：`onChunkReceived` 支持异步并等待执行完毕，更新前先检查块是否存在（不再用空 `catch {}` 吞掉异常）；Gemini 图生图分支补传 `imageSize` 与 `personGeneration`。
- **多图与停止状态**：`ImageBlock.tsx` 在停止生成（`PAUSED`）时显示「已停止生成」提示而非空白；多图容器改为 `display: flex; flex-wrap: wrap; gap: 12px;`。

### 视频生成（`video`）

- **切换页面不丢生成锁**：`isGenerating` 从组件内部状态迁至 Redux 瞬态字段 `state.runtime.videoGenerating`。
- **视频专属提示词优化**：`config/paint.ts` 新增 `VIDEO_ENHANCE_PROMPT`，`enhancePrompt(content, 'video')` 使用视频模板并正确处理非累积流式文本（`TEXT_DELTA`）。
- **排版对齐与竖屏限高**：输入区限制为 `max-width: 900px; margin: 0 auto` 居中对齐；按钮行支持换行并使用 `ActionButtonRight`（`margin-left: auto`）替代脆弱的 `button:last-child`；关闭按钮补 `aria-label`；视频播放器限高为 `width: auto; max-width: min(640px, 100%); max-height: min(520px, 56vh);`，避免竖屏视频撑满整个窗口。
- **状态稳定与安全**：轮询时记录 `currentState`，不再每 3 秒在「排队中 / 生成中」间来回闪烁；`onStatus` 仅在 `PENDING` 状态更新进度文案并合并已有 `metadata`；`arkVideo` / `dashscopeVideo` 仅在用户主动中止（`isAbortError`）时才向远端发取消/删除请求；阿里云下载域名白名单收紧为精确 `DASHSCOPE_HOSTS` 或 `.maas.aliyuncs.com`。

---

## 三、文件回收、聊天流式、知识库、闹钟与界面修复

- **文件回收去重（不误删、不漏删视频）**：`FileManager.ts` 新增 `extractBlockFileIds` 与 `deleteFileIds`，按消息块内 `Set` 去重（防止同一文件被 `block.file` 与 `metadata.generatedFiles[0]` 重复扣减），并覆盖 `IMAGE`、`FILE` 与 `VIDEO` 的 `metadata.fileId`；`useTopic`、`HomeWindow`、`DexieMessageDataSource`、`messageThunk` 全部统一复用。
- **数据库与消息顺序更安全**：`DexieMessageDataSource.fetchMessages` 不再自动创建幽灵空话题；`deleteBlocks` 改为先删数据库记录、再删物理文件。`messageThunk.ts` 补 `await callbacks.onError?.(error)`，`resendMessageThunk` 与 `regenerateAssistantResponseThunk` 改为先中止当前生成并等待队列结束再重置/清理，原模型与提及改按 `getModelUniqId` 判断，重发删除+更新放入同一 Dexie 事务。
- **流式回调串行执行**：`StreamProcessingService.ts` 用 `pendingQueue` 串行化异步分块回调，并将回调返回类型放宽为 `void | Promise<void>`（消除 25 条 `oxlint` `await-thenable` 告警）。
- **知识库重建不丢旧数据**：`KnowledgeService.rebuildBase` 不再一开始就清空整库 `kb_chunks`，改为单个文件向量化成功后在事务内原子替换该文件切块（`bulkAdd` 失败回退 `add`）；某个文件失败时保留它的旧切块。
- **闹钟不再被倒计时吞掉**：`schedule.ts` 的 `alarmKey` 支持可选 `id`（保留旧 key 兼容）；倒计时响铃期间到达的闹钟自动标记 `resume: true`，关闭倒计时后重新响起。
- **细节修复**：`MessageVideo.tsx` 在缺少 `metadata.video` 时回退 `block.filePath` 不再崩溃；`ThinkingBlock.tsx` 增加 `userToggledRef` 尊重用户手动折叠/展开、改用墙上时钟消除计时漂移并将 `< 1000` 钳制改为 `< 100`；`store/index.ts` 将 Redux `devTools` 收紧为仅开发模式启用（`import.meta.env.DEV`）。

---

## 四、Electron 主进程安全与稳定性加固

- **自动化路径白名单收紧（`AutomationService.ts`）**：无授权目录时默认拒绝访问本地路径（fail-closed）；拒绝把盘符根目录与用户主目录加入授权目录；屏蔽写入扩展名新增 `.sh`、`.py`、`.command`；屏蔽目录新增 `~/.ssh`、`~/Library/LaunchAgents`；拦截 Windows 尾部点号及 NTFS 备用数据流 `:`。
- **文件存储与下载加固（`FileStorage.ts`）**：`renameDir` 使用 `path.basename(newName)` 并拒绝空值/`.`/`..` 防目录穿越；`downloadFile` 仅在无扩展名时根据 MIME 补后缀（避免 `clip.mp4.mp4`），等待写流 `'close'` 完成后再检查文件信息，失败时销毁写流并删除半成品文件。
- **备份安全（`BackupManager.ts`）**：归档写流增加 `output.on('error', reject)`；遇到指向 `sourceRootRealPath` 外部的符号链接改为跳过并记警告，防止敏感文件被打包上传至 WebDAV / S3。
- **WebView 权限与安全退出（`src/main/index.ts`、`src/main/ipc.ts`）**：`sanitizeWebviewPreferences` 强制 `webSecurity = true` 与 `allowRunningInsecureContent = false`；小程序 `persist:webview` 改为独立最小权限白名单（仅允许 `fullscreen`、`clipboard-sanitized-write`、`notifications`）；`before-quit` 检查 `event.defaultPrevented`（配合 `ipc.ts` 的 `prependListener`），取消退出时不会误毁划词/截图服务；`will-quit` 使用单次 `event.preventDefault()` 等待 `mcpService.cleanup()` 完成后再刷日志并退出。

---

## 五、测试与验证

- `pnpm exec oxlint --deny-warnings`（全部 53 个改动文件）：**0 警告 0 错误**
- `pnpm typecheck`（`node` / `web` / `@cherrystudio/ai-core`）：**全部通过**
- 分组单元测试：**233 个测试文件 / 3,655 项通过 / 8 项跳过 / 0 失败**
  - `scripts`：1 文件 / 4 通过
  - `main`：27 文件 / 328 通过 / 8 跳过
  - `renderer`：187 文件 / 2,884 通过
  - `aiCore`：13 文件 / 366 通过
  - `shared`：5 文件 / 73 通过
  - `streamCallback.integration.test.ts`：10 / 10 通过
- 打包产物（Windows x64）：
  - `Cherry-Studio-BB-1.13.0-x64-setup.exe`（安装版）
  - `Cherry-Studio-BB-1.13.0-x64-portable.exe`（绿色便携版）

---

## 六、升级说明

1. 升级前请先确认是否需要保留旧版中的 **快捷短语** 或 **打卡** 数据（Dexie v18 会永久删除 `quick_phrases`、`habits`、`habit_records` 三张表）。
2. 语音输入模型、全局快捷短语与打卡三个功能已整体移除，但**助手常用提示词**（`AssistantRegularPromptsSettings`）完整保留。
3. 自动化任务升级后若未配置输出目录或关联文件目录，需先配置目录后再允许读写本地文件。
4. 聊天记录、助手配置、知识库、便签、待办、闹钟、音乐曲库等其他数据**完全兼容**，直接覆盖安装即可。

**完整变更记录**：[CHANGELOG.md](../CHANGELOG.md)
