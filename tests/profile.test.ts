import type { FastifyInstance } from 'fastify';
import type { DataSource } from 'typeorm';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { Food } from '../src/domain/types.ts';
import { buildServer } from '../src/http/server.ts';
import { createDataSource } from '../src/infrastructure/data-source.ts';
import { FoodRepository } from '../src/infrastructure/repositories.ts';

const TODAY = '2026-12-30';
const PROFILE_ID = 'female-18-49-light';
const PROFILE_LABEL = '女 / 18–49 岁 / 轻体力';

const foods: Food[] = [
  { id: 'f-rice', name: '米饭', per100g: { energy: 116, protein: 2.6, fat: 0.3, carb: 25.9, sodium: 2.5, fiber: 0.3 } },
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

const summaryOf = async () => {
  const response = await app.inject({ method: 'GET', url: `/summary?date=${TODAY}` });
  return response.json();
};

const itemOf = (body: { items: Array<{ key: string; target: number | null; tier: string }> }, key: string) => {
  const item = body.items.find((entry) => entry.key === key);
  if (!item) throw new Error(`汇总里没有 ${key}`);
  return item;
};

describe('AC-4.1 档案设定后目标值生效', () => {
  it('未设定 → 无目标、无三档标签；设定女/18–49/轻体力后 → 1800 / 55 / 2000 生效', async () => {
    await app.inject({
      method: 'POST',
      url: '/intakes',
      payload: { foodId: 'f-rice', grams: 150, meal: 'lunch', date: TODAY },
    });

    const before = await summaryOf();
    expect(before.referenceLabel).toBeNull();
    expect(before.items.every((item: { target: number | null }) => item.target === null)).toBe(true);
    expect(before.items.every((item: { tier: string }) => item.tier === '未设定')).toBe(true);

    const set = await app.inject({
      method: 'POST',
      url: '/profile',
      payload: { profileId: PROFILE_ID },
    });
    expect(set.statusCode).toBe(201);
    expect(set.json().label).toBe(PROFILE_LABEL);

    // 注意：这里不再传 ?profile=，目标值必须来自「已设定」这件事本身
    const after = await summaryOf();
    expect(after.referenceLabel).toBe(PROFILE_LABEL);
    expect(itemOf(after, 'energy').target).toBe(1800);
    expect(itemOf(after, 'protein').target).toBe(55);
    expect(itemOf(after, 'sodium').target).toBe(2000);
    // 米饭 150 g：能量 174.0 低于 1800×0.8=1440 → 不足；钠 3.8 未超 2000 → 合理且不出现「不足」
    expect(itemOf(after, 'energy').tier).toBe('不足');
    expect(itemOf(after, 'sodium').tier).toBe('合理');
  });

  it('未知档案被拒，且不覆盖已设定的档案', async () => {
    await app.inject({ method: 'POST', url: '/profile', payload: { profileId: PROFILE_ID } });

    const bad = await app.inject({
      method: 'POST',
      url: '/profile',
      payload: { profileId: 'male-30-heavy' },
    });
    expect(bad.statusCode).toBe(422);
    expect(bad.json().reason).toBe('未知的参考值档案');

    const missing = await app.inject({ method: 'POST', url: '/profile', payload: {} });
    expect(missing.statusCode).toBe(422);

    const after = await summaryOf();
    expect(after.referenceLabel).toBe(PROFILE_LABEL);
  });
});

// 验收覆盖索引（ac-coverage 读取；加在文件末尾以免移动上文行号，闸门 A1 引用的行号因此保持有效）
// @ac AC-4.1

