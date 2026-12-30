import { NUTRIENTS, type ReferenceProfile } from '../config/nutrient-reference.ts';
import { judgeTier, type Tier } from '../domain/judge.ts';
import { aggregateByDate } from '../domain/summary.ts';
import type { IntakeRecord, NutrientKey } from '../domain/types.ts';

export interface SummaryItem {
  key: NutrientKey;
  label: string;
  unit: string;
  /** 合计，1 位小数 */
  value: number;
  /** 目标值或上限；档案缺失时为 null */
  target: number | null;
  tier: Tier;
}

export interface DailySummary {
  date: string;
  count: number;
  status: '未记录' | '已记录';
  /** 档案缺失时为 null，界面据此显示「参考值未设定」 */
  referenceLabel: string | null;
  items: SummaryItem[];
}

export function buildDailySummary(input: {
  records: readonly IntakeRecord[];
  date: string;
  profile: ReferenceProfile | null;
}): DailySummary {
  const { records, date, profile } = input;
  const { count, totals } = aggregateByDate(records, date);

  const items = NUTRIENTS.map((meta): SummaryItem => {
    const target = profile ? profile.targets[meta.key] : null;
    const value = totals[meta.key];
    // 当天一条记录都没有时不给结论：全 0 判「不足」会误导，只要状态显示「未记录」
    const tier = count === 0 ? '未设定' : judgeTier(value, target, meta.kind);
    return {
      key: meta.key,
      label: meta.label,
      unit: meta.unit,
      value,
      target,
      tier,
    };
  });

  return {
    date,
    count,
    status: count === 0 ? '未记录' : '已记录',
    referenceLabel: profile ? profile.label : null,
    items,
  };
}
