import type { FastifyInstance } from 'fastify';
import { listProfiles } from '../../config/nutrient-reference.ts';
import { FoodRepository } from '../../infrastructure/repositories.ts';
import type { RouteContext } from './context.ts';

/** 页面下拉框的数据源：食物清单与档案清单，均不含业务判断 */
export function registerCatalogRoutes(app: FastifyInstance, context: RouteContext): void {
  app.get('/foods', async (_request, reply) => {
    const foods = await new FoodRepository(context.dataSource).findAll();
    return reply.send({ foods });
  });

  app.get('/profiles', async (_request, reply) => {
    return reply.send({ profiles: listProfiles() });
  });
}
