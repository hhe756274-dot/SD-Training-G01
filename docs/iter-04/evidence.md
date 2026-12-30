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

`IntakeRepository.deleteById` 恒返回 true 这条（会让"删除不存在返回 404"变红）**仍未执行**；
`<!-- ev AC-3.2 mutation 2026-12-30T22:33 -->` 是抽验单抽到 AC-3.2 后补做的，见 §5。
执行后在此补 `<!-- ev AC-3.4 mutation 时间 -->`。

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
