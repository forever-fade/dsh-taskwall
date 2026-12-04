# TaskWall · 任务墙

[![CI](https://github.com/forever-fade/dsh-taskwall/actions/workflows/ci.yml/badge.svg)](https://github.com/forever-fade/dsh-taskwall/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

**本地优先的 DeepSeek Harness 工作任务管理插件。** 在左侧导航新增一个与「插件」「自动化任务」并列的 **任务墙** 页面：顶部搜索、右下角快速新建、便利贴纸墙、可交互甘特图、归档与回收站——所有数据保存在本机一个 JSON 文件里。

[English](README.md) | 中文

![任务墙预览：便利贴纸墙与甘特时间轴、归档统计](docs/preview.svg)

## 功能

- **全局面板**：左导航（与「插件」「自动化任务」并列），不依赖会话；
- **便利贴纸墙**：标题、正文、起止日期、六种颜色；完成、归档、删除；5 秒撤销（`Ctrl/⌘+Z`），Toast 悬停暂停；
- **可交互甘特**：拖动条体改期、拖左右边缘改起止、单击/双击编辑；日/周/月粒度；今天线；归档/回收站的完成/取消/删除标记；
- **归档与回收站**：均支持便签墙 + 甘特两种视图和统计；回收站**不自动清理**，只有手动「彻底删除/清空」才会移除；
- **搜索与整理**：搜索当前区域，按更新时间/创建时间/截止日期排序，记住每个区域的视图；
- **数据菜单**：导出完整 JSON、导入（预览后合并/替换）、从每日备份恢复、查看数据路径与计数；
- **本地优先、可审计**：无网络请求、无遥测、零第三方运行时依赖；任务文本按纯文本渲染，不执行 HTML。

## 安装

要求：**Node.js 24**、**pnpm 11**、DSH Desktop（已在 `0.2.2-rc.5` 验证）。插件尚未发布到 npm。

```powershell
git clone https://github.com/forever-fade/dsh-taskwall.git
cd dsh-taskwall
pnpm install
pnpm run build
```

然后在 DSH 打开 **Plugins → Add plugin**，选择克隆下来的目录并启用。Host 侧更新后需重启 DSH；客户端更新后刷新页面。左侧导航应出现 **任务墙**，与「插件」「自动化任务」并列。

## 使用

- 右下角 `+` 新建任务；点击便签编辑；
- 「完成」自动归档，「删除」进入回收站，两者都有撤销 Toast；
- 顶部切换「进行中/归档/回收站」和「便签墙/甘特」；
- 顶部「数据」菜单：导出、导入（先预览再合并/替换）、从每日备份恢复、数据与备份信息；
- 快捷键：`/` 搜索、`n` 新建、`Ctrl/⌘+Enter` 保存、`Esc` 关闭弹层、`Ctrl/⌘+Z` 撤销最近一次卡片操作。

## 数据位置

数据位于 `$DSH_HOME/taskwall/tasks.json`（Windows 默认 `%USERPROFILE%\.dsh\taskwall\tasks.json`）：

- `tasks.json`：进行中/归档/回收站共用的当前数据；
- `tasks.previous.json`：上一版，用于恢复；
- `backups/tasks-YYYYMMDD.json`：每日备份。

完整路径显示在页面底部和 **数据 → 数据与备份**。卸载插件**不会**删除该目录；导出 JSON 即完整备份。详见 [PRIVACY.md](PRIVACY.md)。

## 状态与限制

- 当前版本 **1.0.0**；GitHub：<https://github.com/forever-fade/dsh-taskwall>；
- 请按上面的源码方式安装；npm 发布计划从本仓库进行；
- V1 明确**不做**标签、优先级、子任务、重复任务、提醒、协作、云同步、AI 工具；
- 拖拽改期仅进行中可用；归档/回收站甘特只读；暂无依赖线；
- 数据为明文 JSON，共享电脑请开启磁盘加密；
- 目标 DSH Desktop `0.2.2-rc.5`，后续 DSH 版本的 slot/connection API 可能变化。

## 开发

```powershell
pnpm install
pnpm run typecheck
pnpm run build      # 生成 index.js（Host）与 client.js（Web bundle）
pnpm test
pnpm run check:docs
```

从 [文档索引](docs/README.md) 开始：架构、编码规范、测试、发布流程各自独立：

- [架构设计](docs/ARCHITECTURE.md)
- [编码规范](docs/CODING-STANDARDS.md)
- [测试与验证](docs/TESTING.md)
- [发布流程](docs/RELEASING.md)
- [CHANGELOG](CHANGELOG.md)

## 贡献

欢迎 Issue 与 PR。请先读 [贡献指南](CONTRIBUTING.md) 与 [行为准则](CODE_OF_CONDUCT.md)；安全问题请按 [SECURITY.md](SECURITY.md) 私下报告，不要开公开 Issue。

## 许可证

MIT，见 [LICENSE](LICENSE)。`icon.svg` 与 `docs/preview.svg` 为原创图形，采用同一许可证。
