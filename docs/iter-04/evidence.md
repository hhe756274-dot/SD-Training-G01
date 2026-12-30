# 证据 · 迭代 4（历史回看与删除）

> 本轮 AC：AC-3.1、AC-3.2、AC-3.3、AC-3.4。
> 本轮**没有闸门文件**（gate.md 缺失），顺序倒错见 `docs/iter-01/evidence.md` §4。

---

## 1 绿证据

```
$ corepack pnpm verify
 ✓ tests/history.test.ts (5 tests)
 Test Files  7 passed (7)
      Tests  34 passed (34)
```

<!-- ev AC-3.1 green 2026-12-30T16:24 -->
<!-- ev AC-3.2 green 2026-12-30T16:24 -->
<!-- ev AC-3.3 green 2026-12-30T16:24 -->
<!-- ev AC-3.4 green 2026-12-30T16:24 -->

## 2 红证据（如实豁免）

<!-- ev AC-3.1 red waived 实现先于判据，7 天窗口与测试同批写下，无失败留痕 -->
<!-- ev AC-3.2 red waived 同上：空历史分支与测试同时完成 -->
<!-- ev AC-3.3 red waived 同上：跨日期明细与测试同时完成 -->
<!-- ev AC-3.4 red waived 同上：删除后汇总同步与测试同时完成 -->

## 3 变异验证

`IntakeRepository.deleteById` 恒返回 true 这条（会让"删除不存在返回 404"变红）**已于 2026-12-30 执行，见 §6**；
`<!-- ev AC-3.2 mutation 2026-12-30T22:33 -->` 是抽验单抽到 AC-3.2 后补做的，见 §5。

## 4 已知覆盖不足（如实记录）

- AC-3.3 的测试在同一条用例内写入两个日期的记录，验证"明细按记录日期过滤"；
  "凌晨录入归属前一天"这一层没有单独的时钟注入，未覆盖到的部分不在验收记录里宣称通过。

## 5 变异验证（抽验单抽到 AC-3.2 后补做）

```
# 变异：history.ts 的 Map 初始化时塞一行 1970-01-01 占位
$ corepack pnpm vitest run tests/history.test.ts -t "AC-3.2"
 × AC-3.2：一条记录都没有 → 0 行且不报错
AssertionError: expected [ { date: '1970-01-01', …(2) } ] to deeply equal []
      Tests  1 failed | 4 skipped (5)

# 还原后
$ corepack pnpm verify
      Tests  34 passed (34)
```

<!-- ev AC-3.2 mutation 2026-12-30T22:33 -->

结论：空历史返回 0 行这件事有断言守着；塞一行占位会立刻变红。

## 6 变异验证（闸门 A3 两条，2026-12-30 补做）

```
# deleteById 恒返回 true（不检查 affected）
$ corepack pnpm vitest run tests/history.test.ts -t "删除不存在"
 × 删除不存在的记录返回 404
AssertionError: expected 204 to be 404
      Tests  1 failed | 4 skipped (5)
```

<!-- ev AC-3.4 mutation 2026-12-30T22:34 -->

**AC-3.1 的窗口变异第一次没被抓住**，这是这次变异最有价值的一条发现：

```
# 变异：history-list.ts 的 -(days - 1) 改成 -days（窗口 7 天变 8 天）
$ corepack pnpm vitest run tests/history.test.ts -t "AC-3.1"
      Tests  1 passed | 4 skipped (5)        ← 变异存活，断言太弱
```

原因：测试只断言"有记录的天数是 7"，而 12-23 那天本来就没有记录，窗口多算一天也照样 7 行。
处置：给 AC-3.1 补一条窗口左端点断言（`expect(body.from).toBe('2026-12-24')`），再跑同一变异：

```
$ corepack pnpm vitest run tests/history.test.ts -t "AC-3.1"
 × AC-3.1：12-24 至 12-30 每天 1–3 条 → 7 行、按日期倒序、每行有能量与条数
AssertionError: expected '2026-12-23' to be '2026-12-24'
      Tests  1 failed | 4 skipped (5)

# 还原后
$ corepack pnpm verify
      Tests  34 passed (34)
```

<!-- ev AC-3.1 mutation 2026-12-30T22:34 -->

结论：这次变异先证明"测试是弱的"，补断言后才证明"修复是对的"。只写"变异已做"而不写这一轮，
等于把发现的最重要一条藏起来。