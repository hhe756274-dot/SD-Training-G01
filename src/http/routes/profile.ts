import type { FastifyInstance } from 'fastify';
import { setProfile } from '../../application/set-profile.ts';
import type { RouteContext } from './context.ts';

export function registerProfileRoutes(app: FastifyInstance, context: RouteContext): void {
  /** AC-4.1：设定参考值档案，设定后 /summary 不再需要显式传 profile */
  app.post('/profile', async (request, reply) => {
    const result = await setProfile({ dataSource: context.dataSource }, request.body);
    if (!result.ok) return reply.status(422).send({ reason: result.reason });
    return reply.status(201).send({
      profileId: result.profile.id,
      label: result.profile.label,
      targets: result.profile.targets,
    });
  });
}
