import type { Food, NutrientKey } from './types.ts';
import { fromTenths, toTenths } from './precision.ts';

/** 单条估算：每 100 g 含量 × 克数 / 100，落库前舍入到 0.1，避免误差随条数累积 */
export function estimateNutrients(food: Food, grams: number): Record<NutrientKey, number> {
  const nutrients = {} as Record<NutrientKey, number>;
  for (const key of Object.keys(food.per100g) as NutrientKey[]) {
    nutrients[key] = fromTenths(toTenths((food.per100g[key] * grams) / 100));
  }
  return nutrients;
}
