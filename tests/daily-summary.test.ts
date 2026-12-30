import { describe, expect, it } from 'vitest';

import { buildDailySummary } from '../src/application/daily-summary.ts';
import { PROFILES } from '../src/config/nutrient-reference.ts';
import type { IntakeRecord, NutrientKey } from '../src/domain/types.ts';

/**
 * 验收测试只走用例入口（application 层）。
 * 记录里的六项写成字面量——录入时已按 0.1 舍入入库，这里直接用入库后的值，
 * 不再调用领域层估算函数（那属于内部实现，验收测试不该伸手）。
 */
const PROFILE = PROFILES['female-18-49-light'];
const DAY = '2026-12-30';

const ZERO: Record<NutrientKey, number> = {
  energy: 0,
  protein: 0,
  fat: 0,
  carb: 0,
  sodium: 0,
  fiber: 0,
};

const record = (
  id: string,
  foodName: string,
  grams: number,
  nutrients: Partial<Record<NutrientKey, number>>,
  date = DAY,
): IntakeRecord => ({
  id,
  date,
  foodId: `f-${id}`,
  foodName,
  grams,
  meal: 'lunch',
  nutrients: { ...ZERO, ...nutrients },
});

// 米饭 150 g / 炒青菜 200 g / 豆浆 300 g，六项为入库后的 0.1 精度值
const threeRecords = [
  record('r1', '米饭', 150, { energy: 174.0, protein: 3.9, fat: 0.5, carb: 38.9, sodium: 3.8, fiber: 0.5 }),
  record('r2', '炒青菜', 200, { energy: 30.0, protein: 3.0, fat: 0.6, carb: 4.8, sodium: 126.0, fiber: 2.2 }),
  record('r3', '豆浆', 300, { energy: 93.0, protein: 9.0, fat: 4.8, carb: 3.6, sodium: 9.0, fiber: 0 }),
];

describe('当日汇总（用例层）', () => {
  // @ac AC-2.1
  it('AC-2.1：三条记录 → 6 项同时给出合计、目标与三档标签', () => {
    const summary = buildDailySummary({ records: threeRecords, date: DAY, profile: PROFILE });

    expect(summary.count).toBe(3);
    expect(summary.status).toBe('已记录');
    expect(summary.referenceLabel).toBe(PROFILE.label);
    expect(summary.items).toHaveLength(6);
    for (const item of summary.items) {
      expect(item.target, `${item.label} 应带目标值`).not.toBeNull();
      expect(['不足', '合理', '过量']).toContain(item.tier);
      expect(Number.isInteger(item.value * 10), `${item.label} 合计应为 1 位小数`).toBe(true);
    }

    const protein = summary.items.find((item) => item.key === 'protein');
    expect(protein?.value).toBe(15.9);
    expect(protein?.target).toBe(55);
    expect(protein?.tier).toBe('不足');

    expect(summary.items.find((item) => item.key === 'energy')?.value).toBe(297);
  });

  // @ac AC-2.3
  it('AC-2.3：蛋白质恰为 80%（44.0 g）判「合理」，少 0.1 g 判「不足」', () => {
    const atLine = buildDailySummary({
      records: [record('a', '蛋白样本', 200, { protein: 44 })],
      date: DAY,
      profile: PROFILE,
    });
    expect(atLine.items.find((item) => item.key === 'protein')?.value).toBe(44);
    expect(atLine.items.find((item) => item.key === 'protein')?.tier).toBe('合理');

    const below = buildDailySummary({
      records: [record('b', '蛋白样本', 199.5, { protein: 43.9 })],
      date: DAY,
      profile: PROFILE,
    });
    expect(below.items.find((item) => item.key === 'protein')?.value).toBe(43.9);
    expect(below.items.find((item) => item.key === 'protein')?.tier).toBe('不足');
  });

  // @ac AC-2.4
  it('AC-2.4：钠按上限判，1999 / 2000 合理、2001 过量，且任何值都不出现「不足」', () => {
    const tierForSodium = (sodium: number): string | undefined => {
      const summary = buildDailySummary({
        records: [record('n', '钠样本', 100, { sodium })],
        date: DAY,
        profile: PROFILE,
      });
      return summary.items.find((item) => item.key === 'sodium')?.tier;
    };

    expect(tierForSodium(1999)).toBe('合理');
    expect(tierForSodium(2000)).toBe('合理');
    expect(tierForSodium(2001)).toBe('过量');
    expect(tierForSodium(0)).toBe('合理');
  });

  // @ac AC-2.5
  it('AC-2.5：档案缺失 → 合计照给、目标为空、标签一律「未设定」', () => {
    const summary = buildDailySummary({ records: threeRecords, date: DAY, profile: null });

    expect(summary.count).toBe(3);
    expect(summary.referenceLabel).toBeNull();
    expect(summary.items).toHaveLength(6);
    for (const item of summary.items) {
      expect(item.target).toBeNull();
      expect(item.tier).toBe('未设定');
    }
    expect(summary.items.find((item) => item.key === 'protein')?.value).toBe(15.9);
  });

  // @ac AC-2.2
  it('AC-2.2：当日 0 条 → 合计全 0、条数 0、状态「未记录」且不出现任何三档标签', () => {
    const summary = buildDailySummary({ records: [], date: DAY, profile: PROFILE });

    expect(summary.count).toBe(0);
    expect(summary.status).toBe('未记录');
    for (const item of summary.items) {
      expect(item.value).toBe(0);
      expect(item.tier).toBe('未设定');
    }
  });

  it('只汇总记录日期等于当日的记录，其他日期不进当日合计', () => {
    const otherDay = record('p1', '米饭', 150, { energy: 174.0, protein: 3.9 }, '2026-12-29');
    const summary = buildDailySummary({ records: [otherDay, ...threeRecords], date: DAY, profile: PROFILE });

    expect(summary.count).toBe(3);
    expect(summary.items.find((item) => item.key === 'energy')?.value).toBe(297);
  });
});
