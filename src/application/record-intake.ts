import { randomUUID } from 'node:crypto';
import type { DataSource } from 'typeorm';
import { estimateNutrients } from '../domain/estimator.ts';
import type { IntakeRecord } from '../domain/types.ts';
import { FoodRepository, IntakeRepository } from '../infrastructure/repositories.ts';
import { intakeInputSchema } from './intake-input.ts';

export type RecordIntakeResult = { ok: true; record: IntakeRecord } | { ok: false; reason: string };

/**
 * 录入用例。today 由调用方注入，避免用例内部读系统时间导致测试不可复现。
 * 拒绝路径一律不落库：先校验，再取食物，最后写入。
 */
export async function recordIntake(
  deps: { dataSource: DataSource; today: string },
  rawInput: unknown,
): Promise<RecordIntakeResult> {
  const parsed = intakeInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false, reason: parsed.error.issues[0]?.message ?? '输入不合法' };
  }

  const input = parsed.data;
  // YYYY-MM-DD 可直接按字典序比较（AC-1.7）
  if (input.date > deps.today) {
    return { ok: false, reason: '不能记录未来日期' };
  }

  const food = await new FoodRepository(deps.dataSource).findById(input.foodId);
  if (!food) {
    return { ok: false, reason: '该食物不在食物库' };
  }

  const record: IntakeRecord = {
    id: randomUUID(),
    date: input.date,
    foodId: food.id,
    foodName: food.name,
    grams: input.grams,
    meal: input.meal,
    nutrients: estimateNutrients(food, input.grams),
  };

  await new IntakeRepository(deps.dataSource).save(record);
  return { ok: true, record };
}
