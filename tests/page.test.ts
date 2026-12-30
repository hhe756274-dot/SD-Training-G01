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
  it('GET / 返回 HTML，带样式表与脚本引用', async () => {
    const response = await app.inject({ method: 'GET', url: '/' });
    expect(response.statusCode).toBe(200);
    expect(response.headers['content-type']).toContain('text/html');
    const html = response.body;
    expect(html).toContain('每日摄入记录');
    expect(html).toContain('录入一条');
    expect(html).toContain('当日汇总');
    expect(html).toContain('/assets/app.css');
    expect(html).toContain('/assets/app.js');
    // 页面禁止浏览器缓存，改完刷新即生效
    expect(response.headers['cache-control']).toBe('no-store');
  });

  it('GET /assets/app.js 返回脚本，含未来日期封顶逻辑', async () => {
    const response = await app.inject({ method: 'GET', url: '/assets/app.js' });
    expect(response.statusCode).toBe(200);
    expect(response.headers['content-type']).toContain('javascript');
    expect(response.body).toContain('dateInput.max = todayStr');
    expect(response.body).toContain('loadProfiles');
  });

  it('GET /assets/ 未登记的静态文件返回 404（不放行路径穿越）', async () => {
    const response = await app.inject({ method: 'GET', url: '/assets/package.json' });
    expect(response.statusCode).toBe(404);
  });

  it('GET /profiles 返回多档档案，基准档仍在其中', async () => {
    const response = await app.inject({ method: 'GET', url: '/profiles' });
    expect(response.statusCode).toBe(200);
    const body = response.json() as { profiles: Array<{ id: string; label: string }> };
    expect(body.profiles.length).toBeGreaterThanOrEqual(5);
    const ids = body.profiles.map((profile) => profile.id);
    expect(ids).toContain('female-18-49-light');
    expect(ids).toContain('male-18-49-light');
    for (const profile of body.profiles) expect(profile.label.length).toBeGreaterThan(0);
  });

  it('GET /foods 返回种子食物，供下拉框使用', async () => {
    const response = await app.inject({ method: 'GET', url: '/foods' });
    expect(response.statusCode).toBe(200);
    const body = response.json() as {
      foods: Array<{ id: string; name: string; per100g: Record<string, number> }>;
    };
    expect(body.foods.length).toBeGreaterThanOrEqual(3);
    const names = body.foods.map((food) => food.name);
    expect(names).toContain('米饭');
    expect(names).toContain('鸡蛋');
    for (const food of body.foods) {
      expect(Object.keys(food.per100g ?? {}).length).toBe(6);
    }
  });
});
