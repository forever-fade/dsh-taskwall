# 编码规范（Coding Standards）

> 配套：[架构设计](ARCHITECTURE.md) · [测试与验证](TESTING.md)
> 适用范围：TaskWall 全部源码、测试、脚本与文档示例。规范是**评审清单**，不是建议。

## 1. 基本原则

1. **可读性优先于技巧**：代码是写给人看的，顺便给机器执行。
2. **纯函数优先**：核心逻辑（`shared/`）不依赖环境、可单测、可复用。
3. **边界处校验，内部靠类型**：外部输入（RPC、JSON 文件、导入）在边界做运行时校验；内部靠 TypeScript 保证。
4. **单一写路径**：任何状态修改必须表达为 `Command`，禁止在 UI/Host 里直接改任务对象。
5. **失败要显式**：预期内的失败用 `Result` 返回，不用异常控制流程；异常只留给「程序错误/不变量被破坏」。
6. **不引入不必要的抽象**：只抽象会变化的地方（见架构文档），不为「未来可能」写框架。

## 2. 语言与工具链

| 项 | 规定 |
|---|---|
| 语言 | TypeScript，`"type": "module"`，ES2022 目标 |
| `tsconfig` | `strict: true`、`noUncheckedIndexedAccess: true`、`noImplicitOverride: true`、`noFallthroughCasesInSwitch: true` |
| `any` | **禁止**。边界用 `unknown` + 类型守卫/校验函数 |
| 构建 | `esbuild`（client bundle），Host 直接 ESM（不打包） |
| 测试 | Node 内置 `node:test` + `node:assert/strict` |
| 类型检查 | `tsc --noEmit`，CI 必过 |
| 格式化 | 统一 2 空格缩进、行宽 120、LF、文件末尾换行 |
| 运行时依赖 | **0 个**（React 由宿主提供） |

推荐 `tsconfig` 关键项：

```jsonc
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitOverride": true,
    "noFallthroughCasesInSwitch": true,
    "exactOptionalPropertyTypes": true,
    "verbatimModuleSyntax": true,
    "skipLibCheck": true
  }
}
```

## 3. 命名规范

| 对象 | 规范 | 示例 |
|---|---|---|
| 文件/目录 | kebab-case | `task-store.ts`、`sticky-note.tsx` |
| React 组件 | PascalCase（文件也 PascalCase） | `StickyNote.tsx`、`TaskDialog.tsx` |
| 函数/变量 | camelCase，动词开头 | `applyCommand`、`taskCount` |
| 常量/枚举值 | UPPER_SNAKE_CASE | `MAX_TASK_TITLE_LENGTH`、`DEFAULT_BACKUP_KEEP` |
| 类型/接口 | PascalCase，无 `I` 前缀 | `Task`、`StoreFile`、`CommandResult` |
| Hook | `use` 前缀 | `useTaskwall`、`useSearch` |
| 私有成员 | 无下划线前缀，用 `private` | `private readonly queue` |
| 命令 kind | camelCase | `create`、`emptyTrash` |
| RPC 方法 | camelCase | `snapshot`、`dispatch`、`export`、`import` |
| 错误码 | `taskwall/kebab-case` | `taskwall/invalid-input` |
| 本地化 key | 点分小写 | `wall.empty.title`、`trash.confirm.purge` |
| CSS 类名 | `tw-` 前缀 + kebab-case | `.tw-sticky-note`、`.tw-gantt-bar` |
| data 属性 | `data-tw-*` | `data-tw-view="wall"` |
| 测试文件 | `*.test.ts` | `reducer.test.ts` |

## 4. 类型与 API 设计

- **导出函数写显式返回类型**；内部短函数可推断。
- 用**判别联合**表达状态/结果，不用布尔组合：

```ts
// ✅
type SaveResult = { ok: true; revision: number } | { ok: false; code: ErrorCode }
// ❌
type SaveResult = { success: boolean; revision?: number; error?: string }
```

- 预期失败用 `Result` 返回，不 throw：

```ts
export function applyCommand(state: StoreFile, command: Command, now: string): CommandResult
```

- 参数超过 3 个时使用参数对象：

```ts
createTask({ title, notes, startAt, dueAt, color })
```

- 数据对象字段尽量 `readonly`（`Task` 在共享层声明为只读，变更通过重建对象）。
- 不用 `enum`，用字符串字面量联合 + `as const` 常量表。
- 不导出内部实现细节；`shared/` 只导出领域 API，`host/` 与 `client/` 各有入口。
- 不为「可能用到」预留 `unknown` 字段；扩展方式见架构文档 §8。

## 5. 模块与导入

依赖方向（详见 [ARCHITECTURE.md §3](ARCHITECTURE.md#3-dependency-rules)）：

```text
client/views → client/data → shared
client/dsh   → client/data → shared      （唯一允许触 DSH API 的目录）
host         → shared
shared       → 无内部依赖、无第三方
```

规则：

- 禁止循环导入；
- 跨层导入必须走公开入口，不深挖对方内部文件；
- 类型导入用 `import type`（`verbatimModuleSyntax` 下必须）；
- 导入分组：Node 内置 → 第三方 → `shared/` → 本层相对路径，组间空行；
- 禁止在模块顶层做副作用（注册、读写文件、启动定时器）——副作用只能出现在 `apply()` / `open()` / 显式 `init()` 中；
- barrel 文件（`index.ts`）只用于对外入口，不用于内部转发。

## 6. 函数与错误处理

- 函数保持**单一职责**；超过 50 行考虑拆分。
- 纯函数不修改入参；返回新对象（可借用结构共享）。
- 预期失败：返回 `Result`，由调用方决定提示文案。
- 程序错误：抛 `Error`，带上下文（`cause`）；不吞异常。
- `catch` 必须处理或重新抛出，禁止空 `catch`。
- Host 边界把所有异常映射为 RPC 错误码，**不把堆栈/内部路径返回给客户端**。
- 日志：`[taskwall]` 前缀；只记录错误码、阶段、数量；**禁止记录任务标题/正文/用户内容**。

```ts
// ✅
try {
  await storage.writeAtomic(text)
} catch (error) {
  log('storage-write-failed', { cause: error })
  return { ok: false, error: domainError('taskwall/io-error') }
}
```

## 7. React 与 UI

- 只用函数组件 + hooks；不写 class 组件。
- 组件文件一个主组件；辅助子组件可同文件但保持私有。
- Props 用 `interface XxxProps` 显式声明；不接收 `ctx`。
- 容器组件（`views/*/View.tsx`、`App.tsx`）负责订阅数据、编排动作；展示组件（`StickyNote` 等）只接收 props。
- `useEffect` 必须返回清理函数（订阅、定时器、事件监听）；避免在 effect 中做可推导的派生计算。
- 列表 `key` 用稳定业务 id，不用数组下标。
- 性能：**默认不 `memo` / `useMemo`**，只在有测量依据或明显的大列表场景使用。
- 禁止：`dangerouslySetInnerHTML`、`eval`、`new Function`、直接操作另一个组件的 DOM。
- 弹层：焦点圈闭、`Esc` 关闭、关闭后焦点回到触发元素；`aria-*` 完整。
- 错误边界放在面板根节点，单个视图崩溃不拖垮宿主。

## 8. 状态与数据流

- **服务端快照是唯一事实源**；UI 本地状态只放「视图状态」（当前区域、视图、搜索词、弹层开关）。
- 乐观更新：本地 `applyCommand` → 发请求 → 成功以 Host 返回快照对齐；失败回滚并提示（冲突时自动刷新）。
- 撤销：保存**反向命令**，不保存整份状态。
- 不在两处保存同一份业务数据；不让派生值可写。
- 竞态：每个请求带递增序号，过期响应丢弃；组件卸载后不 setState。

## 9. 样式与主题

- 颜色、圆角、间距、字号优先用宿主 token（`--dsw-alias-*`）；没有对应 token 时在 `styles/tokens.ts` 集中定义局部变量，禁止散落硬编码色值。
- 便签颜色等业务色：在 `styles/palette.ts` 中提供亮/暗主题两套映射，组件只引用语义名（`amber`），不直接写 hex。
- 类名 `tw-` 前缀；选择器作用域限定在面板根 `[data-tw-root]` 下，禁止全局选择器污染宿主。
- 不用内联 style 写颜色/布局（动态尺寸、CSS 变量除外）。
- 支持 `prefers-reduced-motion`；过渡时长统一用 token。
- 响应式断点：640 / 960 / 1280 / 1600，集中在 `styles/breakpoints.ts`。

## 10. 国际化与无障碍

- 所有用户可见文本必须走 `t(key)`；禁止硬编码中英文、禁止用字符串拼接组句。
- 每个 key 必须同时有 `zh` 与 `en`；缺一视为构建失败（测试校验 key 对齐）。
- 日期/数字用 `Intl.DateTimeFormat` / `Intl.NumberFormat`，不手写格式化。
- 复数、量词使用 `Intl.PluralRules` 或显式分语言 key。
- 无障碍要求：所有交互元素可 Tab 到达、有可读名称、有 `:focus-visible` 样式；图标按钮必须有 `aria-label`；颜色不是唯一状态标识（同时有文字/图标）。

## 11. 日期与时间

- **日期级字段**（`startAt`/`dueAt`）：`YYYY-MM-DD` 本地日历日字符串，不做时区换算，解析用共享工具 `parseISODate()`，**禁止** `new Date('2026-12-05')`（会按 UTC 解析导致东八区偏移）。
- **时间点字段**（`createdAt`/`updatedAt` 等）：UTC ISO 字符串（`toISOString()`）。
- 所有「当前时间」由调用方注入（`now` 参数），核心层不直接调用 `Date.now()`，便于测试与重放。
- 禁用本地化 `date.toLocaleDateString()` 出现在 core；格式化只在 UI 层通过 `Intl`。
- 跨天判断以本地日历日比较字符串（`YYYY-MM-DD` 字典序即日期序）。

## 12. 校验、安全与隐私（红线）

**必须在 Host 校验（客户端校验只用于体验）**：

- 请求体 ≤ 24 MiB（导入 payload ≤ 8 MiB）；任务数 ≤ 5000；标题 ≤ 200 字符；正文 ≤ 5000 字符；
- `id` 必须匹配 UUID；日期必须匹配 `^\d{4}-\d{2}-\d{2}$` 且真实存在；
- 颜色/阶段/原因必须是枚举值；未知字段拒绝；
- JSON 解析失败、未知 `schemaVersion`、不变量冲突 → 明确错误码。

**绝对禁止**：

- ❌ 任何网络请求（含图片/字体/CDN/遥测）——`fetch` 只允许用于本机 `/api/taskwall/rpc`；
- ❌ `eval`、`new Function`、动态 `import()` 用户输入；
- ❌ `innerHTML` / `dangerouslySetInnerHTML` / 渲染用户提供的 HTML 或 Markdown；
- ❌ 把客户端传来的字符串当文件路径/命令参数；
- ❌ 记录用户任务内容到日志；
- ❌ 引入带 `postinstall` 脚本或来源不明的依赖。

**隐私**：数据只写 `$DSH_HOME/taskwall/`（或用户显式配置的目录）；不采集任何使用数据；导出文件不含机器标识；卸载插件不删除用户数据（文档说明删除方式）。

## 13. 测试规范

- 测试框架：`node:test`；断言 `node:assert/strict`。
- 命名：`test('applies complete command and archives task', ...)`（描述行为，不描述实现）。
- 结构：Arrange–Act–Assert，单测一个行为。
- 必须覆盖：
  - `reducer` 每条命令的正常/非法路径与不变量；
  - `commands` 参数校验的边界（长度、日期、枚举、未知字段）；
  - 状态机全部合法/非法转换；
  - 存储：原子写失败、备份失败、文件损坏、迁移、版本过高；
  - 导入导出往返一致性；`merge`/`replace` 语义；
  - 时间轴：跨月、单日任务、无日期任务、逾期、今天线；
  - RPC：方法白名单、超限、错误映射。
- 不测实现细节（私有函数直接测是坏味道）；不依赖真实用户目录与系统时区（注入 `now`，临时目录用 `mkdtemp` 并在 `after` 清理）。
- 测试文件名与被测模块同名；fixture 放 `tests/fixtures/`。
- 覆盖率不设百分比指标，但新增分支必须有测试。

## 14. 文档与注释

- 所有导出函数/类型写 JSDoc：做什么、参数、返回、失败情况；行内注释解释「为什么」，不解释「是什么」。
- 架构或协议变更必须更新 [ARCHITECTURE.md](ARCHITECTURE.md)，并记 CHANGELOG。
- 行为变更必须更新 README/插件详情页中的用户说明。
- 不留 `TODO` 裸奔：`TODO(<issue或日期>): 说明`。
- 不写「以后会重构」这类无行动项注释。

## 15. Git、提交与版本

- 分支：`feat/<slug>`、`fix/<slug>`、`docs/<slug>`、`chore/<slug>`。
- 提交信息（Conventional Commits）：

```text
feat(wall): add sticky note drag reorder
fix(store): keep previous file when atomic replace fails
docs(architecture): document the exact Fetch route and store recovery
test(reducer): cover archive → restore round trip
```

- 一个提交只做一件事；PR 建议 < 400 行变更；大改动拆系列。
- PR 描述：背景/改动/验证方式/风险；涉及 UI 附运行截图（实现后）。
- 不提交：`tasks.json`、备份、日志、个人数据、Node 产物（除发布构建）、IDE 配置。
- 版本：SemVer；`0.x` 允许不兼容小版本但必须写 CHANGELOG；`1.0.0` 起遵循完整 SemVer。

## 16. 依赖管理

- 运行时依赖保持 **0**；任何新增运行时依赖必须在 PR 中说明必要性、许可证、体积与替代方案；
- devDependencies 许可证允许列表：MIT / Apache-2.0 / BSD-2/3 / ISC；其余需单独评审；
- 锁定版本 + 提交 lockfile；不使用 `^` 浮动安装生产构建；
- 不使用带 postinstall 的包；新增依赖前跑一次 `npm audit`（或等价工具）。

## 17. 评审清单（Review Checklist）

- [ ] 依赖方向正确，无循环导入、无跨层直连
- [ ] 状态修改全部走 `Command`，无旁路写入
- [ ] 输入校验在 Host；新字段有上限与测试
- [ ] 无网络 / `eval` / `innerHTML` / 路径拼接
- [ ] 新文案中英齐全，无障碍属性完整
- [ ] 主题 token 使用正确，亮/暗都检查
- [ ] 错误路径有用户可见反馈，可恢复
- [ ] 测试覆盖新增行为与边界
- [ ] 文档/CHANGELOG 已更新
- [ ] 无调试代码、无敏感日志、无个人数据

## 18. Definition of Done（完成定义）

一个功能/修复算完成，必须同时满足：

1. 代码通过 `tsc --noEmit`、构建、全部测试；
2. 行为在真实 DSH 页面验证过（不能只靠单测）；
3. 亮/暗主题与中/英界面检查通过（涉及 UI 时）；
4. 异常路径（失败、空态、冲突、损坏）有处理；
5. 无会破坏宿主的全局副作用；卸载插件后样式与监听器清理干净；
6. 文档（README/架构/CHANGELOG，按需）已更新；
7. UX 与隐私安全清单（评审清单）通过。

## 19. 性能编码习惯

- 避免在 render 中做 O(n²) 计算；时间轴/排序等放 `shared/` 纯函数并缓存输入引用；
- 大列表分页/裁剪后再渲染；不在渲染时同步读文件；
- 写操作串行且幂等；UI 提交后禁用按钮直到响应；
- 避免无意义的状态更新（reducer 返回同一引用表示无变化）；
- 依赖数组完整，不靠 `// eslint-disable` 掩盖问题。
