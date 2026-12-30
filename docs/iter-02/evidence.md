# 第 2 轮 · 红证据与反向验证

> 按《整体迭代计划》§1 的约定，本文件记开题那条的 3 条骨架判据的实际输出。
> **红→绿如实标注状态**：现有代码是先写实现、后补判据，没有留下"先红后绿"的失败记录，
> 因此第 3 节照实标"未采集"，不补造历史输出。

## 1 骨架判据（3 条）

### J1 骨架能跑通

- 命令：`corepack pnpm exec vitest run`
- 结果：5 个测试文件、27 条用例全部通过，其中 `tests/server.test.ts` 用 Fastify `inject()` 打真实请求

### J2 `pnpm verify` 能绿

- 命令：`corepack pnpm verify`（= `tsc -p tsconfig.json --noEmit && eslint . && vitest run`）
- 结果：退出码 0；`tsc` 无输出、`eslint` 无输出、`vitest` 27 passed

### J3 plan-check 能过

- 命令：`node <课程包>/harness/bin/plan-check.mjs --root .`
- 结果：退出码 0

```text
PRD ↔ 整体迭代计划 一致性核对
  PRD：docs\需求文档.md
  计划：docs\整体迭代计划.md

  PRD 共 22 条场景（7 个故事），其中"必须" 15 条
  计划排了 15 条，§3 砍了 7 条
    迭代 1（半天 2）：2 条 AC-1.1、AC-1.2
    迭代 2（半天 3）：3 条 AC-1.3、AC-1.4、AC-1.7
    迭代 3（半天 5）：6 条 AC-2.1、AC-2.2、AC-2.3、AC-2.4、AC-2.5、AC-4.1
    迭代 4（半天 6）：4 条 AC-3.1、AC-3.2、AC-3.3、AC-3.4

✅ 通过：计划与 PRD 一致
```

## 2 反向验证（变异）

- 状态：**未做**
- 已想好的一条（留到下一轮执行）：把 `domain/judge.ts` 里区间型的 `valueTenths > upper` 改成 `>=`，
  预期 AC-2.3 的"66.0 判合理"变红；把 `(targetTenths * 8) / 10` 换成 `target * 0.8` 的浮点写法，
  预期"目标 3 的 80% 判合理"那条变红。

## 3 红证据

- 状态：**未采集**（实现先于判据写出，没有失败测试的留痕）
- 影响：作品质量 20% 里的"红→绿顺序"缺证据
- 处置：记入第 2 轮 `retro.md` 的下轮候选——从第 3 轮起，先提交一条失败测试、留输出，再实现
