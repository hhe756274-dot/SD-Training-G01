import type { FastifyInstance } from 'fastify';
import { buildDailySummary } from '../../application/daily-summary.ts';
import { getProfile } from '../../config/nutrient-reference.ts';
import { IntakeRepository, UserProfileRepository } from '../../infrastructure/repositories.ts';
import type { RouteContext } from './context.ts';

export function registerSummaryRoutes(app: FastifyInstance, context: RouteContext): void {
  /** 当日汇总：显式传 profile 以它为准，否则用已设定的档案（AC-4.1）；都没有则「参考值未设定」（AC-2.5） */
  app.get('/summary', async (request, reply) => {
    const query = request.query as { date?: string; profile?: string };
    if (!query.date) return reply.status(400).send({ reason: '缺少 date 参数' });

    const intakes = new IntakeRepository(context.dataSource);
    const records = await intakes.findByDate(query.date);
    const profileId =
      query.profile ??
      (await new UserProfileRepository(context.dataSource).findProfileId());

    return reply.send(
      buildDailySummary({ records, date: query.date, profile: getProfile(profileId) }),
    );
  });

  /** 某天明细：只按记录日期取，与录入时刻无关（AC-3.3） */
  app.get('/records', async (request, reply) => {
    const query = request.query as { date?: string };
    if (!query.date) return reply.status(400).send({ reason: '缺少 date 参数' });
    const records = await new IntakeRepository(context.dataSource).findByDate(query.date);
    return reply.send({ date: query.date, count: records.length, records });
  });
}
