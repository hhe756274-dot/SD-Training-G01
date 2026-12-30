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
  { id: 'f-greens', name: '炒青菜', per100g: { energy: 15, protein: 1.5, fat: 0.3, carb: 2.4, sodium: 63, fiber: 1.1 } },
  { id: 'f-soymilk', name: '豆浆', per100g: { energy: 31, protein: 3.0, fat: 1.6, carb: 1.2, sodium: 3, fiber: 0 } },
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

const summaryOf = async (profile?: string) => {
  const url = profile ? `/summary?date=${TODAY}&profile=${profile}` : `/summary?date=${TODAY}`;
  const response = await app.inject({ method: 'GET', url });
  return { status: response.statusCode, body: response.json() };
};

describe('HTTP 层（Fastify inject）', () => {
  it('AC-2.1 / AC-2.2：三条记录 → 6 项合计、目标与标签俱全，蛋白质 15.9 判「不足」', async () => {
    for (const [foodId, grams] of [
      ['f-rice', 150],
      ['f-greens', 200],
      ['f-soymilk', 300],
    ] as const) {
      const response = await post({ date: TODAY, foodId, grams, meal: 'lunch' });
      expect(response.statusCode).toBe(201);
    }

    const { status, body } = await summaryOf(PROFILE_ID);
    expect(status).toBe(200);
    expect(body.count).toBe(3);
    expect(body.status).toBe('已记录');
    expect(body.referenceLabel).toBe('女 / 18–49 岁 / 轻体力');
    expect(body.items).toHaveLength(6);

    const protein = body.items.find((item: { key: string }) => item.key === 'protein');
    expect(protein).toEqual({ key: 'protein', label: '蛋白质', unit: 'g', value: 15.9, target: 55, tier: '不足' });
  });

  it('AC-2.5：不带档案 → 目标为空、状态「参考值未设定」、无三档标签', async () => {
    await post({ date: TODAY, foodId: 'f-rice', grams: 150, meal: 'lunch' });

    const { status, body } = await summaryOf();
    expect(status).toBe(200);
    expect(body.referenceLabel).toBeNull();
    for (const item of body.items) {
      expect(item.target).toBeNull();
      expect(item.tier).toBe('未设定');
    }
  });

  it('AC-2.2：当日 0 条 → 全 0、条数 0、状态「未记录」', async () => {
    const { status, body } = await summaryOf(PROFILE_ID);
    expect(status).toBe(200);
    expect(body.count).toBe(0);
    expect(body.status).toBe('未记录');
    for (const item of body.items) expect(item.tier).toBe('未设定');
  });

  it('AC-1.3 / AC-1.7：非法录入返回 422 与原因，汇总不受影响', async () => {
    const zero = await post({ date: TODAY, foodId: 'f-rice', grams: 0, meal: 'lunch' });
    expect(zero.statusCode).toBe(422);
    expect(zero.json()).toEqual({ reason: '克数必须大于 0' });

    const future = await post({ date: '2026-12-31', foodId: 'f-rice', grams: 150, meal: 'lunch' });
    expect(future.statusCode).toBe(422);
    expect(future.json()).toEqual({ reason: '不能记录未来日期' });

    const { body } = await summaryOf(PROFILE_ID);
    expect(body.count).toBe(0);
  });

  it('缺少 date 参数时返回 400', async () => {
    const response = await app.inject({ method: 'GET', url: '/summary' });
    expect(response.statusCode).toBe(400);
  });
});

// 验收覆盖索引（ac-coverage 读取；加在文件末尾以免移动上文行号，闸门 A1 引用的行号因此保持有效）
// @ac AC-1.3
// @ac AC-1.7
// @ac AC-2.1
// @ac AC-2.2
// @ac AC-2.5

