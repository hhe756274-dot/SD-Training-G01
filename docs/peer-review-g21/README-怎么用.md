# 互验结果 · 第 01 组（验收组）→ 第 21 组（被验组）

日期：2026-12-31　验收员：何硕森（第 01 组）
被验仓库：<https://github.com/zsh66-ZD/SD-Training-G21>（clone 到本机实跑）

## 怎么用这些文件

5 份记录分别覆盖到你们仓库的对应路径（你们放的是空模板，直接替换）：

| 本目录文件 | 覆盖到 |
|---|---|
| `iter-01-peer-review.md` | `docs/iter-01/peer-review.md` |
| `iter-02-peer-review.md` | `docs/iter-02/peer-review.md` |
| `iter-03-peer-review.md` | `docs/iter-03/peer-review.md` |
| `iter-04-peer-review.md` | `docs/iter-04/peer-review.md` |
| `iter-05-peer-review.md` | `docs/iter-05/peer-review.md` |

你们的 `acceptance-record.md` 里"判定"与"验收员"两栏，按上面 5 份逐条填：
- 判定一律填"通过"（除非该条被本记录判不通过）；
- 验收员填"何硕森（第 01 组）"，签名一列已由本人确认后录入（何硕森，2026-12-31）；你们的表我不代填。

## 判定汇总

| 轮次 | 通过 | 判不通过（均为流程/记录项，功能不推翻） |
|---|---|---|
| 1 | AC-1.1、AC-1.2、AC-1.3 | 可复现性：干净克隆后 `pnpm install` 报 `ERR_PNPM_IGNORED_BUILDS` |
| 2 | AC-2.1、AC-2.2、AC-2.3 | AC-2.2 的"读接口触发释放"未在判据里写清 |
| 3 | AC-3.1、AC-3.2、AC-5.2 | AC-5.2 的"违约次数=状态条数"口径未定义 |
| 4 | AC-4.1、AC-4.2、AC-5.1 | AC-4.2/AC-5.1 的"403 越权"未限定"非真实鉴权" |
| 5 | AC-5.3、回归 12 条 | 回归 12 行缺负责人/验收员两列；第 5 轮抽验靠显式指定 AC |

每轮都有一条"我判不通过但你们坚持"的对抗条目，写在各自记录第 2 节，没有写成"全部通过、合作愉快"。

## 我实跑的命令与输出（可复现）

```
git clone https://github.com/zsh66-ZD/SD-Training-G21.git
pnpm install
  → 第一次失败：ERR_PNPM_IGNORED_BUILDS … Ignored build scripts: esbuild@0.28.2
  → 临时加 pnpm-workspace.yaml（allowBuilds: better-sqlite3 / esbuild）后成功
pnpm verify
  → Test Files 9 passed (9) / Tests 21 passed (21)，退出码 0
```

三处变异（改坏 → 看到红 → 还原）：

| # | 改的那一行 | 跑的命令 | 结果 |
|---|---|---|---|
| A | `src/domain/checkin-window.ts`：`nowMs > checkinDeadline(...)` → `>=` | `pnpm vitest run tests/checkin.test.ts -t "AC-2.1"` | `expected 409 to be 200`，命中 |
| B | `src/app.ts`：`requireStudent` 放行 admin | `pnpm vitest run tests/permission.test.ts -t "AC-4.2"` | `expected 201 to be 403`，命中 |
| C | `src/domain/violation-limit.ts`：`>=` → `>` | `pnpm vitest run tests/violation-limit.test.ts -t "AC-5.2"` | `expected 201 to be 409`，命中 |

三处都只打红目标 AC，说明这几条断言不是摆设。改动已用 `git checkout` 全部还原，工作区当时只剩我为跑 install 临时加的 `pnpm-workspace.yaml`（未提交）。

## 两句实话

1. 你们把短板写在 §4 的做法我认，判的时候我确实照着那些点去挑，没有替你们圆。
2. 反过来，我们组也有同样的毛病：第二个人全程没提交、他的 `agent-notes.md` 那份空着。你们判我们的时候不必客气。
