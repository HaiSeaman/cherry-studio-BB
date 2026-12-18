# Cherry-Studio-BB v1.12.1

> **桌面助手精简为四个视图、内置 FM 电台 121 台全量修复，并完成一轮全仓代码审查与缺陷修复。**
> **Desktop Assistant slimmed to four views, all 121 built-in FM stations verified and repaired, plus a full-codebase review and bug-fix pass.**

---

## 中文简介

### 这次更新带来了什么

本版**不新增依赖、不改数据库结构、不新增功能入口**，覆盖安装后聊天记录、助手、模型配置、知识库、便签、待办、闹钟、打卡与音乐曲库等数据全部保留。

#### 1. 桌面助手挂件精简为 4 个 TAB

挂件顶栏现在只保留最常用的四个视图：**本地音乐 / FM 电台 / 便签 / 待办**。

- 移除低使用率的 **天气** 与 **剪贴板** 两个 TAB；
- 同时删除剪贴板背后的主进程常驻服务（原先启动即每 500ms 轮询系统剪贴板）、9 个 IPC 通道、Preload API 以及约 780 行专属样式；
- 系统本身的复制 / 粘贴不受影响，只是不再提供挂件内的剪贴板历史面板；
- 老版本若停留在天气 / 剪贴板视图，升级后会自动回落到当前播放源。

#### 2. FM 电台 121 台全量修复

对「国内 / 国外 × 综合 / 音乐」四大板块共 121 台内置电台逐台验证并修复：

- 修复 **31** 个失效源；
- 替换 **16** 个无法修复的电台为同类型可用电台；
- **13** 个蜻蜓 FM 电台切换为 HLS `.m3u8` 播放；
- 当前共 121 台，其中 **48** 路为 HLS 流（经 hls.js 播放）；
- 验证结果：119 台单次连通通过，2 个 qtfm MP3 源偶发响应慢（重试可通）。

#### 3. 全仓代码审查与缺陷修复

- 便签：修复清空内容后快速离开丢清空、切签丢字 / 串写、历史快照状态互相污染；
- 闹钟：应用启动即恢复闹钟音量并预加载自定义铃声；重复选择同一音频不再产生失效 id；试听切换与倒计时打断恢复的时间显示修正；
- 音乐：清空曲库同步清除已保存文件夹，避免自动重扫全部加回；FM 搜索刷新与暂停恢复超时修正；
- 挂件：FM 视图播放态修正、便签防抖竞态与监听器泄漏修复、进度条键盘 seek、挂件销毁后停止进度广播；
- 设置 / 主题：设置页挂件开关状态回查；移除未使用的主题 `mode` token。

#### 4. 验证

- 类型检查（node / web / aiCore）通过；
- oxlint 全仓 1297 文件 0 警告 0 错误；
- 完整测试：**260 个测试文件 / 3929 项通过 / 8 项跳过 / 0 失败**；
- Windows x64 安装版与绿色版已重新打包。

---

### 下载

- **安装版**：`Cherry-Studio-BB-1.12.1-x64-setup.exe`
- **绿色版**：`Cherry-Studio-BB-1.12.1-x64-portable.exe`

直接覆盖安装即可，**不需要卸载旧版，不需要重新登录，也不需要重新配置模型**。

### 升级后需要知道的两点

1. 桌面助手挂件只剩 **本地音乐 / FM 电台 / 便签 / 待办** 四个图标，天气与剪贴板 TAB 已移除；
2. 之前连不上的 FM 电台已全部重新验证修复，可直接重新点击播放。

**完整变更记录**：[CHANGELOG.md](../CHANGELOG.md)  
**详细发布说明**：[docs/release-notes-1.12.1.md](./release-notes-1.12.1.md)

---

## English Release Notes

### What's new in v1.12.1

This release adds **no new dependencies**, makes **no database schema changes**, and introduces **no new feature entry points**. All existing user data — chat history, assistants, model settings, knowledge bases, notes, todos, alarms, habits, and music library — remains fully compatible. Just install over the previous version.

#### 1. Desktop Assistant widget simplified to 4 tabs

The widget header now keeps only the four most-used views: **Local Music / FM Radio / Notes / Todos**.

- Removed the low-usage **Weather** and **Clipboard** tabs;
- Removed the always-on main-process clipboard service (previously polling the system clipboard every 500 ms from app startup), 9 IPC channels, the preload API, and roughly 780 lines of dedicated styles;
- System copy/paste is unaffected; only the in-widget clipboard history panel is gone;
- If an older version was left on the Weather or Clipboard view, it automatically falls back to the current playback source after upgrading.

#### 2. All 121 built-in FM stations verified and repaired

Every station in the four built-in boards (Domestic/Foreign × News/Music) was checked and fixed:

- **31** broken stream URLs repaired;
- **16** unrecoverable stations replaced with working stations of the same category;
- **13** Qingting FM stations switched to HLS `.m3u8` streams;
- Currently **121** stations in total, with **48** HLS streams played through hls.js;
- Verification: 119 stations passed on the first attempt; 2 qtfm MP3 streams are occasionally slow and pass on retry.

#### 3. Full-codebase review and bug fixes

- Notes: fixed losing a cleared note when leaving quickly, stale writes / lost text when switching notes, and cross-note snapshot state pollution;
- Alarms: alarm volume and custom ringtones are now restored/preloaded at app startup; re-selecting the same audio file no longer creates an invalid ID; preview interruption and resumed-alarm time display fixed;
- Music: clearing the library now also clears saved folders so an automatic rescan cannot re-add tracks; FM search refresh and paused-resume timeout fixed;
- Widget: corrected FM view playing state, fixed notes debounce race and listener leak, added keyboard seek on the progress bar, and stopped progress broadcasting after the widget window is destroyed;
- Settings / Theme: widget visibility switch now re-checks real window state on focus; removed the unused theme `mode` token.

#### 4. Verification

- Type checking (node / web / aiCore) passed;
- oxlint across 1,297 files: 0 warnings, 0 errors;
- Full test suite: **260 test files / 3,929 passed / 8 skipped / 0 failed**;
- Windows x64 installer and portable builds rebuilt with version 1.12.1.

---

### Downloads

- **Installer**: `Cherry-Studio-BB-1.12.1-x64-setup.exe`
- **Portable**: `Cherry-Studio-BB-1.12.1-x64-portable.exe`

Install directly over the old version — **no need to uninstall, log in again, or reconfigure models**.

### Two things to know after upgrading

1. The Desktop Assistant widget now shows only **Local Music / FM Radio / Notes / Todos**; the Weather and Clipboard tabs have been removed;
2. Previously unreachable FM stations have all been re-verified and repaired — simply click them again to play.

**Full changelog**: [CHANGELOG.md](../CHANGELOG.md)  
**Detailed release notes (Chinese)**: [docs/release-notes-1.12.1.md](./release-notes-1.12.1.md)
