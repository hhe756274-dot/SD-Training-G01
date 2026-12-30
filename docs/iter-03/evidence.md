# 证据 · 迭代 3（当日汇总 + 三档判断 + 档案设定）

> 本轮 AC：AC-2.1、AC-2.2、AC-2.3、AC-2.4、AC-2.5、AC-4.1。
> 证据标记写法：`<!-- ev AC-x.y green 时间 -->`；红证据做不到时写 `red waived 理由`（理由 ≥6 字）。

---

## 1 绿证据（实现后跑过一次）

```
$ corepack pnpm verify
 ✓ tests/judge.test.ts
 ✓ tests/daily-summary.test.ts
 ✓ tests/server.test.ts
 ✓ tests/profile.test.ts
 Test Files  7 passed (7)
      Tests  34 passed (34)
```

<!-- ev AC-2.1 green 2026-12-30T16:24 -->
<!-- ev AC-2.2 green 2026-12-30T16:24 -->
<!-- ev AC-2.3 green 2026-12-30T16:24 -->
<!-- ev AC-2.4 green 2026-12-30T16:24 -->
<!-- ev AC-2.5 green 2026-12-30T16:24 -->
<!-- ev AC-4.1 green 2026-12-30T16:24 -->

## 2 红证据（如实豁免）

本轮的实现先于判据成形：AC-2.x 的判定逻辑与测试是同一批写下的，没有"先写测试、看着它失败、再实现"的留痕。
按规范，不补造红证据，写豁免并说明原因：

<!-- ev AC-2.1 red waived 实现与测试同批写下，没有先失败后通过的留痕，补造即失真 -->
<!-- ev AC-2.2 red waived 同上：当日 0 条分支与测试同时完成，未采集失败态 -->
<!-- ev AC-2.3 red waived 同上：80%/120% 边界与测试同时完成 -->
<!-- ev AC-2.4 red waived 同上：上限型分支与测试同时完成 -->
<!-- ev AC-2.5 red waived 同上：缺档案分支与测试同时完成 -->
<!-- ev AC-4.1 red waived 本日补齐 POST /profile 时测试与实现一并落地，未留失败态 -->

## 3 变异验证

闸门 A3 已写明三条变异方案（AC-2.2 去掉 0 条分支、AC-2.4 改上限型比较符、AC-2.5 给缺档案填默认档）；其中 **AC-2.5 见 §5、AC-2.2 与 AC-2.4 见 §6，三条均已于 2026-12-30 执行**，
三条均已于 2026-12-30 执行，标记见 §5 与 §6。

## 4 其它可核对的输出

- `node tools/plan-check.mjs --root .` → `✅ 通过：计划与 PRD 一致`
- `node tools/gate-check.mjs --root .` → 迭代 1 已批准；迭代 3 待签（A 区已写）
- 页面实测（浏览器）：设定档案后 6 项目标值生效，录米饭 150 g 得 174.0 kcal，钠 3.8 mg 判"合理"（不出现"不足"）

### 变异执行记录（2026-12-30）

按闸门 A3 第 2 条执行：把 `src/domain/judge.ts` 上限型分支的 `>` 改成 `>=`（钠恰好 2000 mg 也会判过量）。

```
# 变异后
× AC-2.4：钠按上限判，1999 / 2000 合理、2001 过量，且任何值都不出现「不足」
 Tests  1 failed | 5 passed (6)

# 还原后
 Tests  34 passed (34)
```

结论：上限型的边界（"恰好等于上限仍算合理"）被 AC-2.4 单独抓住，其余 5 条不受影响。

<!-- ev AC-2.4 mutation 2026-12-30T17:31 -->

## 5 变异验证（抽验单抽到 AC-2.5 后补做）

```
# 变异：daily-summary.ts 里目标值 null 改成兜底 1800
$ corepack pnpm vitest run tests/daily-summary.test.ts -t "AC-2.5"
 × AC-2.5：档案缺失 → 合计照给、目标为空、标签一律「未设定」
AssertionError: expected 1800 to be null
      Tests  1 failed | 5 skipped (6)

# 还原后
$ corepack pnpm verify
      Tests  34 passed (34)
```

<!-- ev AC-2.5 mutation 2026-12-30T22:33 -->

结论：给缺档案填默认档会立刻被 AC-2.5 抓住——"不编标签"这条是靠断言守住的，不是靠自觉。
闸门 A3 里另外两条（AC-2.2、AC-2.4）见 §6，已执行。

## 6 变异验证（闸门 A3 剩余两条，2026-12-30 补做）

```
# AC-2.2：daily-summary.ts 去掉「count === 0 → 未设定」分支
$ corepack pnpm vitest run tests/daily-summary.test.ts -t "AC-2.2"
 × AC-2.2：当日 0 条 → 合计全 0、条数 0、状态「未记录」且不出现任何三档标签
AssertionError: expected '不足' to be '未设定'
      Tests  1 failed | 5 skipped (6)

# AC-2.4：judge.ts 上限型比较 valueTenths > targetTenths 改成 >=
$ corepack pnpm vitest run tests/daily-summary.test.ts -t "AC-2.4"
 × AC-2.4：钠按上限判，1999 / 2000 合理、2001 过量，且任何值都不出现「不足」
AssertionError: expected '过量' to be '合理'
      Tests  1 failed | 5 skipped (6)

# 还原后
$ corepack pnpm verify
      Tests  34 passed (34)
```

<!-- ev AC-2.2 mutation 2026-12-30T22:34 -->
<!-- ev AC-2.4 mutation 2026-12-30T22:34 -->

结论：AC-2.2 说明「0 条不给标签」不是顺手写的分支，去掉立刻被抓住；
AC-2.4 说明钠的 2000→合理、2001→过量这条边界是靠 `>` 而不是 `>=` 守住的。