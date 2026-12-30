import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import Fastify, { type FastifyInstance } from 'fastify';
import type { DataSource } from 'typeorm';
import { buildDailySummary } from '../application/daily-summary.ts';
import { deleteIntake } from '../application/delete-intake.ts';
import { listRecentHistory } from '../application/history-list.ts';
import { recordIntake } from '../application/record-intake.ts';
import { setProfile } from '../application/set-profile.ts';
import { getProfile, listProfiles } from '../config/nutrient-reference.ts';
import { FoodRepository, IntakeRepository, UserProfileRepository } from '../infrastructure/repositories.ts';

export interface ServerOptions {
  dataSource: DataSource;
  /** 注入「今天」，测试里固定为 2026-12-30 */
  today?: () => string;
}

/** 本地时区的 YYYY-MM-DD；不用 toISOString，避免 UTC 偏移把当日晚 8 小时算到前一天 */
function localToday(): string {
  const now = new Date();
  const pad = (value: number): string => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function buildServer(options: ServerOptions): FastifyInstance {
  const app = Fastify({ logger: false });
  // 演示时改完页面/数据就刷新即可生效，避免浏览器拿旧缓存（下拉框看起来"没更新"多半是这个原因）
  app.addHook('onSend', async (_request, reply, payload) => {
    reply.header('cache-control', 'no-store');
    return payload;
  });
  const today = options.today ?? localToday;
  const intakeRepository = (): IntakeRepository => new IntakeRepository(options.dataSource);

  /** 最小页面：纯 HTML + fetch，无构建步骤；每次请求现读文件，改完刷新即可见 */
  app.get('/', async (_request, reply) => {
    const html = await readFile(join(import.meta.dirname, '../../public/index.html'), 'utf8');
    return reply.type('text/html; charset=utf-8').send(html);
  });

  /** 档案下拉框的数据源：只给 id 与中文标签 */
  app.get('/profiles', async (_request, reply) => {
    return reply.send({ profiles: listProfiles() });
  });

  /** 页面下拉框的数据源 */
  app.get('/foods', async (_request, reply) => {
    return reply.send({ foods: await new FoodRepository(options.dataSource).findAll() });
  });

  app.post('/intakes', async (request, reply) => {
    const result = await recordIntake({ dataSource: options.dataSource, today: today() }, request.body);
    if (!result.ok) return reply.status(422).send({ reason: result.reason });
    return reply.status(201).send(result.record);
  });

  app.get('/summary', async (request, reply) => {
    const query = request.query as { date?: string; profile?: string };
    if (!query.date) return reply.status(400).send({ reason: '缺少 date 参数' });
    const records = await intakeRepository().findByDate(query.date);
    // 显式传 profile 时以它为准；否则用已设定的档案（AC-4.1）；两者都没有则走「参考值未设定」（AC-2.5）
    const profileId =
      query.profile ?? (await new UserProfileRepository(options.dataSource).findProfileId());
    return reply.send(
      buildDailySummary({ records, date: query.date, profile: getProfile(profileId) }),
    );
  });

  /** AC-4.1：设定参考值档案，设定后 /summary 不再需要显式传 profile */
  app.post('/profile', async (request, reply) => {
    const result = await setProfile({ dataSource: options.dataSource }, request.body);
    if (!result.ok) return reply.status(422).send({ reason: result.reason });
    return reply.status(201).send({
      profileId: result.profile.id,
      label: result.profile.label,
      targets: result.profile.targets,
    });
  });

  /** 某天明细：只按记录日期取，与录入时刻无关（AC-3.3） */
  app.get('/records', async (request, reply) => {
    const query = request.query as { date?: string };
    if (!query.date) return reply.status(400).send({ reason: '缺少 date 参数' });
    const records = await intakeRepository().findByDate(query.date);
    return reply.send({ date: query.date, count: records.length, records });
  });

  /** 最近 7 天列表，按日期倒序，只含有记录的天（AC-3.1 / AC-3.2） */
  app.get('/history', async (request, reply) => {
    const query = request.query as { days?: string };
    const days = query.days ? Number(query.days) : 7;
    if (!Number.isInteger(days) || days <= 0) return reply.status(400).send({ reason: 'days 须为正整数' });
    return reply.send(await listRecentHistory({ dataSource: options.dataSource, today: today() }, days));
  });

  app.delete('/intakes/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const result = await deleteIntake({ dataSource: options.dataSource }, id);
    if (!result.ok) return reply.status(404).send({ reason: result.reason });
    return reply.status(204).send();
  });

  return app;
}
