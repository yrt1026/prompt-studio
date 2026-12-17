# Prompt Studio

面向内部视觉生成流程的 Prompt Studio 原型。将页面版式、视觉风格和商品内容拆成可单独调整的指令块，实时查看共享商品展示页的变化。默认使用本地演示适配器；配置 worker 地址后可通过统一接口调用真实 niuma-1。

## 快速开始

需要 Node.js 20.19+ 或 22.12+。

```bash
npm install
npm run dev
```

Vite 会输出本地地址（默认 `http://localhost:5173`）。验证项目：

```bash
npm test        # Vitest + React Testing Library
npm run build   # TypeScript 检查和 Vite 生产构建
```

## 演示内容

- **指令拆解**：版式、风格、商品内容和组件细节四个自动生成的提示词块；点选提示词可定位预览元素，编辑后可保留人工修正或还原自动文案。
- **共享页面版式**：三种视觉预设（中性产品、温暖编辑、暗色技术）都渲染同一个商品展示结构，风格预设只应用视觉 token；设备外框与主视觉对齐是独立版式参数。
- **可调参数**：主色、字体姿态、信息密度、圆角、阴影、iPhone / Pixel / 浏览器 / 无框预览，以及主视觉左 / 中 / 右对齐。
- **对比模式**：并排显示中性基线与当前配置。
- **运行历史**：初始固定样例及每次运行都显示 `niuma-1`、适配器模式和对应运行时的完整组装提示词。真实 worker 返回的页面资产、元数据、元素清单与提示词块映射也会保留在运行记录中。

## 架构

```text
src/
  App.tsx                         页面状态与工作台组合
  components/
    PromptPanel.tsx                指令块选择、人工修正
    ProductPreview.tsx             共享展示版式和本地产品视觉
    InspectorPanel.tsx              风格预设与参数控件
  prompt-engine.ts                 配置、风格预设、提示词生成与组装
  worker-adapter.ts                WorkerAdapter 接口、LocalDemoAdapter 与 NiumaWorkerAdapter
  styles.css                       工作台、商品页主题和响应式样式
  *.test.ts(x)                     规则与关键交互测试
```

`StudioConfig` 包含视觉 token 和版式控制；`applyStylePreset()` 只覆盖主色、字体姿态、密度、圆角和阴影，不改设备外框或主视觉对齐。`generatePromptBlocks()` 从当前配置生成可人工修正的本地确定性分块。页面预览复用同一个结构，通过预设 token 切换主题。

### niuma-1 WorkerAdapter 接入

设置 `VITE_NIUMA_WORKER_URL` 后，Studio 启动时选择 `NiumaWorkerAdapter`；未设置时自动使用 `LocalDemoAdapter`，适合离线开发和回归测试：

```bash
VITE_NIUMA_WORKER_URL=http://localhost:8787/api/niuma/run npm run dev
```

适配器向 endpoint POST JSON：`pageType`、`layout`、`style`、`config`、`presetId`、带稳定 `id` 的 `promptBlocks`，以及 UI 展示的完整 `prompt`。worker 响应至少应提供 `runId`（或 `id`）；可选返回 `assets`、`prompt`、`metadata`、`elements`、`promptBlockMapping` 和 `status`。浏览器端不保存模型密钥，请在同源服务端代理中完成鉴权。

网络失败、非 2xx 响应或缺少运行 ID 时，Studio 不会新增伪造记录，而是在运行按钮旁显示错误。真实运行记录中的资产 URL、实际提示词、元数据、页面元素和映射可用于审计；大文件应由 worker 提供外部 URL，不应提交仓库。



```ts
interface WorkerAdapter {
  run(input: {
    pageType: string
    layout: string
    style: PresetId
    config: StudioConfig
    presetId: PresetId
    promptBlocks: PromptBlock[]
    prompt: string // UI 展示的精确组装提示词
  }): Promise<WorkerRun>
}
```

实现真实适配器时，以可注入的 `WorkerAdapter` 实现替换 `LocalDemoAdapter`，发送配置和最终提示词到已确认的 worker 协议，并映射为 `WorkerRun`（`id`、`model`、`status`、`mode`、`createdAt`、`prompt`、`resultLabel`）。在 worker 协议、鉴权和运行时约束确认前，本原型不发起网络请求，也不伪造模型生成结果。

## 范围说明

这是内部交互原型，不是科学证据平台。当前自动拆分与预览是确定性本地 fixture；商品文案与视觉均为演示样例。运行记录仅在当前页面会话中保留，刷新后恢复固定样例。

## 开发节奏

项目按可理解的功能切片维护，而不是把所有实验性代码堆进一次提交：

- `main` 只接收经过测试和构建验证的变更。
- 每个阶段保留清晰的 Conventional Commit，并通过 GitHub PR 或对应 issue 记录上下文。
- 有产品或架构含义的决定记录在 [`docs/decisions/`](docs/decisions/)。
- 当前仓库处于私有开发阶段；公开前会先补充真实 worker 协议、部署说明和脱敏示例。

CI 会在推送到 `main` 或创建 Pull Request 时运行测试、TypeScript 检查和生产构建。
