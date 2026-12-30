import type { FastifyInstance } from 'fastify';
import { deleteIntake } from '../../application/delete-intake.ts';
import { recordIntake } from '../../application/record-intake.ts';
import type { RouteContext } from './context.ts';

export function registerIntakeRoutes(app: FastifyInstance, context: RouteContext): void {
  app.post('/intakes', async (request, reply) => {
    const result = await recordIntake(
      { dataSource: context.dataSource, today: context.today() },
      request.body,
    );
    if (!result.ok) return reply.status(422).send({ reason: result.reason });
    return reply.status(201).send(result.record);
  });

  app.delete('/intakes/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const result = await deleteIntake({ dataSource: context.dataSource }, id);
    if (!result.ok) return reply.status(404).send({ reason: result.reason });
    return reply.status(204).send();
  });
}
