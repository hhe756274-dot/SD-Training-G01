# retro · 第 1 轮复盘（2026-12-30）

- **卡在哪 / 怎么解**：装依赖时 `pnpm install` 直接失败（`ERR_PNPM_IGNORED_BUILDS`）——pnpm 12 已把 `onlyBuiltDependencies` 换成 `allowBuilds`，而且要写成映射不是列表。解法：在 `pnpm-workspace.yaml` 里按新格式声明 better-sqlite3 与 esbuild 允许构建。（证据：`pnpm-workspace.yaml`；另 `typescript@7` 与 `typescript-eslint@8` 不兼容，降到 6.0.3，见 `package.json`）
- **代价**：砍掉 AC-1.5（当日 20 条上限）与 AC-1.6（同日同食物两条都留）：这两条都是"极端用量/重复录入"的边界，半天里做骨架 + 一条主路径 + 一条异常刚好，硬加就会写出没有测试的判据。不砍的话，验收记录会多两条空壳。
- **下轮候选**：克数下限、单条上限、未来日期三条校验，已抄进《整体迭代计划》§2 第 2 轮。
