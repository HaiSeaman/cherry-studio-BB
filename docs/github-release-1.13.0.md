# Cherry-Studio-BB v1.13.0

> **移除语音输入 / 快捷短语 / 打卡三大模块，完成全仓 P0 稳定性与安全修复及生图 / 生视频排版优化。**
> **Removed Voice Input, Quick Phrases, and Habit Tracker modules, completed P0 stability & security fixes, and polished Image/Video generation layout and ergonomics.**

---

## 中文简介

> ⚠️ **升级前提醒（破坏性数据变更）**：本版数据库从 **v17 升级至 v18**，将永久删除 `quick_phrases`（快捷短语）、`habits`（打卡习惯）与 `habit_records`（打卡记录）三张表；持久化配置从 **v5 升级至 v6**，清理侧边栏 `habits` 入口与输入栏 `quick_phrases`。升级后上述三项历史数据不可恢复；另外自动化任务改为默认拒绝访问未授权本地目录，若老任务未配置目录需重新补设。其他数据（聊天记录、助手、模型配置、知识库、便签、待办、闹钟、音乐曲库）完全兼容，可直接覆盖安装。

### 这次更新做了什么（140 个文件，+836 / -10,776 行）

#### 1. 整体下线三个功能模块

- **语音输入模型**：删除主进程 `voiceInput`、音频采集 worklet、渲染层 Hook、设置页卡片与弹窗，并卸载原生依赖 `koffi`、`uiohook-napi`（同步清理打包解包规则与 `before-pack.js`）。
- **快捷短语**：删除快捷短语设置页、服务、输入栏工具与数据库表；保留 `QuickPhrase` TS 类型与「助手常用提示词」功能不受影响。
- **打卡（Habit Tracker）**：整目录删除 `pages/habits/`（21 个文件）、`/habits` 路由与数据库表；默认侧边栏收敛为 **AI 助手 / 小程序 / 效率助手 / 知识库** 4 个入口。

#### 2. 生图与生视频模块修复及排版对齐

- **生图**：重生成改为按 `modelUniqId`（含服务商）匹配模型，防止同名模型串用；优化提示词中禁用按钮；非 Gemini 模型切换自定义比例自动切至 `1K`；支持 `Enter` 提交（兼容中文输入法）；历史缩略图与计数仅取成功图片；Gemini 图生图透传 `imageSize` 与 `personGeneration`；停止生成（`PAUSED`）显示「已停止生成」提示，多图容器补齐换行与间距；按钮语义化并补键盘焦点轮廓。
- **视频**：`isGenerating` 上收至 Redux，切换页面不丢生成锁；新增视频专属提示词优化模板；输入区 900px 居中对齐、按钮行自动换行、播放器限高（竖屏不再撑满）；修复轮询状态每 3 秒闪烁、仅主动中止时才发远端取消、收紧阿里云下载域名白名单。

#### 3. 文件回收、聊天流式、知识库、闹钟与界面修复

- `FileManager` 新增 `extractBlockFileIds` / `deleteFileIds` 块内去重并覆盖视频文件回收；
- `DexieMessageDataSource` 不再自动建幽灵空话题，删块改为先删 DB 再删物理文件；
- `messageThunk` 重发/重生成改为先中止并等队列结束再清理，统一用 `getModelUniqId` 并加事务保护；
- `StreamProcessingService` 串行化异步分块回调；
- `KnowledgeService.rebuildBase` 改为单文件原子替换，失败时保留旧切块；
- 闹钟 `alarmKey` 兼容 `id` 且倒计时期间到达的闹钟自动恢复不丢失；
- 修复 `MessageVideo` 缺元数据崩溃、`ThinkingBlock` 手动折叠被覆盖与计时漂移，Redux `devTools` 仅开发模式启用。

#### 4. Electron 主进程安全与稳定性加固

- `AutomationService`：无授权目录时默认拒绝（fail-closed）；拒绝盘符根与用户主目录；拦截 `.sh` / `.py` / `.command`、`~/.ssh`、`~/Library/LaunchAgents`、尾部点号及 NTFS 备用数据流 `:`。
- `FileStorage`：`renameDir` 防目录穿越；`downloadFile` 避免重复后缀、等待写流关闭后再校验、失败清理半成品文件。
- `BackupManager`：补充写流错误监听；跳过指向源目录外的符号链接，防止敏感文件被打包上传。
- `main/index.ts` & `ipc.ts`：强制 `webSecurity: true` / `allowRunningInsecureContent: false`；小程序 `persist:webview` 使用独立最小权限白名单；取消退出时不误毁服务，`will-quit` 等待 MCP 清理完再退出。

#### 5. 验证

- `oxlint --deny-warnings`（全部 53 个改动文件）：0 警告 0 错误；
- `pnpm typecheck`（node / web / aiCore 三路）：全部通过；
- 分组单元测试：**233 个测试文件 / 3,655 项通过 / 8 项跳过 / 0 失败**。

---

### 下载

- **安装版**：`Cherry-Studio-BB-1.13.0-x64-setup.exe`
- **绿色版**：`Cherry-Studio-BB-1.13.0-x64-portable.exe`

**完整变更记录**：[CHANGELOG.md](../CHANGELOG.md)  
**详细发布说明**：[docs/release-notes-1.13.0.md](./release-notes-1.13.0.md)

---

## English Release Notes

> ⚠️ **Important Upgrade Notice (Breaking Data Change)**: Dexie upgrades from **v17 to v18**, permanently dropping `quick_phrases`, `habits`, and `habit_records`. `redux-persist` upgrades from **v5 to v6**, removing the `habits` sidebar icon and `quick_phrases` toolbar entry. Data in those three removed features cannot be recovered after upgrading. Additionally, `AutomationService` is now fail-closed when no authorized directories are configured — existing tasks without configured directories must specify them before accessing local files. All other data (chat history, assistants, model configs, knowledge bases, notes, todos, alarms, music library) remains fully compatible.

### Summary of Changes (140 files, +836 / -10,776 lines)

#### 1. Removed three modules

- **Voice Input**: Removed main-process `voiceInput` service, capture worklet, renderer hook, settings popup, and uninstalled native deps `koffi` and `uiohook-napi` (along with `electron-builder.yml` unpack rules and `before-pack.js` helper).
- **Quick Phrases**: Removed settings page, service, inputbar tool, and database table while keeping the `QuickPhrase` TypeScript interface and Assistant Regular Prompts intact.
- **Habit Tracker**: Removed `src/renderer/src/pages/habits/` (21 files), `/habits` route, and database tables; default sidebar icons are now `assistants`, `minapp`, `notes`, and `knowledge`.

#### 2. Image & Video generation fixes and layout polish

- **Image**: Keyed regeneration by `modelUniqId` (provider-aware); disabled enhance button while running; auto-switched non-Gemini custom ratios from `auto` to `1K`; added `Enter` submit (IME-safe); filtered history count/thumbnails to `SUCCESS` blocks; passed `imageSize`/`personGeneration` on Gemini edits; rendered `PAUSED` hint and flex-wrapped image grids; accessible `<button>` focus styles.
- **Video**: Moved `isGenerating` into transient Redux state; added `VIDEO_ENHANCE_PROMPT`; centered input bar at `900px` with wrapping controls; constrained vertical video height; prevented polling state flicker; cancelled remote jobs only on `isAbortError`; tightened DashScope download host allowlist.

#### 3. File cleanup, streaming, knowledge base, alarms & UI fixes

- Added `FileManager.extractBlockFileIds` / `deleteFileIds` with per-block dedup (including video `metadata.fileId`);
- Stopped `DexieMessageDataSource.fetchMessages` from creating ghost topics and deleted DB rows before physical files;
- Aborted/awaited topic queues before resend/regenerate reset, keyed mentions by `getModelUniqId`, and wrapped resend mutations in one transaction;
- Serialized async callbacks in `StreamProcessingService`;
- Replaced `KnowledgeService.rebuildBase` upfront wipe with atomic per-file replacement (preserving old chunks on failure);
- Made `alarmKey` id-aware and preserved alarms arriving during countdown ringing via `resume: true`;
- Fixed `MessageVideo` missing metadata crash, `ThinkingBlock` toggle override & timer drift, and gated Redux `devTools` to `import.meta.env.DEV`.

#### 4. Electron main-process security & shutdown hardening

- `AutomationService`: fail-closed when no authorized roots exist; blocks filesystem roots and home dir; blocks `.sh`/`.py`/`.command`, `~/.ssh`, `~/Library/LaunchAgents`, trailing dots, and NTFS ADS `:`.
- `FileStorage`: `path.basename` traversal guard in `renameDir`; `downloadFile` prevents double extensions, awaits stream close before `stat()`, and unlinks partial files on error.
- `BackupManager`: added `output.on('error', reject)` and skipped symlinks pointing outside `sourceRootRealPath`.
- `main/index.ts` & `ipc.ts`: enforced `webSecurity: true` / `allowRunningInsecureContent: false`; isolated minimal `persist:webview` permissions; guarded `before-quit` with `event.defaultPrevented` / `prependListener`; waited for `mcpService.cleanup()` in `will-quit` before exiting.

#### 5. Verification

- `oxlint --deny-warnings` across all 53 modified files: 0 warnings, 0 errors;
- `pnpm typecheck` (node / web / aiCore): passed;
- Test suites: **233 test files / 3,655 passed / 8 skipped / 0 failed**.

---

### Downloads

- **Installer**: `Cherry-Studio-BB-1.13.0-x64-setup.exe`
- **Portable**: `Cherry-Studio-BB-1.13.0-x64-portable.exe`

**Full changelog**: [CHANGELOG.md](../CHANGELOG.md)  
**Detailed release notes (Chinese)**: [docs/release-notes-1.13.0.md](./release-notes-1.13.0.md)
