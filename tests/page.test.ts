import type { FastifyInstance } from 'fastify';
import type { DataSource } from 'typeorm';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { SEED_FOODS } from '../src/config/seed-foods.ts';
import { buildServer } from '../src/http/server.ts';
import { createDataSource } from '../src/infrastructure/data-source.ts';
import { FoodRepository } from '../src/infrastructure/repositories.ts';

let dataSource: DataSource;
let app: FastifyInstance;

beforeEach(async () => {
  dataSource = createDataSource(':memory:');
  await dataSource.initialize();
  await new FoodRepository(dataSource).saveAll(SEED_FOODS);
  app = buildServer({ dataSource, today: () => '2026-12-30' });
});

afterEach(async () => {
  await app.close();
  await dataSource.destroy();
});

describe('最小页面', () => {
  it('GET / 返回 HTML，且页面上有录入与汇总两个区域', async () => {
    const response = await app.inject({ method: 'GET', url: '/' });
    expect(response.statusCode).toBe(200);
    expect(response.headers['content-type']).toContain('text/html');
    const html = response.body;
    expect(html).toContain('每日摄入记录');
    expect(html).toContain('录入一条');
    expect(html).toContain('当日汇总');
    // 日期框不许选未来：max 由脚本设为今天
    expect(html).toContain("dateInput.max = todayStr");
  });

  it('GET /foods 返回种子食物，供下拉框使用', async () => {
    const response = await app.inject({ method: 'GET', url: '/foods' });
    expect(response.statusCode).toBe(200);
    const body = response.json() as { foods: Array<{ id: string; name: string }> };
    expect(body.foods).toHaveLength(3);
    // 仓储按 id 排序，富丰顺序不参与判据
    expect(body.foods.map((food) => food.name).sort()).toEqual(['炒青菜', '米饭', '豆浆'].sort());
  });
});
