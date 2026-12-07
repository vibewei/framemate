# FrameMate 拍搭 — 标准研发工程流程与代码规范 (V1.0)

> **核心原则**：**规格先行、主干受保护、小步快跑、门禁绿灯准入**。严禁在需求或 UI 标准未明确的情况下直接堆砌业务代码，严禁直接在 `main` 主干上进行未经验证的混合修改。

---

## 一、 标准 6 步迭代研发闭环

每一个新功能、重构或缺陷修复，必须严格按照以下 6 个步骤顺序执行：

```mermaid
flowchart LR
    S1["1. 规格对齐 (更新 docs 文档)"] --> S2["2. 建单拆解 (创建 GitHub Issue 明确 DoD)"]
    S2 --> S3["3. 分支隔离 (切出 feat/issue-xx 分支)"]
    S3 --> S4["4. 规范实现 (遵循 UI 令牌 + 补充单元测试)"]
    S4 --> S5["5. 自动门禁 (TSC + Lint + Jest + 打包预检通过)"]
    S5 --> S6["6. 真机验收与合并 (PR 审核 -> 合入 main -> 按里程碑打 Tag)"]
```

1. **步骤 1 — 规格先行（Doc-First）**：
   - 涉及架构变动先更新 [`docs/ARCHITECTURE.md`](./ARCHITECTURE.md)；
   - 涉及视觉组件、布局热区、颜色字号或交互反馈变动，先核对并更新 [`docs/UI_DESIGN_SYSTEM.md`](./UI_DESIGN_SYSTEM.md)。
2. **步骤 2 — 任务单拆解（One Issue, One Scope）**：
   - 在 GitHub Issues 中建立独立任务单，每个 Issue 必须包含明确的 **验收标准（Acceptance Criteria）**，且单个 Issue 改动范围控制在 **1~2 小时内可独立验证闭环** 的粒度，禁止“一个大单改遍全工程”。
3. **步骤 3 — 分支隔离策略（Branching Model）**：
   - `main`：**受保护稳定主干**，任何时刻拉取 `main` 必须在 `Expo Go`（轨道 A）与自定义原生基座（轨道 B）均可正常编译运行。
   - 工作分支一律从最新 `main` 切出，命名格式：
     - 新特性：`feat/issue-<编号>-<简短英文描述>`（例如：`feat/issue-4-design-tokens`）
     - 缺陷修复：`fix/issue-<编号>-<简短英文描述>`
     - 文档与规范：`docs/<简短英文描述>`
     - 基础设施/CI/重构：`chore/<简短英文描述>` 或 `refactor/<简短英文描述>`
4. **步骤 4 — 模块化编码与单元测试同步编写**：
   - 严格遵守本文第三节《代码架构与目录红线》及 [`docs/UI_DESIGN_SYSTEM.md`](./UI_DESIGN_SYSTEM.md) 中的设计令牌（Design Tokens）。
   - 凡涉及**几何角度计算、画幅比例换算、自动变焦边界、导拍规则引擎、状态转换**的纯逻辑，必须同步编写或更新 Jest 单元测试。
5. **步骤 5 — 提交规范与自动化质量门禁（CI Gate）**：
   - 提交信息遵循 **Conventional Commits**：
     - `feat(scope): ...` / `fix(scope): ...` / `docs(scope): ...` / `refactor(scope): ...` / `test(scope): ...` / `ci(scope): ...`
   - 推送分支并创建 Pull Request（PR），必须通过全部自动化静态与单测门禁（红灯严禁合并）。
6. **步骤 6 — 真机验收与版本基线归档（Release Tagging）**：
   - 对照 [`docs/QA_AND_TEST_STANDARD.md`](./QA_AND_TEST_STANDARD.md) 在 iPhone 真机完成验收勾选；
   - 使用 **Squash and Merge** 合并入 `main`（保持 `main` 历史线性干净），删除已合并的临时分支；
   - 每完成一个阶段里程碑打上语义化标签（如 `v0.1.0`、`v0.2.0`），确保随时可秒级回滚到任意稳定基线。

---

## 二、 CI / CD 流水线职责分离规范

为避免每次改一行文档或 UI 样式都触发耗时的 macOS `.ipa` 编译，GitHub Actions 严格拆分为两条独立流水线：

| 流水线文件 | 触发时机 | 运行环境与耗时 | 核心职责 |
| :--- | :--- | :---: | :--- |
| `.github/workflows/ci-quality.yml` | 每次 `pull_request` 及推送到 `main` | `ubuntu-latest`（约 30~45 秒） | 执行 `tsc --noEmit` 类型门禁、ESLint 代码规范检查、Jest 核心逻辑单元测试、Expo iOS JS Bundle 导出预检。 |
| `.github/workflows/build-ios-dev-client.yml` | **仅手动触发 (`workflow_dispatch`)** 或 **推送版本标签 (`v*`)** | `macos-latest`（约 8~12 分钟） | 仅在新增了原生插件（如 `VisionCamera` / `Skia` / `Apple Vision Bridge`）或发布里程碑版本需要刷入 iPhone 时按需编译无签名 `.ipa`。 |

---

## 三、 代码架构与质量红线（严禁触碰的反模式）

1. **禁止巨型上帝组件（Single File Size Limit）**：
   - 单个 `.tsx` 视图组件文件原则上 **不超过 300~350 行**。若超出，必须按屏幕分区拆分为纯展示子组件（如 `TopControlBar`、`SceneCoachBanner`、`ViewfinderStage`、`FocalControlBar`、`BottomShutterDeck`）与独立自定义 Hooks（如 `usePhotoCapturePipeline`、`usePinchZoom`）。
2. **UI 与核心纯算法 100% 解耦**：
   - 传感器三维向量解算、画幅长宽比匹配、导拍提示决策、自动变焦目标计算必须抽离为 **无 React 依赖的纯 TypeScript 函数（Pure Functions）** 放在 `src/services/` 或 `src/utils/`，保证无需挂载相机硬件即可在毫秒级跑完 100% 单元测试分支覆盖。
3. **禁止散落硬编码样式（Zero Magic UI Literals）**：
   - 组件内严禁硬编码散乱的十六进制颜色（如 `#FFD60A`、`#34C759`）、字号和圆角数值，**必须 100% 引用 `src/theme/tokens.ts` 设计令牌**。
4. **双轨运行态安全隔离（Expo Go vs. Custom Dev Client）**：
   - 所有仅在轨道 B（自定义原生基座）可用的原生 JSI 模块（如 `VisionCamera`、`Skia Frame Processor`、`iOS Vision Bridge`），必须通过 `src/camera-adapter/` 工厂或动态按需加载隔离，**严禁在顶层静态裸导入导致 `Expo Go` 启动红屏崩溃**。
5. **`AI ✨` 开关零泄漏铁律（Zero-Cost When Off）**：
   - 当 `aiEnabled === false` 时，必须彻底卸载或短路所有场景分类、语音播报、自动变焦伺服与端侧推理订阅循环，确保纯工具模式下零额外 CPU/GPU/电池消耗。
