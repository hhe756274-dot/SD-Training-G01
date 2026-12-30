import type { NutrientKind } from '../config/nutrient-reference.ts';
import { toTenths } from './precision.ts';

export type Tier = '不足' | '合理' | '过量' | '未设定';

/**
 * 三档判定，全部在「十分位整数」域比较。
 * 目标值为整数 t 时，80% 即 8t、120% 即 12t，都是整数；
 * 若写成 value >= target * 0.8，部分目标（如 3、6、7、12）的乘积会略大于真值，
 * 使恰好 80% 的合计被判「不足」，因此不在此处做浮点乘除。
 */
export function judgeTier(value: number, target: number | null | undefined, kind: NutrientKind): Tier {
  if (target === null || target === undefined) return '未设定';

  const valueTenths = toTenths(value);
  const targetTenths = toTenths(target);

  if (kind === 'upper') {
    return valueTenths > targetTenths ? '过量' : '合理';
  }

  const lower = (targetTenths * 8) / 10;
  const upper = (targetTenths * 12) / 10;
  if (valueTenths < lower) return '不足';
  if (valueTenths > upper) return '过量';
  return '合理';
}
