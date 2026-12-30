import type { IntakeRecord, NutrientKey } from './types.ts';
import { fromTenths, toTenths } from './precision.ts';

const KEYS: readonly NutrientKey[] = ['energy', 'protein', 'fat', 'carb', 'sodium', 'fiber'];

export interface DailyTotals {
  date: string;
  count: number;
  totals: Record<NutrientKey, number>;
}

/** 按记录日期聚合当日合计；合计由已按 0.1 舍入的单条值相加，屏幕上任意一行都能手工加出总数 */
export function aggregateByDate(records: readonly IntakeRecord[], date: string): DailyTotals {
  const tenths = {} as Record<NutrientKey, number>;
  for (const key of KEYS) tenths[key] = 0;

  const dayRecords = records.filter((record) => record.date === date);
  for (const record of dayRecords) {
    for (const key of KEYS) {
      tenths[key] += toTenths(record.nutrients[key] ?? 0);
    }
  }

  const totals = {} as Record<NutrientKey, number>;
  for (const key of KEYS) totals[key] = fromTenths(tenths[key]);

  return { date, count: dayRecords.length, totals };
}
