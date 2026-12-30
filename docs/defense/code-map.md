# code-map · 代码地图（第 01 组）

> 答辩用。目的只有一个：**能指着任何一层说清"它为什么在这儿、被哪条验收标准逼出来"**。
> 这份文件只写代码里的事实；推测和未做的事在文末单独列，不和事实混在一起。

## 1 一句话定位

一个本地跑的单体 Web 应用：**录一条食物 → 折算六项营养素 → 按个人参考值判"不足/合理/过量" → 按天归档回看**。
没有账号体系、没有云端、没有前端框架；服务端 Fastify + SQLite（better-sqlite3），页面是一个 HTML + 一个 JS。

## 2 目录分层：为什么这么分

```
src/
├─ domain/          纯计算与纯类型，不碰数据库、不碰 HTTP
│  ├─ types.ts          六项营养素的键与结构
│  ├─ precision.ts      0.1 精度换算（toTenths / fromTenths）
│  ├─ estimator.ts      每 100 g 含量 → 本次摄入量
│  ├─ judge.ts          三档判定（唯一的判定入口）
│  ├─ summary.ts        按日期聚合
│  ├─ history.ts        近 N 天按天归集
│  ├─ dates.ts          日期字符串位移（UTC 计算）
│  └─ entities/         TypeORM 实体（Food / IntakeRecord / UserProfile）
├─ application/     用例层：一次操作 = 一个函数，依赖以参数注入
├─ infrastructure/  DataSource 与仓储实现（唯一认数据库的地方）
├─ config/          参考值档案与种子食物：这是"数据"，不是"逻辑"
└─ http/            Fastify 实例、路由、启动入口
```

**依赖方向是单向的**：`http → application → domain`，`infrastructure` 被 application 通过参数拿进来。
所以 `domain/` 里没有任何 import 指向数据库或框架——34 条测试里有一半可以不起数据库直接跑。

**为什么 `config/` 单独一层**：参考值（1800 kcal、55 g 蛋白、钠上限 2000 mg）和 19 种食物的六项含量都是**数据**。
把它们放代码常量里，判据和实现会混在一起；单独一层以后，改数值不动逻辑，答辩时也好回答"这个数哪来的"。

**为什么 `http/routes/` 拆成 6 个文件**：一开始是 68 行的单个 `server.ts`，加了页面、食物、档案、历史之后挤在一起。
拆法是按"面"拆：`page`（页面与静态资源）、`catalog`（食物/档案清单）、`intakes`（录入/删除）、`profile`（设定档案）、`summary`（当日汇总/某天明细）、`history`（近 7 天）。
`routes/index.ts` 一个函数就能看清对外暴露了哪些面。

## 3 逐轮实体清单（答辩重点：实体是被哪条 AC 逼出来的）

| 轮次 | 实体 | 字段 | 被哪条 `AC` 逼出来 |
|---|---|---|---|
| 迭代 1 | `FoodEntity` → `foods` 表 | `id`(text 主键)、`name`、六项 `per100g` | AC-1.1 要查到米饭及其每 100 g 含量；AC-1.2 要能判"不在库" |
| 迭代 1 | `IntakeRecordEntity` → `intake_records` 表 | `id`、`date`(索引)、`foodId`、`foodName`、`grams`、`meal`、六项 `nutrients` | AC-1.1 要"新增 1 条并回读"；AC-3.3 要按日期不串天，故 `date` 建索引 |
| 迭代 3 | `UserProfileEntity` → `user_profiles` 表 | `id` 固定 `current`(主键)、`profileId` | AC-4.1 要"设定后不传参数也拿到目标值" |

**三个设计选择，被问到时这么答**：

1. **记录表存 `foodName` 快照**，不只存 `foodId` —— 食物库改名或删掉后，历史记录仍能显示当时录的是什么。
2. **记录表存六项已折算结果的快照**，不是只存克数 —— AC-3.4 要求删除一条后汇总立刻变，且历史不随食物库调整而变。存快照最直接。
3. **档案表只存"选了哪一档"，不存目标值** —— 目标值是配置。存下来会出现"配置改了、库里还是旧值"的分裂。

## 4 DataSource 配置（逐项解释）

```ts
new DataSource({
  type: 'better-sqlite3',
  database,                       // 生产：data/intake.sqlite；测试：':memory:'
  entities: [FoodEntity, IntakeRecordEntity, UserProfileEntity],
  synchronize: true,              // 自动建表 / 补列
})
```

- **`better-sqlite3`**：同步驱动，单文件、免安装，课程演示最省事；代价是没有并发写能力，多用户场景不适合。
- **`database` 由参数传入**：测试传 `:memory:`，每个测试文件一套独立库，互不干扰。这也是 34 条测试能跑得快（1.2 秒）的原因。
- **`synchronize: true`**：改实体就自动改表结构。**代价是改字段类型可能丢数据，且没有迁移历史**。课程项目接受，生产应换成 migration。
- **`reflect-metadata`**：TypeORM 的装饰器元数据依赖它，入口第一行就必须 import。

## 5 对外路由（HTTP 面）

| 方法 | 路径 | 用途 | 对应 AC |
|---|---|---|---|
| GET | `/` | 单页界面 | 演示用，AC-1.1 的界面入口 |
| GET | `/assets/app.css`、`/assets/app.js` | 静态资源（白名单） | — |
| GET | `/foods` | 食物清单（下拉框） | AC-1.1 |
| GET | `/profiles` | 参考值档案清单（10 档） | AC-4.1 |
| POST | `/profile` | 设定档案 | AC-4.1 |
| POST | `/intakes` | 录入一条 | AC-1.1 / 1.2 / 1.3 / 1.4 / 1.7 |
| DELETE | `/intakes/:id` | 删除一条 | AC-3.4 |
| GET | `/summary` | 当日 6 项汇总 + 三档 | AC-2.1～2.5 |
| GET | `/records?date=` | 某天明细 | AC-3.3 |
| GET | `/history?days=7` | 近 7 天 | AC-3.1 / 3.2 |

**错误约定**：校验类拒绝一律 `422` + `{ reason }`；找不到资源 `404`；未捕获异常统一由 `setErrorHandler` 兜成 JSON，页面不会看到堆栈。

## 6 判定的实现要点（第 3 轮最容易错的地方）

```ts
// domain/judge.ts
if (kind === 'upper') return valueTenths > targetTenths ? '过量' : '合理';
const lower = (targetTenths * 8) / 10;   // 80%
const upper = (targetTenths * 12) / 10;  // 120%
if (valueTenths < lower) return '不足';
if (valueTenths > upper) return '过量';
return '合理';
```

- **全部换算成"十分位整数"再比较**。原因：`3 * 0.8 === 2.4000000000000004`，直接用浮点乘会让"恰好 80%"被判成"不足"。改成整数后 `24 < 24` 为假，端点落在"合理"。
- **上限型（钠）不套 8 折/12 折**：钠只比上限，永远不出"不足"。AC-2.4 就是守这一点。
- **判定用舍入后的值**，与界面显示一致；否则会出现"显示 44.0、却判不足"的自相矛盾。
- **缺档案时 6 项都返回"未设定"**，不拿默认值兜底（AC-2.5）。

## 7 测试地图（7 个文件 / 34 条）

| 文件 | 条数 | 覆盖 |
|---|---|---|
| `tests/intake.test.ts` | 6 | AC-1.1 / 1.2 / 1.3 / 1.4 / 1.7 + 日期归属 |
| `tests/daily-summary.test.ts` | 6 | AC-2.1～2.5（用例层） |
| `tests/judge.test.ts` | 5 | 80%/120% 端点、上限型、缺档案（纯函数） |
| `tests/server.test.ts` | 5 | 同上走 HTTP `inject` |
| `tests/history.test.ts` | 5 | AC-3.1～3.4 + 删除不存在返回 404 |
| `tests/profile.test.ts` | 2 | AC-4.1 |
| `tests/page.test.ts` | 5 | 页面结构、`/foods`、`/profiles`、静态资源白名单、日期框封顶 |

覆盖索引写在每个测试文件末尾（`@ac AC-x.y`），用 `node tools/ac-coverage.mjs --root . --iter N` 核对。

## 8 未做与已知问题（不要等评委问，自己先说）

| 项 | 现状 | 为什么 |
|---|---|---|
| 红证据 | 15 条全部标 `red waived` | 代码先于判据写，没有"先失败后通过"的留痕，不补造 |
| 数据库迁移 | 无，用 `synchronize: true` | 课程项目单机；生产须换 migration |
| 时区 | `localToday()` 取服务器本地日期 | 跨时区部署会算错"今天"，判据里未定义 |
| 食物与档案数值 | 19 种食物、10 档档案的量级是查表估的 | 没有逐条核对 DRI / 食物成分表，报告里不能当权威数据引用 |
| 前端测试 | 只有结构与接口断言，无点击行为自动化 | 交互靠手动在浏览器点过（`demo-script.md` 即按此写） |
| 并发 | 单进程、单文件 SQLite | 多用户会锁库，本课不在范围 |
