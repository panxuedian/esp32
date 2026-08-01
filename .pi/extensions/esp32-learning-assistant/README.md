# ESP32 Learning Assistant Extension

项目级 pi Extension，为本仓库提供前置依赖学习路线、AI 章节提案、安全实验创建、实验导览、构建验证、学习笔记、即时测验、完成总结和进度面板。

## 模块职责

- `index.ts`：组合服务并处理 pi Session 生命周期
- `commands.ts`：实现 `/learn-*` 命令工作流
- `tools.ts`：注册 `learning_context` 和 `learning_record`
- `experiments.ts`：扫描并解析 `experiments/NN-*`
- `state.ts`：原子读写进度和可恢复草稿
- `record.ts`：以不可变方式更新结构化草稿
- `build.ts`：运行 `pio run` 并限制诊断输出
- `git.ts`：只读捕获实验目录 Git 快照和差异
- `recommend.ts`：优先推荐新知识和缺少的验证
- `status.ts`：生成纯文本学习状态
- `markdown.ts`：生成每日记录、实验总结和总览
- `dashboard.ts`：生成纯 Dashboard 模型、文本和 Widget
- `dashboard-ui.ts`：适配 pi TUI 面板和键盘输入
- `roadmap.ts` / `profile.ts`：课程图、前置状态和个人目标
- `roadmap-commands.ts` / `roadmap-tools.ts`：路线命令和结构化模型上下文
- `chapter-draft.ts` / `chapter-validator.ts`：可恢复提案和生成内容验证
- `chapter-writer.ts`：分配编号并安全写入一个实验及索引
- `roadmap-ui.ts`：路线 Widget
- `types.ts`：共享领域类型

教学顺序位于 `.pi/skills/esp32-learning-guide/SKILL.md`；章节生成规则位于 `.pi/skills/esp32-chapter-builder/SKILL.md`。两者可以独立调整，不应把教学提示重新硬编码到 Extension。

## 命令

```text
/learn-start [编号或目录名]
/learn-status
/learn-note [kind:]内容
/learn-build
/learn-quiz
/learn-finish
/learn-review [编号或目录名]
/learn-dashboard
/learn-goal [目标]
/learn-roadmap
/learn-next
/learn-create [路线节点或主题]
/learn-create-apply
/learn-create-cancel
```

笔记分类支持 `insight:`、`question:`、`pitfall:` 和 `observation:`。非交互模式结束命令格式为：

```text
/learn-finish passed|failed|not_checked 0-5
```

## 数据

长期数据由 Git 跟踪：

- `learning/progress.json`
- `learning/logs/YYYY-MM-DD.md`
- `learning/reviews/NN-experiment.md`
- `learning/README.md`
- `learning/profile.json`
- `learning/roadmap.json`

基础课程图位于 `.pi/learning/base-roadmap.json`。临时数据位于 `.pi/learning-assistant/`，包括 `active-session.json`、`chapter-draft.json` 和完整构建日志。该目录已忽略，但重新启动 pi 后仍可恢复本地草稿。

当前 `schemaVersion` 为 `1`。新增可选字段时，加载器必须为旧数据提供默认值；删除、重命名字段或改变含义时，应先增加明确的迁移函数和旧版本测试，再提高版本号。遇到损坏 JSON 时会先重命名备份，并拒绝静默覆盖。

## TUI 与非 TUI

TUI 模式提供选择框、编辑器、三行 Widget 和可滚动 Dashboard。Print/JSON 模式不创建自定义组件，状态和面板退化为文本；`/learn-finish` 需要显式提供仿真状态和掌握度。

## 测试

需要 Node.js 24，以便测试运行器直接剥离可擦除的 TypeScript 类型：

```bash
npm test --prefix .pi/extensions/esp32-learning-assistant
npm run test:coverage --prefix .pi/extensions/esp32-learning-assistant
```

纯模块测试不依赖 pi 包解析。Extension 加载仍需使用实际 pi 做烟雾测试：

```text
/reload
/learn-status
```

## 安全边界

- 章节提案阶段不修改正式实验；`/learn-create-apply` 确认后只创建一个受限实验目录并更新索引/路线
- 不覆盖已有实验，不允许模型决定最终数字编号或任意文件路径
- 不自动提交、暂存、重置、恢复或清理 Git 文件
- 不自动控制 Wokwi
- 不把失败或未运行的验证记录为通过
- `/learn-finish` 确认前只更新可恢复草稿
