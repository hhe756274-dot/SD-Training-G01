import { describe, expect, it } from 'vitest';

import { buildDailySummary } from '../src/application/daily-summary.ts';
import { PROFILES } from '../src/config/nutrient-reference.ts';
import { estimateNutrients } from '../src/domain/estimator.ts';
import type { Food, IntakeRecord, NutrientKey } from '../src/domain/types.ts';

const PROFILE = PROFILES['female-18-49-light'];

const food = (id: string, name: string, per100g: Partial<Record<NutrientKey, number>>): Food => ({
  id,
  name,
  per100g: { energy: 0, protein: 0, fat: 0, carb: 0, sodium: 0, fiber: 0, ...per100g },
});

const record = (date: string, source: Food, grams: number, id: string): IntakeRecord => ({
  id,
  date,
  foodId: source.id,
  foodName: source.name,
  grams,
  meal: 'lunch',
  nutrients: estimateNutrients(source, grams),
});

const rice = food('f-rice', '米饭', { energy: 116, protein: 2.6, fat: 0.3, carb: 25.9, sodium: 2.5, fiber: 0.3 });
const greens = food('f-greens', '炒青菜', { energy: 15, protein: 1.5, fat: 0.3, carb: 2.4, sodium: 63, fiber: 1.1 });
const soymilk = food('f-soymilk', '豆浆', { energy: 31, protein: 3.0, fat: 1.6, carb: 1.2, sodium: 3, fiber: 0 });

const DAY = '2026-12-30';
const threeRecords = [
  record(DAY, rice, 150, 'r1'),
  record(DAY, greens, 200, 'r2'),
  record(DAY, soymilk, 300, 'r3'),
];

describe('当日汇总（纯函数层）', () => {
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

  it('AC-2.3：蛋白质恰为 80%（44.0 g）判「合理」，少 0.1 g 判「不足」', () => {
    const exact = food('f-p44', '蛋白样本', { protein: 22 });

    const atLine = buildDailySummary({ records: [record(DAY, exact, 200, 'a')], date: DAY, profile: PROFILE });
    expect(atLine.items.find((item) => item.key === 'protein')?.value).toBe(44);
    expect(atLine.items.find((item) => item.key === 'protein')?.tier).toBe('合理');

    const below = buildDailySummary({ records: [record(DAY, exact, 199.5, 'b')], date: DAY, profile: PROFILE });
    expect(below.items.find((item) => item.key === 'protein')?.value).toBe(43.9);
    expect(below.items.find((item) => item.key === 'protein')?.tier).toBe('不足');
  });

  it('AC-2.4：钠按上限判，1999 / 2000 合理、2001 过量，且任何值都不出现「不足」', () => {
    const tierForSodium = (sodium: number): string | undefined => {
      const sample = food('f-na', '钠样本', { sodium });
      const summary = buildDailySummary({ records: [record(DAY, sample, 100, 'n')], date: DAY, profile: PROFILE });
      return summary.items.find((item) => item.key === 'sodium')?.tier;
    };

    expect(tierForSodium(1999)).toBe('合理');
    expect(tierForSodium(2000)).toBe('合理');
    expect(tierForSodium(2001)).toBe('过量');
    expect(tierForSodium(0)).toBe('合理');
  });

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
    const records = [record('2026-12-29', rice, 150, 'p1'), ...threeRecords];
    const summary = buildDailySummary({ records, date: DAY, profile: PROFILE });

    expect(summary.count).toBe(3);
    expect(summary.items.find((item) => item.key === 'energy')?.value).toBe(297);
  });
});
