import type { FastifyInstance } from 'fastify';
import { listRecentHistory } from '../../application/history-list.ts';
import type { RouteContext } from './context.ts';

export function registerHistoryRoutes(app: FastifyInstance, context: RouteContext): void {
  /** 最近 N 天（默认 7）：按日期倒序，只含有记录的天（AC-3.1 / AC-3.2） */
  app.get('/history', async (request, reply) => {
    const query = request.query as { days?: string };
    const days = query.days ? Number(query.days) : 7;
    if (!Number.isInteger(days) || days <= 0) {
      return reply.status(400).send({ reason: 'days 须为正整数' });
    }
    return reply.send(
      await listRecentHistory({ dataSource: context.dataSource, today: context.today() }, days),
    );
  });
}
