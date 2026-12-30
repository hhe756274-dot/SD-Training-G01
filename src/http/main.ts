import { mkdir } from 'node:fs/promises';
import { createDataSource } from '../infrastructure/data-source.ts';
import { buildServer } from './server.ts';

await mkdir('data', { recursive: true });

const dataSource = createDataSource(process.env.DB_FILE ?? 'data/intake.sqlite');
await dataSource.initialize();

const app = buildServer({ dataSource });
await app.listen({ port: Number(process.env.PORT ?? 3000), host: '127.0.0.1' });
