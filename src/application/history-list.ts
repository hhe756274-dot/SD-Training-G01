import type { DataSource } from 'typeorm';
import { shiftDate } from '../domain/dates.ts';
import { summarizeHistory, type HistoryRow } from '../domain/history.ts';
import { IntakeRepository } from '../infrastructure/repositories.ts';

export interface HistoryResult {
  /** 窗口右端（含） */
  today: string;
  /** 窗口左端（含） */
  from: string;
  rows: HistoryRow[];
}

/** 最近 days 天（含今天）的历史列表，按日期倒序，只含有记录的天 */
export async function listRecentHistory(
  deps: { dataSource: DataSource; today: string },
  days = 7,
): Promise<HistoryResult> {
  const from = shiftDate(deps.today, -(days - 1));
  const records = await new IntakeRepository(deps.dataSource).findBetween(from, deps.today);
  return { today: deps.today, from, rows: summarizeHistory(records) };
}
