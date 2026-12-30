import type { FastifyInstance } from 'fastify';
import { registerCatalogRoutes } from './catalog.ts';
import type { RouteContext } from './context.ts';
import { registerHistoryRoutes } from './history.ts';
import { registerIntakeRoutes } from './intakes.ts';
import { registerPageRoutes } from './page.ts';
import { registerProfileRoutes } from './profile.ts';
import { registerSummaryRoutes } from './summary.ts';

export type { RouteContext } from './context.ts';

/** 路由注册总入口：一个函数看清这个服务对外暴露了哪些面 */
export function registerRoutes(app: FastifyInstance, context: RouteContext): void {
  registerPageRoutes(app);
  registerCatalogRoutes(app, context);
  registerIntakeRoutes(app, context);
  registerProfileRoutes(app, context);
  registerSummaryRoutes(app, context);
  registerHistoryRoutes(app, context);
}
