const MEAL = { breakfast: '早餐', lunch: '午餐', dinner: '晚餐', snack: '加餐' };
const UNIT = { energy: 'kcal', protein: 'g', fat: 'g', carb: 'g', sodium: 'mg', fiber: 'g' };

const $ = (id) => document.getElementById(id);

const now = new Date();
const pad = (n) => String(n).padStart(2, '0');
const todayStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

const state = { date: todayStr };

/** 统一请求：永不抛异常，返回 { status, body }，由调用方决定怎么提示 */
async function api(path, options) {
  try {
    const response = await fetch(path, options);
    const text = await response.text();
    return { status: response.status, body: text ? JSON.parse(text) : null };
  } catch {
    return { status: 0, body: { reason: '连不上服务，检查后台是否还开着' } };
  }
}

let toastTimer;
function toast(message, kind = 'ok') {
  const node = $('toast');
  node.textContent = message;
  node.className = 'show' + (kind === 'bad' ? ' bad' : '');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { node.className = ''; }, 2200);
}

function setErr(message) { $('entryErr').textContent = message ?? ''; }

async function withBusy(button, text, task) {
  const original = button.textContent;
  button.disabled = true;
  button.textContent = text;
  try {
    return await task();
  } finally {
    button.disabled = false;
    button.textContent = original;
  }
}

/* ---------- 数据加载 ---------- */

async function loadProfiles() {
  const { body } = await api('/profiles');
  const profiles = body?.profiles ?? [];
  $('profile').innerHTML = profiles
    .map((p) => `<option value="${p.id}">${p.label}</option>`)
    .join('');
}

async function loadFoods() {
  const { body } = await api('/foods');
  const foods = body?.foods ?? [];
  $('food').innerHTML = foods
    .map((f) => `<option value="${f.id}">${f.name}</option>`)
    .join('');
  if (foods.length === 0) toast('食物库是空的，先跑一次 pnpm dev 灌种子数据', 'bad');
}

async function loadSummary() {
  const { status, body } = await api(`/summary?date=${state.date}`);
  if (status !== 200) { $('summaryState').textContent = body?.reason ?? '汇总加载失败'; return; }

  $('summaryDate').textContent = body.date;
  const profilePill = body.referenceLabel
    ? `<span class="pill">${body.referenceLabel}</span>`
    : '<span class="pill empty">参考值未设定</span>';
  $('summaryState').innerHTML =
    `<span class="muted">${body.status}（${body.count} 条）</span> ` + profilePill;

  $('summaryBody').innerHTML = body.items.map((item) => {
    const value = `${item.value.toFixed(1)} <span class="muted">${UNIT[item.key]}</span>`;
    const target = item.target === null ? '<span class="muted">—</span>' : `${item.target} <span class="muted">${UNIT[item.key]}</span>`;
    return `<tr>
      <td>${item.label}</td>
      <td class="num">${value}</td>
      <td class="num">${target}</td>
      <td><span class="tag t-${item.tier}">${item.tier}</span></td>
    </tr>`;
  }).join('');
}

async function loadHistory() {
  const { status, body } = await api('/history?days=7');
  if (status !== 200) { $('historyState').textContent = body?.reason ?? '历史加载失败'; return; }

  if (body.rows.length === 0) {
    $('historyState').textContent = '';
    $('historyBody').innerHTML = '<tr><td colspan="3" class="empty">最近 7 天还没有记录</td></tr>';
    return;
  }
  $('historyState').textContent = '';
  $('historyBody').innerHTML = body.rows.map((row) => `
    <tr class="day${row.date === state.date ? ' active' : ''}" data-date="${row.date}">
      <td>${row.date}</td>
      <td class="num">${row.count}</td>
      <td class="num">${row.energy.toFixed(1)} <span class="muted">kcal</span></td>
    </tr>`).join('');

  for (const tr of $('historyBody').querySelectorAll('tr.day')) {
    tr.onclick = () => loadDetail(tr.dataset.date);
  }
}

async function loadDetail(date) {
  state.date = date;
  $('detailDate').textContent = date;
  const { status, body } = await api(`/records?date=${date}`);
  if (status !== 200) {
    $('detailBody').innerHTML = `<tr><td colspan="5" class="empty">${body?.reason ?? '明细加载失败'}</td></tr>`;
    return;
  }
  if (body.records.length === 0) {
    $('detailBody').innerHTML = '<tr><td colspan="5" class="empty">这天还没有记录</td></tr>';
    return;
  }
  $('detailBody').innerHTML = body.records.map((r) => `
    <tr>
      <td>${r.foodName}</td>
      <td class="num">${r.grams} <span class="muted">g</span></td>
      <td>${MEAL[r.meal]}</td>
      <td class="num">${r.nutrients.energy.toFixed(1)} <span class="muted">kcal</span></td>
      <td><button class="danger" data-id="${r.id}" data-name="${r.foodName}" data-grams="${r.grams}">删除</button></td>
    </tr>`).join('');

  for (const btn of $('detailBody').querySelectorAll('button.danger')) {
    btn.onclick = () => removeRecord(btn.dataset.id, btn.dataset.name, btn.dataset.grams, btn);
  }
}

async function removeRecord(id, name, grams, button) {
  if (!window.confirm(`删除「${name} ${grams} g」这条记录？删了要重新录。`)) return;
  await withBusy(button, '删除中…', async () => {
    const { status, body } = await api(`/intakes/${id}`, { method: 'DELETE' });
    if (status !== 204) { setErr(body?.reason ?? '删除失败'); toast('删除失败', 'bad'); return; }
    toast('已删除');
    await refreshAll();
  });
}

async function refreshAll() {
  await Promise.all([loadSummary(), loadHistory(), loadDetail(state.date)]);
}

/* ---------- 交互 ---------- */

$('entryForm').addEventListener('submit', async (event) => {
  event.preventDefault();          // 回车与点按钮走同一条路径
  setErr('');

  const button = $('submit');
  await withBusy(button, '记录中…', async () => {
    const { status, body } = await api('/intakes', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        foodId: $('food').value,
        grams: Number($('grams').value),
        meal: $('meal').value,
        date: $('date').value,
      }),
    });
    if (status !== 201) {
      setErr(body?.reason ?? '记录失败');
      toast(body?.reason ?? '记录失败', 'bad');
      return;
    }
    toast(`已记录 ${body.foodName} ${body.grams} g`);
    state.date = $('date').value;
    await refreshAll();
  });
});

$('saveProfile').addEventListener('click', async () => {
  const button = $('saveProfile');
  await withBusy(button, '设定中…', async () => {
    const { status, body } = await api('/profile', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ profileId: $('profile').value }),
    });
    if (status !== 201) { toast(body?.reason ?? '设定失败', 'bad'); return; }
    toast(`档案已设为「${body.label}」`);
    await Promise.all([loadSummary()]);
  });
});

$('date').addEventListener('change', async () => {
  state.date = $('date').value;
  await refreshAll();
});

/* ---------- 启动 ---------- */

const dateInput = $('date');
dateInput.value = todayStr;
dateInput.max = todayStr;         // 前端也不给选未来日期，后端仍会再拒一次

await Promise.all([loadProfiles(), loadFoods()]);
await refreshAll();
