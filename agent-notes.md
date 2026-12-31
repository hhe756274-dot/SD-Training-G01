# agent-notes

> 每人每轮三行：**我让 agent 做了什么 / 它错在哪 / 我怎么发现的**。
> 与 `docs/trace/iter-N.jsonl` 的 coding 轨迹交叉看——轨迹记"发生了什么"，这里记"我怎么判断的"。
> 署名：**甲 = 何硕森，乙 = 李存焜**（2026-12-30 填入）。

---

## 第 1 轮（2026-12-30）· 垂直切片与 §8 技术栈对齐

### 何硕森（甲）

- **我让 agent 做了什么**：按 PRD §8 把切片从 `node:test` 换成 Vitest + Zod + Fastify + TypeORM/better-sqlite3，
  再把 `domain/ application/ http/ infrastructure/` 整体挪进 `src/`，最后补 `git init` 与 pre/post-commit 钩子。
- **它错在哪**：三处。① 把 `application/intake-input.ts` 写到了 `E:\文档\Trae-CN\emp_20261228_02`——
  漏了 `temp_` 前缀，在工作区外生成了一个目录；② 沿用 `node --test tests/` 当门禁，在 Node 24 + Windows 下直接报
  `MODULE_NOT_FOUND`（它把目录当模块路径解析）；③ `plan-check` 连红两次，第二次是它在 PRD 的 US-4 段里写了
  "AC-1.5 / AC-1.6"，这两条编号因此被算成 US-4（必须级）的场景。
- **我怎么发现的**：① `Get-ChildItem` 列文件时提示正确路径下没有该文件，才发现写到了另一个目录，随即删掉重写；
  ② `corepack pnpm verify` 退出码 1 并打印 `Error: Cannot find module ...\temp_20261228_02\tests`；
  ③ 跑 `node tools/plan-check.mjs --root .`，输出 `C2 未排：AC-1.5、AC-1.6`，回看 `tools/plan-check.mjs` 的
  `parsePrd()` 才明白它按 `### US-n` 切块、块内出现任意 AC 编号即计入该故事的必须级。

### 李存焜（乙）

> **本段必须本人写，我不代写。** 下面是三行空位与要求，填不出就照实标"本轮未参与"，不要编。

1. **我让 agent 做了什么**：待本人补写（写清哪条 AC、什么动作，并给出 `src/文件.ts:行` 指向）
2. **它错在哪**：待本人补写（一个具体的错：生成了什么不对的代码 / 哪个测试没过 / 哪处理解偏了）
3. **我怎么发现的**：待本人补写（跑了什么命令、看到哪一行输出、翻了什么）

---

## 第 2 轮（2026-12-30）· 入口校验三条

### 何硕森（甲）

<!-- 草稿：按 `docs/iter-02/evidence.md` 与 `docs/trace/iter-02.jsonl` 拟，待本人核对并改写成自己的话 -->

- **我让 agent 做了什么**：让它把三条入口校验落成代码——克数必须大于 0、单条不超过 2000 g（`src/application/intake-input.ts` 的 Zod schema），
  以及不许记未来日期（`src/application/record-intake.ts` 里 `input.date > deps.today` 直接拒），再配上 AC-1.3 / AC-1.4 / AC-1.7 三条测试。
- **它错在哪**：两处。① **顺序错**：实现和测试一批写完，没有"先写测试、看到红、再写实现"，导致 `ac-coverage` 一条失败输出都拿不到，
  这一轮 3 条 AC 的红证据只能全标"豁免"；② 它帮我补闸门 B 区时只写了"同意"，没有逐条批注和时间戳，
  `approve.mjs` 直接判不合格，签字写不进去。
- **我怎么发现的**：① 跑 `node tools/ac-coverage.mjs --root . --iter 2`，输出里三条 AC 全部提示缺红证据，
  再翻 `docs/iter-02/evidence.md` 才发现根本没有失败记录可贴；② 跑 `node tools/approve.mjs 2 --by 何硕森` 报 B 区不合格，
  打开 `tools/gate-check.mjs` 才看到规则是"每条 AC 要有判断 + 理由 + 时间戳，理由不少于 20 字"。
  后来补做的两次变异（`.gt(0)` 改 `.gte(0)`、未来日期判断改死），两条都只有对应 AC 变红，说明断言本身是够强的——
  缺的只是"先红"这个过程。

---

## 第 3 轮（2026-12-30）· 当日汇总与三档判断

### 何硕森（甲）

- **我让 agent 做了什么**：按"配置驱动"实现三档判断——把判定方向（区间型 / 上限型）做成配置字段而不是代码里的分支，判定在十分位整数域比较，缺档案返回"未设定"；随后让它补 AC-2.2 的标签断言，并把两处错位的 AC 编号改对。
- **它错在哪**：它先查了工作区，认定是空的，然后另起一套 `domain/reference-intakes.ts` + `domain/evaluate-daily.ts`，字段名用 `carbohydrate`；而项目里已有 `config/nutrient-reference.ts`（字段是 `carb`），于是出现两套并行实现、字段名还不一致。它给的验证命令 `node --test tests/` 在 Node 24 + Windows 下直接报 `MODULE_NOT_FOUND`。
- **我怎么发现的**：跑测试时输出里冒出几条我没见过的用例名（"区间型：80% / 120% 两端都算「合理」""参考值配置校验：目标值非正整数时拒绝加载"），条数也对不上——据此判断存在另一版实现；翻文件时间戳（已有文件 11:12–11:13，它新建的 11:13:58–11:14:15）确认后，要求删掉重复的那套、只留一套。

---

## 第 4 轮（2026-12-30）· 历史回看与删除

### 何硕森（甲）

<!-- 草稿：按 `docs/iter-04/evidence.md` §5/§6 与 `docs/iter-04/retro.md` 拟，待本人核对并改写成自己的话 -->

- **我让 agent 做了什么**：让它做历史这一块——最近 7 天按日期汇总（`src/domain/history.ts` + `src/application/history-list.ts`）、
  按日期取某天明细、单条删除（删不存在的要回 404），再把前端"最近 7 天 + 某天明细"接上；
  中间它把 `server.ts` 拆成 `src/http/routes/*`，我要求拆完立刻整轮跑测试。
- **它错在哪**：两处。① **测试太弱**：AC-3.1 只断言"有记录的天数是 7 行"，没断言窗口左端点是哪天，
  所以把 `-(days - 1)` 改成 `-days`（窗口从 7 天变 8 天）测试照样全绿，变异存活；
  ② 拆路由时**漏了 `POST /profile`**，档案设定直接 404，它自己没提，是测试抓到的。
- **我怎么发现的**：① 我故意把窗口改成 8 天再跑 `vitest run tests/history.test.ts -t "AC-3.1"`，输出居然是 `Tests 1 passed`——
  本该变红却没红，说明断言是弱的；补上 `expect(body.from).toBe('2026-12-24')` 再跑同一变异，
  报 `expected '2026-12-23' to be '2026-12-24'` 才确认补对了；
  ② 拆完路由跑整轮测试，`tests/profile.test.ts` 两条变红、返回 404，才发现 `routes/index.ts` 漏注册了档案那条。

---

## 今日其他留痕（供 `retro.md` 与报告素材取用，不是正文）

- **PRD 原件缺失**：`docs/需求文档.md` 引用的 v0.2 在本机与课程包中均未找到；已按《整体迭代计划》重建为 v0.3 并在文档里标明，未冒充原件。
- **计划引错章节**：计划里"参考值属配置不入库，见 PRD §8"是错的——课程模板中 §8 是"约束/技术栈"，参考值应写进 §4.3"数字从哪来"。
- **门禁口径已对齐**：模板要求 Vitest + `pnpm verify`（含类型检查与 lint），现已是 Vitest 5 + `pnpm verify`（tsc + eslint + vitest），27 条用例全绿。
- **pnpm 的两个坑**：本机没有 pnpm，靠 `corepack` 拿到 12.31.0；且 pnpm 12 的构建白名单键已改成 `allowBuilds`（映射写法），旧的 `onlyBuiltDependencies` 会被忽略并让 `pnpm install` 直接失败。
- **TypeScript 版本冲突**：默认装到 7.1.2，typescript-eslint 8.77 直接拒绝启动（"does not support TS 7.0"），降到 6.0.3 后 lint 才通。
- **闸门曾经形同虚设**：课程包把"实质代码"定义在 `src/` 下，而代码原先在仓库根，`gate-check` 于是判定"src/ 实质代码：无"并放行；已整体挪进 `src/`，现在它如实报红，等签字。
- **git 是现装的**：本机没有 git，winget 第一次因网络中断失败、重试成功；仓库 `git init` 后分支由 master 改为 main，钩子才算真正装上。
- **验收员不能自己兼**：验收记录模板写明"验收员（另一组）判通过后签字"，本组两轮记录的判定与签字得等另一组。
- **测试标题编号错位**：`AC-2.1 当日 0 条` 应为 AC-2.2；`AC-2.1 / AC-2.2 三条记录` 应为 AC-2.1。已改。

---

## 填写规则（别删）

- 三行必须具体到**动作与现象**："它写得不好"不算，"它把 `carb` 写成 `carbohydrate`，导致两套配置并存"才算。
- "我怎么发现的"要写**触发动作**（跑了什么命令、看到哪一行输出、翻了什么时间戳），不能写"我一看就知道"。
- 同一轮两人各写一份，不合并成一段。
