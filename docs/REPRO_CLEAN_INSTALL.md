# 干净快照复现记录

> 日期：2026-12-25  
> 来源：`git archive HEAD`（P14 提交；仅 tracked 文件，不含 `node_modules/`、`data*/`、`dist/`、`.env`）  
> 目的：验证评委按 README 从零复现的路径，不依赖本机工作区的残留状态。

## 1. 命令

```powershell
git -C <repo> archive --format=zip -o repro-clean-check.zip HEAD
Expand-Archive -Path repro-clean-check.zip -DestinationPath repro-clean-check
Set-Location repro-clean-check

pnpm install --frozen-lockfile
pnpm build
pnpm test
pnpm e2e
```

> 本次在已有 pnpm store 的机器上执行，安装命令附了 `--store-dir` 以复用缓存；普通 clone 下直接 `pnpm install` 即可（README 第 3 节）。安装输出显示 375 个依赖、Done in 4.2s using pnpm v11.28.5。

## 2. 结果

```text
pnpm install --frozen-lockfile   # 成功
pnpm build                       # tsc --noEmit + Vite + tsup；server/dist/index.js 92.98 KB
pnpm test                       # Test Files 1 passed (1) / Tests 9 passed (9)
pnpm e2e                        # {"ok": true, "liveScore": "54"}；console error 0
```

## 3. 复现中发现并修复的测试竞态（F8）

第一次在干净快照里跑 `pnpm e2e` 时，在“工作台 → 开始命题”后报：

```text
Error: 未进入命题工坊
```

原因：E2E 在 `waitForLoadState('networkidle')` 后立即读取第一个 `<h1>`；干净环境首帧/数据加载存在竞态，读到的是尚未渲染标题的状态。这不是产品 Bug，是测试等待条件不充分。

修复：改为显式等待一级标题 `/命题契约/`（`timeout: 15000`）；“新建课程”后的同类断言也改为等待标题。修复后重跑干净快照 E2E 通过：`{ok:true, liveScore:"54"}`。

## 4. 结论

- 无本地状态、无 `node_modules`、无 `data` 的 tracked 快照可以通过 `install → build → test → e2e`；
- E2E 的首次失败已记录并修复，没有用工作区缓存掩盖问题；
- README 的 10 分钟复现路径具备可验证证据。

关联：`README.md` 第 3 节、`docs/prompts/raw/build-log.md` 的 F8、`docs/EVOLUTION.md`。
