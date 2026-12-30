import type { DataSource } from 'typeorm';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { recordIntake } from '../src/application/record-intake.ts';
import type { Food } from '../src/domain/types.ts';
import { createDataSource } from '../src/infrastructure/data-source.ts';
import { FoodRepository, IntakeRepository } from '../src/infrastructure/repositories.ts';

const TODAY = '2026-12-30';

const rice: Food = {
  id: 'f-rice',
  name: '米饭',
  per100g: { energy: 116, protein: 2.6, fat: 0.3, carb: 25.9, sodium: 2.5, fiber: 0.3 },
};

let dataSource: DataSource;

beforeEach(async () => {
  dataSource = createDataSource(':memory:');
  await dataSource.initialize();
  await new FoodRepository(dataSource).saveAll([rice]);
});

afterEach(async () => {
  await dataSource.destroy();
});

const countToday = async (): Promise<number> => (await new IntakeRepository(dataSource).findByDate(TODAY)).length;

describe('录入用例', () => {
  it('AC-1.1：录米饭 150 g → 能量 174.0 kcal、蛋白质 3.9 g、当日 1 条', async () => {
    const result = await recordIntake(
      { dataSource, today: TODAY },
      { date: TODAY, foodId: 'f-rice', grams: 150, meal: 'lunch' },
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.record.nutrients.energy).toBe(174);
    expect(result.record.nutrients.protein).toBe(3.9);
    expect(await countToday()).toBe(1);
  });

  it('AC-1.3：0 g 与 -100 g 被拒，且不落库', async () => {
    for (const grams of [0, -100]) {
      const result = await recordIntake({ dataSource, today: TODAY }, { date: TODAY, foodId: 'f-rice', grams, meal: 'lunch' });
      expect(result).toEqual({ ok: false, reason: '克数必须大于 0' });
    }
    expect(await countToday()).toBe(0);
  });

  it('AC-1.4：2001 g 被拒、2000 g 接受', async () => {
    const rejected = await recordIntake(
      { dataSource, today: TODAY },
      { date: TODAY, foodId: 'f-rice', grams: 2001, meal: 'lunch' },
    );
    expect(rejected).toEqual({ ok: false, reason: '单条上限 2000 g' });
    expect(await countToday()).toBe(0);

    const accepted = await recordIntake(
      { dataSource, today: TODAY },
      { date: TODAY, foodId: 'f-rice', grams: 2000, meal: 'lunch' },
    );
    expect(accepted.ok).toBe(true);
    expect(await countToday()).toBe(1);
  });

  it('AC-1.7：未来日期被拒，该日仍 0 条', async () => {
    const result = await recordIntake(
      { dataSource, today: TODAY },
      { date: '2026-12-31', foodId: 'f-rice', grams: 150, meal: 'lunch' },
    );
    expect(result).toEqual({ ok: false, reason: '不能记录未来日期' });
    expect(await new IntakeRepository(dataSource).findByDate('2026-12-31')).toHaveLength(0);
  });

  it('AC-1.2：食物不在库被拒，条数与合计不变', async () => {
    const result = await recordIntake(
      { dataSource, today: TODAY },
      { date: TODAY, foodId: 'f-hotpot', grams: 300, meal: 'lunch' },
    );
    expect(result).toEqual({ ok: false, reason: '该食物不在食物库' });
    expect(await countToday()).toBe(0);
  });

  it('餐次取值非法时被 schema 拦下', async () => {
    const result = await recordIntake(
      { dataSource, today: TODAY },
      { date: TODAY, foodId: 'f-rice', grams: 150, meal: 'brunch' },
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.reason).toContain('餐次');
  });
});

// 验收覆盖索引（ac-coverage 读取；加在文件末尾以免移动上文行号，闸门 A1 引用的行号因此保持有效）
// @ac AC-1.1
// @ac AC-1.2
// @ac AC-1.3
// @ac AC-1.4
// @ac AC-1.7

