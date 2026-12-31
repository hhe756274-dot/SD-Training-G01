# 互验记录 · 第 3 轮

## 第 3 轮（2026-12-31）

**验收组**：第 21 组　　**被验组**：第 01 组　　**验收员**：zsh66-ZD（朱思涵）

---

## 1. 逐条判定（对着被验组的 `acceptance-record.md`）

| 验收标准 | 我判 | 我依据什么（跑了什么命令 / 看了哪行） |
|---|---|---|
| AC-2.1 | ☑未通过 | 读 `tests/daily-summary.test.ts:49-69`：断言 `count===3`、`status==='已记录'`、`referenceLabel`、6 项 `target` 非空、`tier` ∈ 三档、`protein` 值 15.9/目标 55/标签“不足”、`energy` 的 `value===297`；**没有断言 `energy` 的 `tier` 为“不足”**，而判定条件写“蛋白质 15.9 g 与能量 297.0 kcal 判不足”；`tests/server.test.ts:43-62` 也只精确断言 `protein` 一项 → 证据缺一条断言，记不通过 |
| AC-2.2 | ☑通过 | `tests/daily-summary.test.ts:121-131`：`count===0`、`status==='未记录'`、6 项 `value===0` 且 `tier==='未设定'`；`tests/server.test.ts:76-83` 对 HTTP 同样断言 count/status/tier；空记录不抛错 |
| AC-2.3 | ☑未通过 | 读 `tests/daily-summary.test.ts:71-88`：只构造并断言 `protein=44.0 → 合理` 与 `protein=43.9 → 不足`；判定条件要求的 **66.0 → 合理、66.1 → 过量** 在引用的验收用例里没有任何断言。另查到 `tests/judge.test.ts:9-12` 在领域单测里断言了 66.0/66.1，但不在本 AC 证据栏（gate A1 自述因 ac-coverage C4 不许验收测试 import `src/domain` 才把指向从 judge.test 改到用例层）→ 验收层证据不足，记不通过 |
| AC-2.4 | ☑通过 | `tests/daily-summary.test.ts:90-105`：`tierForSodium(1999)==='合理'`、`2000==='合理'`、`2001==='过量'`、`0==='合理'`，覆盖判定条件四种情形且无“不足” |
| AC-2.5 | ☑通过 | `tests/daily-summary.test.ts:107-119`：`referenceLabel===null`、6 项 `target===null`、`tier==='未设定'`、`protein.value===15.9`；`tests/server.test.ts:64-74` 对 HTTP 同样断言；界面“参考值未设定”由 `referenceLabel===null` 驱动（`public/app.js:72`），证据与实现一致。附注：本场景未单独断言 `status` 字段（该字段只有“未记录/已记录”两值，判断条件的“状态”指的是界面 pill） |
| AC-4.1 | ☑通过 | `tests/profile.test.ts:45-81`：先断言未设定时无目标/无三档标签；`POST /profile {profileId:'female-18-49-light'}` → 201、label 正确；随后**不带 profile** 调 `/summary`，断言 `referenceLabel`、`energy.target===1800`、`protein.target===55`、`sodium.target===2000`、`energy.tier==='不足'`、`sodium.tier==='合理'`；第 2 个用例断言未知档案 422 且不覆盖已设定档案。附注：gate A1 中“再翻历史仍成立”未在本条断言 |

## 2. 对抗条目（必填至少 1 条）

| 争议点 | 我为什么不通过 | 对方为什么坚持 | 最后怎么收场 |
|---|---|---|---|
| **AC-2.3 的 80%/120% 只测了 80% 一侧** | 判定条件写的是四档：43.9 不足 / 44.0 合理 / 66.0 合理 / 66.1 过量“两端闭区间”。`tests/daily-summary.test.ts:71-88` 只断言 43.9 与 44.0；只测下界，上界比较符被改成 `>` 或 `>=` 这类错误在验收测试里抓不到 | 被验组在 `docs/iter-03/gate.md` AC-2.3 的“测试”行注明：原指向 `tests/judge.test.ts`（第 9-12 行确有 66.0→合理、66.1→过量的断言），因 ac-coverage 的 C4 不许验收测试 import `src/domain` 才改指 `tests/daily-summary.test.ts`；即他们坚持“66.0/66.1 已被领域单测覆盖，用例层调用同一个 `judgeTier`” | 未达成一致：验收组维持 **AC-2.3 不通过**（验收层证据缺两档），要求把 66.0/66.1 用构造记录值的方式补进 `tests/daily-summary.test.ts:71` 同一用例；属非阻断，记入被验组 `retro.md` 下轮候选 |

## 3. 一句话建议

在 `tests/daily-summary.test.ts:71` 的用例里补 `protein: 66` → “合理”与 `protein: 66.1` → “过量”两个断言（只用构造记录，不 import 领域层，符合 C4）；在 `:49` 补 `energy.tier === '不足'`，让 AC-2.1、AC-2.3 的判定条件与证据逐字对齐。

---

**验收员签名**：zsh66-ZD（第 21 组 朱思涵）　2026-12-31
