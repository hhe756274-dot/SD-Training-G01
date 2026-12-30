import Fastify, { type FastifyError, type FastifyInstance } from 'fastify';
import type { DataSource } from 'typeorm';

import { registerRoutes, type RouteContext } from './routes/index.ts';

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

  // 演示时改完页面/数据刷新即可生效，避免浏览器拿旧缓存
  app.addHook('onSend', async (_request, reply, payload) => {
    reply.header('cache-control', 'no-store');
    return payload;
  });

  // 兜底：未捕获的异常统一成 JSON，页面上不会出现一堆堆栈
  app.setErrorHandler((error: FastifyError, _request, reply) => {
    const status = error.statusCode && error.statusCode >= 400 ? error.statusCode : 500;
    return reply
      .status(status)
      .send({ reason: status >= 500 ? '服务器内部错误' : error.message });
  });

  const context: RouteContext = {
    dataSource: options.dataSource,
    today: options.today ?? localToday,
  };
  registerRoutes(app, context);

  return app;
}
