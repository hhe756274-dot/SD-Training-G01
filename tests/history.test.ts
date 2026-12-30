import type { FastifyInstance } from 'fastify';
import type { DataSource } from 'typeorm';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { Food } from '../src/domain/types.ts';
import { buildServer } from '../src/http/server.ts';
import { createDataSource } from '../src/infrastructure/data-source.ts';
import { FoodRepository } from '../src/infrastructure/repositories.ts';

const TODAY = '2026-12-30';
const PROFILE_ID = 'female-18-49-light';

const foods: Food[] = [
  { id: 'f-rice', name: '米饭', per100g: { energy: 116, protein: 2.6, fat: 0.3, carb: 25.9, sodium: 2.5, fiber: 0.3 } },
  // 测试用高能量样本：100 g = 363.0 kcal，便于凑出 AC-3.4 的 900.0 / 726.0
  { id: 'f-dense', name: '高能样本', per100g: { energy: 363, protein: 0, fat: 0, carb: 0, sodium: 0, fiber: 0 } },
];

let dataSource: DataSource;
let app: FastifyInstance;

beforeEach(async () => {
  dataSource = createDataSource(':memory:');
  await dataSource.initialize();
  await new FoodRepository(dataSource).saveAll(foods);
  app = buildServer({ dataSource, today: () => TODAY });
});

afterEach(async () => {
  await app.close();
  await dataSource.destroy();
});

const post = (payload: Record<string, unknown>) => app.inject({ method: 'POST', url: '/intakes', payload });

const recordsOf = async (date: string) => {
  const response = await app.inject({ method: 'GET', url: `/records?date=${date}` });
  return { status: response.statusCode, body: response.json() };
};

describe('历史回看', () => {
  it('AC-3.1：12-24 至 12-30 每天 1–3 条 → 7 行、按日期倒序、每行有能量与条数', async () => {
    const plan: Array<[string, number]> = [
      ['2026-12-24', 1],
      ['2026-12-25', 2],
      ['2026-12-26', 3],
      ['2026-12-27', 1],
      ['2026-12-28', 2],
      ['2026-12-29', 3],
      ['2026-12-30', 1],
    ];
    for (const [date, times] of plan) {
      for (let i = 0; i < times; i += 1) {
        const response = await post({ date, foodId: 'f-rice', grams: 150, meal: 'lunch' });
        expect(response.statusCode).toBe(201);
      }
    }

    const response = await app.inject({ method: 'GET', url: '/history' });
    expect(response.statusCode).toBe(200);
    const body = response.json();
    // 窗口左端点单独断言：只数行数抓不到「-(days-1) 改成 -days」这种变异
    expect(body.from).toBe('2026-12-24');
    expect(body.rows).toHaveLength(7);
    expect(body.rows.map((row: { date: string }) => row.date)).toEqual([
      '2026-12-30',
      '2026-12-29',
      '2026-12-28',
      '2026-12-27',
      '2026-12-26',
      '2026-12-25',
      '2026-12-24',
    ]);
    // 米饭 150 g 单条 174.0 kcal
    expect(body.rows[1]).toEqual({ date: '2026-12-29', count: 3, energy: 522 });
    expect(body.rows[6]).toEqual({ date: '2026-12-24', count: 1, energy: 174 });
  });

  it('AC-3.2：一条记录都没有 → 0 行且不报错', async () => {
    const response = await app.inject({ method: 'GET', url: '/history' });
    expect(response.statusCode).toBe(200);
    expect(response.json().rows).toEqual([]);
  });

  it('AC-3.3：12-29 与 12-30 的记录各自明细不串天', async () => {
    await post({ date: '2026-12-29', foodId: 'f-rice', grams: 150, meal: 'lunch' });
    await post({ date: '2026-12-30', foodId: 'f-rice', grams: 150, meal: 'lunch' });
    await post({ date: '2026-12-30', foodId: 'f-dense', grams: 100, meal: 'dinner' });

    const day29 = await recordsOf('2026-12-29');
    expect(day29.body.count).toBe(1);
    for (const record of day29.body.records) expect(record.date).toBe('2026-12-29');

    const day30 = await recordsOf('2026-12-30');
    expect(day30.body.count).toBe(2);
    for (const record of day30.body.records) expect(record.date).toBe('2026-12-30');
  });

  it('AC-3.4：当日 3 条 900.0 kcal 中删掉米饭 → 剩 2 条、合计 726.0，明细不再出现该条', async () => {
    await post({ date: TODAY, foodId: 'f-rice', grams: 150, meal: 'lunch' });
    await post({ date: TODAY, foodId: 'f-dense', grams: 100, meal: 'lunch' });
    await post({ date: TODAY, foodId: 'f-dense', grams: 100, meal: 'dinner' });

    const before = await app.inject({ method: 'GET', url: `/summary?date=${TODAY}&profile=${PROFILE_ID}` });
    expect(before.json().count).toBe(3);
    expect(before.json().items.find((item: { key: string }) => item.key === 'energy').value).toBe(900);

    const records = (await recordsOf(TODAY)).body.records as Array<{ id: string; foodName: string }>;
    const rice = records.find((record) => record.foodName === '米饭');
    expect(rice).toBeDefined();

    const deleted = await app.inject({ method: 'DELETE', url: `/intakes/${rice?.id}` });
    expect(deleted.statusCode).toBe(204);

    const after = await app.inject({ method: 'GET', url: `/summary?date=${TODAY}&profile=${PROFILE_ID}` });
    expect(after.json().count).toBe(2);
    expect(after.json().items.find((item: { key: string }) => item.key === 'energy').value).toBe(726);

    const remaining = (await recordsOf(TODAY)).body.records as Array<{ id: string }>;
    expect(remaining).toHaveLength(2);
    expect(remaining.map((record) => record.id)).not.toContain(rice?.id);
  });

  it('删除不存在的记录返回 404', async () => {
    const response = await app.inject({ method: 'DELETE', url: '/intakes/not-exists' });
    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ reason: '记录不存在' });
  });
});

// 验收覆盖索引（ac-coverage 读取；加在文件末尾以免移动上文行号，闸门 A1 引用的行号因此保持有效）
// @ac AC-3.1
// @ac AC-3.2
// @ac AC-3.3
// @ac AC-3.4

