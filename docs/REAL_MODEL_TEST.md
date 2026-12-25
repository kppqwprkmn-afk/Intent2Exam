# 真实模型验收（可选）

默认 `AI_MODE=mock` 已经能跑通全部流程；本文件用于接入真实 OpenAI 兼容接口后的端到端复测。**这不是提交必须项**，但如果你要声称“真实模式可用”，请先跑通它。

## 1. 填写 .env（不要提交）

> 找不到 `.env.example`：回到仓库根目录，双击 `填真实模型Key.bat`；它会生成 `.env` 并打开记事本。不要用聊天发送 Key。

```powershell
Copy-Item .env.example .env
```

编辑 `.env`：

```dotenv
AI_MODE=openai
OPENAI_BASE_URL=https://api.deepseek.com/v1
OPENAI_API_KEY=你的Key
OPENAI_MODEL=deepseek-chat
OPENAI_TIMEOUT=60000
```

常见提供方：

| 提供方 | OPENAI_BASE_URL | OPENAI_MODEL 示例 |
|---|---|---|
| DeepSeek | `https://api.deepseek.com/v1` | `deepseek-chat` |
| OpenAI | `https://api.openai.com/v1` | `gpt-4o-mini` / `gpt-4.1-mini` |
| 通义千问 | `https://dashscope.aliyuncs.com/compatible-mode/v1` | `qwen-plus` |
| 本地 vLLM | `http://127.0.0.1:8000/v1` | 以服务端模型名为准 |

安全：

- `.env` 已在 `.gitignore`；**不要**把 Key 发到聊天、截图、录屏或提交到 Git。
- 录视频时不要打开 `.env`、账号页或任何密钥管理页面。
- 如果 Key 已泄露，立即在提供方控制台吊销/轮换。

## 2. 运行

```powershell
pnpm build        # 确保 server/dist 是最新代码
pnpm test:openai  # 启动 8793 临时应用 + data-real-smoke，真实调用模型
```

脚本会：

1. 读取 `.env`，确认 `AI_MODE=openai` 与 Key 非空（不打印 Key）；
2. 启动一个独立数据目录的应用（不污染 `data/` 和演示数据）；
3. 用示例课程发起：大纲解析 → 意图解析（2 题：1 单选 50 + 1 简答 50）→ 生成 → 发布 → 作答 → 学情解读；
4. 打印 `{ok:true, mode:"openai", model, questions, origins, attemptScore, insight}`；
5. 退出时删除 `data-real-smoke/`。

## 3. 预期输出

```json
{
  "ok": true,
  "mode": "openai",
  "model": "deepseek-chat",
  "analysisKps": 5,
  "questions": 2,
  "questionTypes": ["single", "short"],
  "origins": ["ai"],
  "attemptScore": 100,
  "insight": "……"
}
```

`attemptScore` 取决于模型判分；`origins` 应为 `["ai"]`，不是 `mock`。`questions` 为 2（如果意图解析器输出了不同的题型/数量，以校验通过的契约为准）。

## 4. 失败时先看什么

| 现象 | 检查 |
|---|---|
| `/api/health` 仍是 `mock` | `.env` 的 `AI_MODE` 是否改成了 `openai`；Key 是否为空；是否重启/重新运行 |
| 401/403/连接失败 | Base URL、Key、模型名、账号余额/额度、网络/代理 |
| 模型输出不是合法 JSON / 校验失败 | 看错误里的 `issues`；真实模型对 JSON 约束可能不稳定；Provider 会重试并带错误反馈 |
| 题目数/题型与意图不符 | 意图解析契约可能不同；看脚本打印的 `questionTypes` 与校验结果 |
| 超时 | 增大 `.env` 的 `OPENAI_TIMEOUT`；`scripts/testing/real-openai-smoke.mjs` 的轮询上限为 240 秒 |
| 端口占用 | 8793 被占用时，修改脚本的 `APP_PORT`，并确认没有冲突 |

## 5. 与假 Provider 测试的区别

- `pnpm test:provider`：本地**测试替身**，验证协议、JSON 重试、判分、学情解读；不调用真实模型，不需要 Key。
- `pnpm test:openai`：**真实模型**，会消耗 API 额度；用于端到端验收。
- 两者都不是产品运行时里的“假 AI”；产品运行时由 `AI_MODE` 决定，界面会标注“演示引擎/真实模型”。

## 6. 建议的提交前动作

- [ ] `.env` 已配置，`pnpm test:openai` 通过；
- [ ] 用真实模型生成的题目已由教师/作者复核（至少看一遍题干、答案、解析、rubric）；
- [ ] 技术报告/README 的“未验证项”按实际结果更新；
- [ ] 视频里如果展示真实模型，界面必须显示“真实模型”；如果没有，继续使用 mock 段并如实说“演示引擎”。
