import { fromTenths, toTenths } from './precision.ts';
import type { IntakeRecord } from './types.ts';

export interface HistoryRow {
  date: string;
  /** 当日条数 */
  count: number;
  /** 当日能量合计，1 位小数 */
  energy: number;
}

/**
 * 把一段日期范围内的记录按记录日期聚成"每天一行"。
 * 只输出有记录的天（PRD §4.2：某天没有记录则该天不出现或显示空明细），按日期倒序。
 */
export function summarizeHistory(records: readonly IntakeRecord[]): HistoryRow[] {
  const byDate = new Map<string, { count: number; energy: number }>();

  for (const record of records) {
    const acc = byDate.get(record.date) ?? { count: 0, energy: 0 };
    acc.count += 1;
    acc.energy += toTenths(record.nutrients.energy ?? 0);
    byDate.set(record.date, acc);
  }

  return [...byDate.entries()]
    .map(([date, acc]) => ({ date, count: acc.count, energy: fromTenths(acc.energy) }))
    .sort((a, b) => (a.date < b.date ? 1 : -1));
}
