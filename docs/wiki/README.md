# Cherry Studio BB · Code Wiki

> 本 Wiki 基于 2026-08 对仓库源码的静态分析生成，基线版本 **v1.6.1**（fork：`CherryHQ/cherry-studio` 的中文增强分支 `Cherry-Studio-BB`）。
> 2026-09 起随版本增量维护（闹钟 / 语音输入 / FM 电台 / 打包链路 / 知识库检索链路 / 桌面助手挂件等），当前对应 **v1.12.1**。

## v1.10.3 文档变更

| 文档 | 变更 |
|---|---|
| [01-项目概览](./01-项目概览.md) | 全局语音输入：快捷键写死 `Ctrl + \``、新增总开关；内嵌小程序：移除地区过滤 |
| [03-主进程模块](./03-主进程模块.md) | §2.6 语音输入：`KEYCODE_MAP` 的静默丢键坑、`CommandOrControl` 兜底、开关即 `voice_input.enabled` |
| [04-渲染进程模块](./04-渲染进程模块.md) | `pages/minapps/` 不再按地区过滤 + 「交换」二次确认；新增语音输入总开关条目 |
| [06-数据存储与状态管理](./06-数据存储与状态管理.md) | §1 新增「快捷键 / 小程序状态」：`mergeDefaultShortcuts` 升级特例、`selectVoiceInputEnabled`、已删除的死字段清单 |

## v1.11.0 文档变更（「电视」IPTV Tab 下线）

| 文档 | 变更 |
|---|---|
| [01-项目概览](./01-项目概览.md) | 移除「网络电视」产品定位与功能表条目；`/iptv` 并入已下线路由；Dexie schema 更正为 v17、persist 迁移模型更正为 v5 |
| [04-渲染进程模块](./04-渲染进程模块.md) | 移除 `/iptv` 路由行与 `pages/iptv/` 目录条目 |
| [06-数据存储与状态管理](./06-数据存储与状态管理.md) | persist `version` 4→5；移除 `iptvSettings` slice 条目与「IPTV 数据写入约定」；Dexie 版本 15→17，五张 `iptv_*` 表列入已废弃 |
| [07-依赖关系](./07-依赖关系.md) | 移除 `mpegts.js` / `iptv-playlist-parser`（`hls.js` 保留，仅服务 FM 电台） |
| [08-构建运行与测试](./08-构建运行与测试.md) | 移除「IPTV 模块测试约定」段落（测试目录 `pages/iptv/__tests__/` 已随模块删除） |

## v1.11.1 文档变更（知识库：检索链路收口 + 引用溯源 + 重建索引）

| 文档 | 变更 |
|---|---|
| [04-渲染进程模块](./04-渲染进程模块.md) | 路由表补 `/knowledge`；pages 目录新增 `pages/knowledge/` 条目（模块结构与多库融合说明） |
| [05-AI核心体系](./05-AI核心体系.md) | §4 消息链路补「知识库引用」环节（`transformMessagesAndFetch` → `attachKnowledgeContext`）与**三条硬约束**（只注入 system / 只在本次请求生效 / 图像模型跳过）、召回常量清单 |
| [06-数据存储与状态管理](./06-数据存储与状态管理.md) | `kb_bases` 字段明细与新增 `min_relevance`；`kb_search_index` **声明未落盘**的现状说明；`CitationMessageBlock.knowledge` 字段 |
| [08-构建运行与测试](./08-构建运行与测试.md) | 新增「知识库模块测试约定」（9 个测试文件覆盖范围 + 改切块须重建索引） |

## v1.11.2 文档变更（语音输入法体验修复：退格语义 / 卡顿 / 音频链路）

| 文档 | 变更 |
|---|---|
| [01-项目概览](./01-项目概览.md) | 版本号更正为 1.11.2；全局语音输入条目补 v1.11.2 修复要点；时间线补一条 |
| [03-主进程模块](./03-主进程模块.md) | §2.6 `textInserter`：**注入前必须先松开物理按住的修饰键**（否则退格会变成 Ctrl+退格 = 删一个词）、精确回声登记表；`focusGuard`：回声判据改为"登记表优先 + 时间窗兜底"，且回声 keyup 必须同时被按住检测忽略 |
| [04-渲染进程模块](./04-渲染进程模块.md) | 渲染端录音：采集首选 **AudioWorklet**（含自动回退）、抗混叠低通、**轮次编号 `sessionRef`** 取代布尔竞态开关；新增「语音输入进行中」订阅表与输入框关自动高度的联动 |

## v1.11.3 文档变更（效率助手排版 4:6 / 小程序去冗余按键 / 全面代码审查清理）

| 文档 | 变更 |
|---|---|
| [01-项目概览](./01-项目概览.md) | 版本号更正为 1.11.3；「效率助手」条目补详情页 4:6 排版说明；「内嵌小程序」条目补删除第三组窗口按键；时间线补一条 |
| [04-渲染进程模块](./04-渲染进程模块.md) | 路由表删除 `/apps/:appId` 行；`pages/minapps/` 条目补「顶部导航死分支已整条删除」；新增「效率助手详情页排版」与「渲染期副作用禁令」说明 |
| [06-数据存储与状态管理](./06-数据存储与状态管理.md) | 补 `HubAlarm.triggered` 为历史/展示兼容字段（仅写入不再读取，去重靠 `lastTriggerKey`） |

## v1.11.4 文档变更（全仓深度审查：18 BUG / 死代码清理 / 文档纠错）

| 文档 | 变更 |
|---|---|
| [01-项目概览](./01-项目概览.md) | 版本号更正为 1.11.4；**纠正 `ReduxService` / `StoreSyncService` 被误标 `@deprecated` 的说法**（源码无此标记，两者仍在承载 MCP 读取与跨窗口同步）；`/iptv` 历史条目改为「已下线」；时间线补 v1.11.4 一条 |
| [03-主进程模块](./03-主进程模块.md) | `ClipboardService` 补两处漏捕修复（序列号提交时机、淘汰后重置去重闸门）；`AutomationService` 补渲染层就绪握手、`runTaskNow` 返回值、`sysFileRead` 短读；`MCPService` 补 `closeClient` 先摘引用；`FileStorage` 补 ripgrep 参数单一出口 |
| [04-渲染进程模块](./04-渲染进程模块.md) | 删除 `/launchpad` 路由行与 `pages/launchpad/` 条目；`pages/notes/` 补响铃队列 `RingQueueItem` 与 `resume` 语义；`pages/knowledge/` 补切块防死循环；新增「异步竞态统一约定」「`useInPlaceEdit` 取消语义」「`InputbarCore` 拖拽清理」三条强制约定 |
| [06-数据存储与状态管理](./06-数据存储与状态管理.md) | §4 备份恢复补 `swapInRestoreDir()` 的原子交换流程与**禁止改回「先删后 rename」**的约束 |
| [07-依赖关系](./07-依赖关系.md) | 无变更（本版未增删任何依赖；21 个「疑似无用」包经核对全部为误报） |
| [08-构建运行与测试](./08-构建运行与测试.md) | 无变更（测试分组与命令均未调整） |

## v1.11.5 文档变更（桌面助手新增天气 TAB + 全仓死代码清理）

| 文档 | 变更 |
|---|---|
| [01-项目概览](./01-项目概览.md) | 桌面助手挂件条目补天气 TAB 与剪贴板挂件说明（六视图）；时间线补 v1.11.5 一条（该天气 TAB 已于 v1.12.1 移除） |
| [04-渲染进程模块](./04-渲染进程模块.md) | 无代码结构变更说明（清理项为无引用导出与重复实现合并） |

## v1.12.0 文档变更（内存优化：截图按需启动 / 快捷助手闲置销毁 / 小程序回收提速）

| 文档 | 变更 |
|---|---|
| [01-项目概览](./01-项目概览.md) | 时间线补 v1.12.0 一条（资源优化三项） |
| [02-整体架构](./02-整体架构.md) | 启动流程标注截图服务不再开机初始化、改为首次截图懒创建 |
| [03-主进程模块](./03-主进程模块.md) | `WindowService` 补 `MINI_WINDOW_IDLE_DESTROY_MS` 闲置销毁；`ScreenshotService` 补懒初始化说明 |
| [04-渲染进程模块](./04-渲染进程模块.md) | `pages/minapps/` 补后台闲置回收 30 → 10 分钟 |

## v1.12.1 文档变更（桌面助手精简为 4 视图 + FM 电台全量修复 + 全仓代码审查）

| 文档 | 变更 |
|---|---|
| [01-项目概览](./01-项目概览.md) | 版本号更新为 1.12.1；桌面助手挂件条目改为四视图（移除天气/剪贴板）；FM 电台补 121 台 / 48 路 HLS 与 v1.12.1 修复记录；时间线补 v1.12.1 |
| [02-整体架构](./02-整体架构.md) | 更正 `ReduxService` / `StoreSyncService` 说明（仍在正常使用，非废弃）；挂件关闭 `widget:closed` 通知 |
| [03-主进程模块](./03-主进程模块.md) | `ClipboardService` 标记为 v1.12.1 已整体移除（服务/纯逻辑/测试/IPC/Preload）；`WindowService` 挂件 `closed` 通知；`MusicService` 职责补全；移除 `ReduxService` / `StoreSyncService` 的 deprecated 误标 |
| [04-渲染进程模块](./04-渲染进程模块.md) | `pages/notes/` 补便签落盘/快照隔离/闹钟全局预加载；`pages/music/` 补电台数据修复、清空曲库清文件夹、搜索刷新、FM 超时；新增桌面助手挂件四视图与移除天气/剪贴板说明；补设置页挂件状态回查与主题 token 清理 |
| [06-数据存储与状态管理](./06-数据存储与状态管理.md) | 无变更（Dexie schema 仍为 v17，persist 仍为 v5；不改数据库结构） |
| [07-依赖关系](./07-依赖关系.md) | 无变更（未增删依赖；`hls.js` 仍服务 FM 电台） |
| [08-构建运行与测试](./08-构建运行与测试.md) | 补 v1.12.1 验证与打包记录（测试规模、FM 测试 7 文件 67 用例、1.12.1 产物） |

## 文档目录

| 编号 | 文档 | 内容 |
|---|---|---|
| 01 | [项目概览](./01-项目概览.md) | 项目定位、技术栈、仓库目录结构 |
| 02 | [整体架构](./02-整体架构.md) | Electron 三进程架构、启动流程、IPC 通信机制、数据流 |
| 03 | [主进程模块](./03-主进程模块.md) | `src/main` 入口、服务层、内置 MCP Server、关键类与方法 |
| 04 | [渲染进程模块](./04-渲染进程模块.md) | `src/renderer` 入口与路由、页面模块、服务层、Hooks |
| 05 | [AI 核心体系](./05-AI核心体系.md) | `packages/aiCore` 执行器/插件/Provider 扩展体系、渲染层包装、消息收发链路 |
| 06 | [数据存储与状态管理](./06-数据存储与状态管理.md) | Redux Toolkit / redux-persist、Dexie(IndexedDB)、跨窗口同步、备份恢复 |
| 07 | [依赖关系](./07-依赖关系.md) | 模块间依赖图、workspace 包关系、第三方关键依赖、patches |
| 08 | [构建运行与测试](./08-构建运行与测试.md) | 环境要求、开发调试、打包发布、测试体系、代码规范工具链 |

## 一图速览

```
┌─────────────────────────────────────────────────────────────┐
│                     Cherry Studio (Electron)                │
│                                                             │
│  Main 主进程 (src/main)          Renderer 渲染层 (src/renderer)│
│  ├─ index.ts 启动编排            ├─ React 19 + Redux Toolkit │
│  ├─ services/* 30+ 服务         ├─ pages/home 聊天工作台      │
│  ├─ ipc.ts IPC 注册中心          ├─ aiCore → @cherrystudio/ai-core
│  └─ mcpServers 内置MCP           ├─ Dexie (IndexedDB v17)    │
│                                 └─ 5 个 HTML 多入口窗口       │
│         ▲│ invoke/handle (IpcChannel 枚举, packages/shared)   │
│         │▼                                                   │
│  Preload (src/preload) — contextBridge 安全桥                 │
└─────────────────────────────────────────────────────────────┘
        packages/aiCore (@cherrystudio/ai-core, Vercel AI SDK v6 封装)
        packages/shared (@shared 别名共享源码：IpcChannel/常量/工具)
```

## 快速开始

```bash
# 环境：Node >= 24.11.1（以 engines 为准），pnpm >= 10
pnpm install
cp .env.example .env     # 性能/日志参数，非 API Key
pnpm dev                 # 开发模式（或 Windows 下双击 start-dev.bat）
pnpm build:win:x64       # 构建 Windows x64 安装包
```

详见 [08-构建运行与测试](./08-构建运行与测试.md)。
