import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { FastifyInstance } from 'fastify';

const PUBLIC_DIR = join(import.meta.dirname, '../../../public');

/** 只放行这两个文件，避免路径穿越；新增前端资源时在此登记 */
const ASSETS = new Map<string, string>([
  ['app.css', 'text/css; charset=utf-8'],
  ['app.js', 'text/javascript; charset=utf-8'],
]);

export function registerPageRoutes(app: FastifyInstance): void {
  app.get('/', async (_request, reply) => {
    const html = await readFile(join(PUBLIC_DIR, 'index.html'), 'utf8');
    return reply.type('text/html; charset=utf-8').send(html);
  });

  app.get('/assets/:file', async (request, reply) => {
    const { file } = request.params as { file: string };
    const contentType = ASSETS.get(file);
    if (!contentType) return reply.status(404).send({ reason: '资源不存在' });
    const body = await readFile(join(PUBLIC_DIR, file), 'utf8');
    return reply.type(contentType).send(body);
  });
}
