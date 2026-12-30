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

**尚未执行。** 闸门 A3 写明两条（克数下限 `> 0` 改 `>= 0`、去掉未来日期判断），
执行后在此补 `<!-- ev AC-1.3 mutation 时间 -->` 与 `<!-- ev AC-1.7 mutation 时间 -->`。
未执行前，本轮"绿"只说明测试通过，不说明断言够强。

## 4 与迭代 1 的关系

本轮三条校验都在录入用例入口（`src/application/intake-input.ts` 的 Zod schema 与 `record-intake.ts` 的日期判断），
不新增实体、不改表结构；"拒绝时不落库"由 AC-1.3 / AC-1.7 的"条数仍为 0"断言守住。
