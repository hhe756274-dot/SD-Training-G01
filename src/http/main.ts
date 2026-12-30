import { mkdir } from 'node:fs/promises';
import { SEED_FOODS } from '../config/seed-foods.ts';
import { createDataSource } from '../infrastructure/data-source.ts';
import { FoodRepository } from '../infrastructure/repositories.ts';
import { buildServer } from './server.ts';

await mkdir('data', { recursive: true });

const dataSource = createDataSource(process.env.DB_FILE ?? 'data/intake.sqlite');
await dataSource.initialize();

// 启动时补齐演示食物：按 id 增量插入，已存在的不覆盖（旧库也能拿到新加的食物）
const foodRepository = new FoodRepository(dataSource);
const existingIds = new Set((await foodRepository.findAll()).map((food) => food.id));
const missingFoods = SEED_FOODS.filter((food) => !existingIds.has(food.id));
if (missingFoods.length > 0) await foodRepository.saveAll(missingFoods);

const app = buildServer({ dataSource });
await app.listen({ port: Number(process.env.PORT ?? 3000), host: '127.0.0.1' });
