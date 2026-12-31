#!/usr/bin/env node
/** 答辩前置：把一个组的材料通读一遍，产出教师展台 3 分钟该看什么的单页。
 *
 *  用法：
 *    node bin/defense-prep.mjs --group 7 --root "仓库路径"
 *    node bin/defense-prep.mjs --group 7 --root ... --out 自定义路径
 *
 *  设计原则：**只报矛盾，不下结论**。
 *  这里的每条检查都是确定性的（文件比对、集合差），不需要模型；模型的活留给"把矛盾说成人话"。
 *  不发给人看的字段一律不猜——置信度低的一律标"需人工确认"。
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const arg = (n, d = null) => {
  const i = process.argv.indexOf(`--${n}`);
  return i > -1 ? process.argv[i + 1] : d;
};
const has = (f) => process.argv.includes(`--${f}`);

const group = arg('group');
const root = path.resolve(arg('root', process.cwd()));
if (!group) {
  console.error('用法：node bin/defense-prep.mjs --group 7 --root "仓库路径"');
  process.exit(2);
}

const read = (p) => (fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '');
const walk = (dir, out = []) => {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (!/node_modules|\.git|dist/.test(e.name)) walk(p, out);
    } else out.push(p);
  }
  return out;
};

// ── 1. 读验收标准（负责人） ──────────────────────────────────────────────
function parseAcceptance() {
  // 现行落点是验收记录（S6，有"负责人"列）；旧的 acceptance.md 已裁撤，仅为兼容旧仓库而保留。
  const files = walk(path.join(root, 'docs')).filter((f) => /acceptance(-record)?\.md$/i.test(f));
  const items = [];
  for (const f of files) {
    const iter = (path.basename(path.dirname(f)).match(/iter-?(\d+)/i) || [, '?'])[1];
    const lines = read(f).split('\n');
    let header = null;
    for (const line of lines) {
      if (!line.trim().startsWith('|')) continue;
      const cells = line.split('|').slice(1, -1).map((c) => c.trim());
      if (!header && cells.some((c) => /负责人|owner/i.test(c))) {
        header = cells.map((c) => (/编号|#|标准/.test(c) ? 'id' : /负责人|owner/i.test(c) ? 'owner' : /描述|内容|标准/.test(c) ? 'desc' : 'other'));
        continue;
      }
      if (/^\|?[\s:-]+\|/.test(line) && cells.every((c) => /^:?-+:?$/.test(c))) continue;
      const idCell = cells[0] || '';
      const m = idCell.match(/(\d+)/);
      if (!m) continue;
      let owner = '';
      if (header) {
        const idx = header.indexOf('owner');
        if (idx > -1) owner = cells[idx] || '';
      }
      if (!owner) {
        const cand = cells.slice(1).find((c) => /^[A-Z甲乙丙丁]$|^[\u4e00-\u9fff]{2,4}$/.test(c) && c.length <= 4);
        owner = cand || '';
      }
      items.push({ iter, id: m[1], owner, desc: (cells[1] || '').slice(0, 60), file: path.relative(root, f) });
    }
  }
  return items;
}

// ── 2. 测试覆盖 ──────────────────────────────────────────────────────────
function coveredIds() {
  // 现行约定：验收测试在 tests/，unit 在 tests/unit/；src/ 只为兼容早期仓库。
  const tests = [...walk(path.join(root, 'tests')), ...walk(path.join(root, 'src'))]
    .filter((f) => /\.(test|spec)\.[tj]s$/.test(f));
  const set = new Set();
  for (const f of tests) {
    const txt = read(f);
    for (const m of txt.matchAll(/(?:验收标准|AC)[\s\-_#]*(\d+)/gi)) set.add(m[1]);
  }
  return set;
}

// ── 3. 验收记录 ─────────────────────────────────────────────────────────
function records() {
  const files = walk(path.join(root, 'docs')).filter((f) => /acceptance-record\.md$/i.test(f));
  const map = new Map();
  for (const f of files) {
    for (const line of read(f).split('\n')) {
      if (!line.trim().startsWith('|')) continue;
      const cells = line.split('|').slice(1, -1).map((c) => c.trim());
      const m = (cells[0] || '').match(/(\d+)/);
      if (!m) continue;
      const verdict = cells.find((c) => /通过|不通过|未做|未验/.test(c)) || '';
      map.set(m[1], verdict);
    }
  }
  return map;
}

// ── 4. 各自述记录 ────────────────────────────────────────────────────────
// 交付物规范 B6 的落点是仓库根 agent-notes.md（每人一份，或 1 个文件里 2 人各一段都署名）；
// 同时兼容 docs/ 下带姓名的 agent-notes-<名字>.md（早期落点）。
function notes() {
  const rootFiles = fs.existsSync(root)
    ? fs.readdirSync(root)
        .filter((f) => /^agent-notes(?:[-_ ].*)?\.md$/i.test(f) && fs.statSync(path.join(root, f)).isFile())
        .map((f) => path.join(root, f))
    : [];
  const docFiles = walk(path.join(root, 'docs')).filter((f) => /agent-notes/i.test(path.basename(f)));
  const files = [...new Set([...rootFiles, ...docFiles])];
  const out = [];
  for (const f of files) {
    const base = path.basename(f).replace(/\.md$/i, '');
    const txt = read(f);
    const named = base.match(/agent-notes[-_ ]?([A-Za-z\u4e00-\u9fff]{1,6})/i);
    // 单文件多人各一段（## 张三 / ## 李四）→ 按署名拆成多份，不误判为"只有 1 份"
    const sections = [...txt.matchAll(/^#{2,4}[ \t]*([A-Za-z\u4e00-\u9fff]{2,6})[ \t]*$/gm)].map((m) => m[1]);
    const whoList = named ? [named[1]] : (sections.length >= 2 ? sections : [base]);
    for (const who of whoList) {
      out.push({ who, bytes: txt.replace(/\s/g, '').length, file: path.relative(root, f) });
    }
  }
  return out;
}

// ── 5. git 提交分布（拿不到就跳过，不猜） ────────────────────────────────
function gitAuthors() {
  try {
    const out = execFileSync('git', ['log', '--format=@@%an', '--name-only'], {
      cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'],
    });
    const byAuthor = new Map();
    let cur = null;
    for (const line of out.split('\n')) {
      if (line.startsWith('@@')) {
        cur = line.slice(2).trim();
        if (!byAuthor.has(cur)) byAuthor.set(cur, 0);
      } else if (cur && line.trim()) byAuthor.set(cur, byAuthor.get(cur) + 1);
    }
    return byAuthor;
  } catch {
    return null;
  }
}

// ── 6. 盘问记录 ─────────────────────────────────────────────────────────
function grillRecord() {
  const files = walk(path.join(root, 'docs', 'grill')).filter((f) => /^group-.*\.md$/.test(path.basename(f)));
  if (!files.length) return { exists: false };
  const f = files.sort((a, b) => read(b).length - read(a).length)[0];
  const txt = read(f);
  return {
    exists: true,
    file: path.relative(root, f),
    rounds: (txt.match(/^\|\s*\d+\s*\|/gm) || []).length + (txt.match(/### 第 \d+ 轮 · 学生/g) || []).length,
    hasVerdict: /判定[:：]\s*\*{0,2}\s*(通过|有条件通过|驳回)/.test(txt),
  };
}

// ── 汇总 ────────────────────────────────────────────────────────────────
const items = parseAcceptance();
const cov = coveredIds();
const rec = records();
const nts = notes();
const gits = gitAuthors();
const grill = grillRecord();

const issues = [];
const push = (level, what, why, ask) => issues.push({ level, what, why, ask });

// 检查 A：没测试且没标"未做"（标了未做的，没测试是正常的，不该报）
const untested = items.filter((i) => !cov.has(i.id));
const fakePass = untested.filter((i) => /通过/.test(rec.get(i.id) || ''));
const unexplained = untested.filter((i) => !fakePass.includes(i) && !/未做|未验/.test(rec.get(i.id) || ''));
if (unexplained.length) {
  push('中', `${unexplained.length} 条验收标准既没有测试、也没标"未做"（标准 ${unexplained.map((i) => i.id).join('、')}）`,
    '要么测试漏写，要么验收记录没填；两种都让"验没验过"无法判断',
    '打开这几条对应的测试文件，哪个测试覆盖它？');
}
// 检查 B：记录说通过但无测试（最硬的矛盾，单列）
if (fakePass.length) {
  push('高', `${fakePass.length} 条"记录写通过、但找不到测试"（标准 ${fakePass.map((i) => i.id).join('、')}）`,
    '机器证据缺失，验收记录却有结论——这是最硬的一处矛盾',
    '你当时是怎么判定它通过的？请再演示一次');
}
// 检查 C：负责人集中
if (items.length >= 4) {
  const tally = {};
  for (const i of items) if (i.owner) tally[i.owner] = (tally[i.owner] || 0) + 1;
  const top = Object.entries(tally).sort((a, b) => b[1] - a[1])[0];
  if (top && top[1] / items.length > 0.7) {
    push('中', `${items.length} 条验收标准里有 ${top[1]} 条挂在「${top[0]}」名下`,
      '要么分工没轮换（判据岗应两人都轮到），要么署名是事后补的',
      '请另一位同学指一条不是他名下的标准，说说它怎么判定');
  }
}
// 检查 D：自述记录只有一人交
if (nts.length === 1) {
  push('中', `agent-notes 只有 1 份（${nts[0].who}）`,
    '自述记录是防"1 人干 1 人签"的第三道约束，缺一份就少一个人证',
    '另一位同学这 5 轮让 agent 做了什么、它错在哪？');
}
// 检查 E：git 作者分布（只在能读到 git 时做，且只报"完全没有提交"）
if (gits && gits.size) {
  const owners = [...new Set(items.map((i) => i.owner).filter(Boolean))];
  const missing = owners.filter((o) => ![...gits.keys()].some((a) => a.toLowerCase().includes(o.toLowerCase()) || o.toLowerCase().includes(a.toLowerCase())));
  if (missing.length && owners.length > 1) {
    push('低', `${missing.join('、')} 在 git 里没有匹配到提交`,
      '可能只是 git 用户名与代号不一致（比如用拼音），需要人工确认；若确实没有提交，则与"负责人"矛盾',
      '你们 git 里这两个名字分别是谁？');
  }
}
// 检查 F：盘问记录
if (!grill.exists) push('中', '没有盘问记录', '选题与需求没有留痕，无法核对"题目是谁选的、需求是怎么定的"', '选题时你们跟 AI 盘了什么？给我看记录');
else if (!grill.hasVerdict) push('低', '盘问记录没有判定', '跑了一半，没形成结论', '最后为什么停下了？');

// 建议抽验：优先"记录通过但无测试"，其次"没测试也没标未做"，最后第一条
const suggest = fakePass[0] || unexplained[0] || items[0] || null;

// ── 输出 ────────────────────────────────────────────────────────────────
const L = [];
const high = issues.filter((i) => i.level === '高').length;
L.push(`# 答辩前置单 · 第 ${group} 组`, '');
L.push(`- 生成：${new Date().toLocaleString('zh-CN', { hour12: false })}`);
L.push(`- 材料：验收标准 ${items.length} 条 · 有测试 ${items.filter((i) => cov.has(i.id)).length} 条 · 验收记录 ${rec.size} 条 · 自述 ${nts.length} 份 · 盘问记录 ${grill.exists ? '有' : '无'}`);
L.push(`- **一句话**：${issues.length ? `${issues.length} 处需人工确认，其中高风险 ${high} 处` : '没发现矛盾，展台可快速通过'}`, '');

L.push('## 必看（按风险排，最多 3 条）', '');
if (!issues.length) L.push('（无）');
issues.slice(0, 3).forEach((i, n) => {
  L.push(`${n + 1}. **${i.what}**`);
  L.push(`   - 为什么：${i.why}`);
  L.push(`   - 现场动作（30–60 秒）：${i.ask}`);
});
L.push('');

L.push('## 建议抽验哪条标准', '');
if (suggest) {
  L.push(`**标准 ${suggest.id}**（迭代 ${suggest.iter}${suggest.owner ? `，负责人 ${suggest.owner}` : ''}）`);
  L.push('');
  L.push(`> ${suggest.desc || '（无描述）'}`);
  L.push('');
  L.push(`理由：${fakePass.includes(suggest) ? '记录写"通过"但找不到测试——机器证据缺失，一问就露。' : unexplained.includes(suggest) ? '这条既没测试也没标"未做"，最容易出现"能演示、验不了"。' : '先抽第一条，快速建立基线。'}`);
} else L.push('（材料里没有验收标准，说明这组没进入过验收）');
L.push('');

L.push('## 矛盾清单', '');
if (!issues.length) L.push('（无）');
else {
  L.push('| 风险 | 现象 | 可能解释 | 问一句 |');
  L.push('|---|---|---|---|');
  for (const i of issues) L.push(`| ${i.level} | ${i.what} | ${i.why} | ${i.ask} |`);
}
L.push('');

// 五问权威副本在 harness/docs/展台答辩-教师操作流程.md §3；教师现场选用 1–2 问，不交给 AI。
L.push('## 教师现场提问提示（五问，现场选用，不交给 AI）', '');
[
  '抽一条验收标准，现场跑：先红后绿给我看。',
  '这条标准的"被拒"怎么判？为什么是这个判定结果。',
  '这一版砍掉了什么？砍掉它，谁会在什么情况下受影响。',
  '并发 / 超时 / 重复提交，哪一个你没把握？打算怎么验证。',
  '如果明天换一个人接手，你一句话告诉他"哪里最容易坏"。',
].forEach((q, n) => L.push(`${n + 1}. ${q}`));
L.push('');
L.push('---', '');
L.push('> 这张单只报矛盾，不下结论。"可能解释"一栏是给学生解释的机会，不是判词。');

const outFile = path.resolve(arg('out', path.join(root, 'docs', 'defense', `group-${String(group).padStart(2, '0')}-packet.md`)));
fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, L.join('\n') + '\n', 'utf8');
console.log(`材料：标准 ${items.length} · 有测试 ${items.filter((i) => cov.has(i.id)).length} · 记录 ${rec.size} · 自述 ${nts.length} · 盘问 ${grill.exists ? '有' : '无'}`);
console.log(`矛盾 ${issues.length} 处（高风险 ${high}）`);
console.log(`已生成：${outFile}`);
