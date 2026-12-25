# Cherry-Studio-BB v1.12.2

> **桌面助手小弹窗顶栏去掉无用的「最大化 / 打开主程序」按钮，并完成一轮全仓代码审查与缺陷修复。**
> **Removed the useless Maximize / Open Main buttons from the Desktop Assistant widget header, plus a full-codebase review and bug-fix pass.**

---

## 中文简介

### 这次更新带来了什么

本版**不新增依赖、不改数据库结构、不新增功能入口**，覆盖安装后聊天记录、助手、模型配置、知识库、便签、待办、闹钟、打卡与音乐曲库等数据全部保留。

#### 1. 桌面助手小弹窗顶栏精简

挂件顶栏只保留真正有用的 4 个窗口按钮：**置顶 / 锁定 / 最小化 / 关闭**。

- 移除「最大化」与「打开主程序」两个占位置又没实际作用的按钮；
- 一并清理背后的 Preload API、3 个 IPC 通道、主进程处理函数、`WindowService` 最大化方法以及侧边栏跳转监听；
- 挂件窗口改为不可最大化，并禁用旧状态文件的最大化恢复，避免升级后窗口卡在最大化无法还原；
- 打开主程序仍可通过主窗口、托盘或桌面快捷方式完成。

#### 2. 挂件窗口稳定性

- 页面首帧未就绪时不再提前显示白窗；
- 挂件打开瞬间不再闪「未连接主程序」；未连接时每 2 秒自动重试，覆盖开机自启与主窗口重载场景；
- 主题拉取增加失败容错。

#### 3. 快捷助手 / 划词动作：暂停真正生效

- 快捷助手与划词动作弹窗（通用动作 / 翻译）此前点暂停只是停止转圈，后台请求仍在继续；现在注册了中止控制器并传入请求信号，暂停 / Esc 会真正中断生成；
- 修正快捷助手错误消息状态被误标为「成功」的问题。

#### 4. 音乐 / FM 播放修复

- 听 FM 电台时清空本地曲库或删除本地当前曲，不再把正在播放的电台停掉 / 顶掉；
- 单曲循环 + 收藏夹模式下取消当前曲收藏后，播完正常切回收藏池；
- 挂件 FM 在主窗口从未打开音乐页时也能自动切台与统计连续失败。

#### 5. 便签 / 待办 / 打卡

- 主窗口便签编辑器会跟随桌面挂件对同一条便签的外部修改，陈旧草稿不再在切签时覆盖外部内容；
- 待办快速连点不再状态错乱或重复计入活跃度；
- 打卡数据导入 JSON 增加二次确认（整体替换不可撤销）。

#### 6. 其他修复

- 截图启动失败时恢复被临时隐藏的快捷助手窗口；
- 修复一处测试文件导入顺序 lint 报错。

#### 7. 验证

- 类型检查（node / web / aiCore）通过；
- oxlint 全仓 1297 文件 0 警告 0 错误；eslint 0 错误（仅 6 条既有 Hook 依赖警告）；
- 完整测试：**260 个测试文件 / 3933 项通过 / 8 项跳过 / 0 失败**；
- Windows x64 安装版与绿色版已重新打包。

---

### 下载

- **安装版**：`Cherry-Studio-BB-1.12.2-x64-setup.exe`
- **绿色版**：`Cherry-Studio-BB-1.12.2-x64-portable.exe`

直接覆盖安装即可，**不需要卸载旧版，不需要重新登录，也不需要重新配置模型**。

### 升级后需要知道的两点

1. 桌面助手挂件顶栏只剩 **置顶 / 锁定 / 最小化 / 关闭** 四个按钮；
2. 快捷助手与划词动作弹窗的暂停按钮现在会真正停止后台生成。

**完整变更记录**：[CHANGELOG.md](../CHANGELOG.md)  
**详细发布说明**：[docs/release-notes-1.12.2.md](./release-notes-1.12.2.md)

---

## English Release Notes

### What's new in v1.12.2

This release adds **no new dependencies**, makes **no database schema changes**, and introduces **no new feature entry points**. All existing user data — chat history, assistants, model settings, knowledge bases, notes, todos, alarms, habits, and music library — remains fully compatible. Just install over the previous version.

#### 1. Desktop Assistant widget header simplified

The widget header now keeps only the four useful window buttons: **Pin / Lock / Minimize / Close**.

- Removed the useless **Maximize** and **Open Main** buttons;
- Cleaned up the backing preload APIs, 3 IPC channels, main-process handlers, `WindowService` maximize method, and the sidebar navigation listener;
- The widget window is no longer maximizable, and restoring a maximized state from old state files is disabled so it can never get stuck maximized without a restore button;
- Opening the main app is still available via the main window, tray menu, or desktop shortcut.

#### 2. Widget window stability

- No more white-flash window shown before the first frame is ready;
- No more "Not connected" flash when the widget opens; it retries automatically every 2 seconds while disconnected, covering auto-start and main-window reload races;
- Theme token fetching now handles failures gracefully.

#### 3. Quick Assistant / Selection Action: pause now really aborts

- Previously, pausing in the Quick Assistant or Selection Action windows only stopped the spinner while generation continued in the background; they now register an abort controller and pass the signal to the request, so Pause / Esc really cancels generation;
- Fixed the Quick Assistant error message status being wrongly marked as "success".

#### 4. Music / FM playback fixes

- Clearing the local library or deleting the current local track while listening to FM no longer stops or hijacks the radio playback;
- In single-loop mode with the favorites pool pending, finishing a non-favorite track now returns to the favorites pool instead of looping it again;
- Widget FM now auto-advances and counts consecutive failures even if the main window has never opened the music page.

#### 5. Notes / Todos / Habits

- The main-window note editor now follows external edits to the same note made from the Desktop Assistant widget; stale drafts no longer overwrite external changes when switching notes;
- Rapid double-clicks on a todo no longer produce inconsistent state or duplicate activity counts;
- Importing a habits JSON backup now asks for confirmation (it replaces all existing data irreversibly).

#### 6. Other fixes

- Restores the temporarily hidden Quick Assistant window if starting a screenshot capture fails;
- Fixed an import-order lint error in a test file.

#### 7. Verification

- Type checking (node / web / aiCore) passed;
- oxlint across 1,297 files: 0 warnings, 0 errors; eslint 0 errors (only 6 pre-existing hook dependency warnings);
- Full test suite: **260 test files / 3,933 passed / 8 skipped / 0 failed**;
- Windows x64 installer and portable builds rebuilt with version 1.12.2.

---

### Downloads

- **Installer**: `Cherry-Studio-BB-1.12.2-x64-setup.exe`
- **Portable**: `Cherry-Studio-BB-1.12.2-x64-portable.exe`

Install directly over the old version — **no need to uninstall, log in again, or reconfigure models**.

### Two things to know after upgrading

1. The Desktop Assistant widget header now only shows **Pin / Lock / Minimize / Close**;
2. The Pause button in the Quick Assistant and Selection Action windows now truly stops background generation.

**Full changelog**: [CHANGELOG.md](../CHANGELOG.md)  
**Detailed release notes (Chinese)**: [docs/release-notes-1.12.2.md](./release-notes-1.12.2.md)
