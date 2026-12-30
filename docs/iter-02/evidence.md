# 证据 · 迭代 2（录入校验三条）

> 本轮 AC：AC-1.3、AC-1.4、AC-1.7。
> **本轮闸门是事后补写的**（见 `gate.md` A0 后的说明与 `docs/iter-01/evidence.md` §4）：实现与测试先于判据成形。

---

## 1 绿证据

```
$ corepack pnpm verify
 ✓ tests/intake.test.ts (6 tests)
 ✓ tests/server.test.ts (5 tests)
 Test Files  7 passed (7)
      Tests  34 passed (34)
```

<!-- ev AC-1.3 green 2026-12-30T17:35 -->
<!-- ev AC-1.4 green 2026-12-30T17:35 -->
<!-- ev AC-1.7 green 2026-12-30T17:35 -->

## 2 红证据（如实豁免）

<!-- ev AC-1.3 red waived 克数校验与测试同批写下，没有先失败后通过的留痕 -->
<!-- ev AC-1.4 red waived 同上：2000 g 上限与测试同时完成 -->
<!-- ev AC-1.7 red waived 同上：未来日期判断与测试同时完成 -->

## 3 变异验证

闸门 A3 写明两条（克数下限 `> 0` 改 `>= 0`、去掉未来日期判断），**已于 2026-12-30 补做，见 §6**；
本轮的 `<!-- ev AC-1.4 mutation 2026-12-30T22:33 -->` 是抽验单抽到 AC-1.4 后补做的，见 §5。

## 4 与迭代 1 的关系

本轮三条校验都在录入用例入口（`src/application/intake-input.ts` 的 Zod schema 与 `record-intake.ts` 的日期判断），
不新增实体、不改表结构；"拒绝时不落库"由 AC-1.3 / AC-1.7 的"条数仍为 0"断言守住。

## 5 变异验证（抽验单抽到 AC-1.4 后补做）

```
# 变异：intake-input.ts 的 .max(2000) 改成 .max(20000)
$ corepack pnpm vitest run tests/intake.test.ts -t "AC-1.4"
 × AC-1.4：2001 g 被拒、2000 g 接受
AssertionError: expected { ok: true, record: { …(7) } } to deeply equal
  { ok: false, reason: '单条上限 2000 g' }
      Tests  1 failed | 5 skipped (6)

# 还原后
$ corepack pnpm verify
      Tests  34 passed (34)
```

<!-- ev AC-1.4 mutation 2026-12-30T22:33 -->

结论：上限改成 20000 后只有 AC-1.4 变红、其余 5 条仍绿，说明该断言真的在守 2000 g 这条线。
**红证据仍然缺**（`red` 标记不补）：这次变异证明的是"断言够强"，不是"实现之前先看到了失败"。

## 6 变异验证（闸门 A3 剩余两条，2026-12-30 补做）

```
# AC-1.3：intake-input.ts 的 .gt(0) 改成 .gte(0)
$ corepack pnpm vitest run tests/intake.test.ts -t "AC-1.3"
 × AC-1.3：0 g 与 -100 g 被拒，且不落库
AssertionError: expected { ok: true, record: { …(7) } } to deeply equal
  { ok: false, reason: '克数必须大于 0' }
      Tests  1 failed | 5 skipped (6)

# AC-1.7：record-intake.ts 的 input.date > deps.today 改成 > '9999-12-31'
$ corepack pnpm vitest run tests/intake.test.ts -t "AC-1.7"
 × AC-1.7：未来日期被拒，该日仍 0 条
AssertionError: expected { ok: true, record: { …(7) } } to deeply equal
  { ok: false, reason: '不能记录未来日期' }
      Tests  1 failed | 5 skipped (6)

# 还原后
$ corepack pnpm verify
      Tests  34 passed (34)
```

<!-- ev AC-1.3 mutation 2026-12-30T22:34 -->
<!-- ev AC-1.7 mutation 2026-12-30T22:34 -->

结论：两条都只让对应 AC 变红，入口校验确实由断言守着。
