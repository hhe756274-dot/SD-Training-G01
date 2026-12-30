import { mkdir } from 'node:fs/promises';
import { SEED_FOODS } from '../config/seed-foods.ts';
import { createDataSource } from '../infrastructure/data-source.ts';
import { FoodRepository } from '../infrastructure/repositories.ts';
import { buildServer } from './server.ts';

await mkdir('data', { recursive: true });

const dataSource = createDataSource(process.env.DB_FILE ?? 'data/intake.sqlite');
await dataSource.initialize();

// 库里没有食物时灌演示数据，保证「录米饭 150 g」这条演示能开箱即用
const foodRepository = new FoodRepository(dataSource);
if ((await foodRepository.findAll()).length === 0) await foodRepository.saveAll(SEED_FOODS);

const app = buildServer({ dataSource });
await app.listen({ port: Number(process.env.PORT ?? 3000), host: '127.0.0.1' });
