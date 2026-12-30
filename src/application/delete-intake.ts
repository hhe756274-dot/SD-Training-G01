import type { DataSource } from 'typeorm';
import { IntakeRepository } from '../infrastructure/repositories.ts';

export type DeleteIntakeResult = { ok: true } | { ok: false; reason: string };

/** 删除一条记录；不存在的 id 明确返回失败，避免界面把"没删掉"显示成"删掉了" */
export async function deleteIntake(deps: { dataSource: DataSource }, id: string): Promise<DeleteIntakeResult> {
  const removed = await new IntakeRepository(deps.dataSource).deleteById(id);
  if (!removed) return { ok: false, reason: '记录不存在' };
  return { ok: true };
}
