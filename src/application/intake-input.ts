import { z } from 'zod';

export const MEALS = ['breakfast', 'lunch', 'dinner', 'snack'] as const;

/** 入口校验（schema 即判据，PRD §8）：克数、餐次、日期格式在此拦下 */
export const intakeInputSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, '日期格式须为 YYYY-MM-DD'),
  foodId: z.string().min(1, '食物不能为空'),
  grams: z
    .number({ message: '克数必须是数字' })
    // AC-1.3：0 与负数被拒
    .gt(0, '克数必须大于 0')
    // AC-1.4：2000 接受、2001 拒绝
    .max(2000, '单条上限 2000 g'),
  meal: z.enum(MEALS, { message: '餐次只能是 breakfast / lunch / dinner / snack' }),
});

export type IntakeInput = z.infer<typeof intakeInputSchema>;
