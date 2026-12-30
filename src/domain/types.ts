export type NutrientKey = 'energy' | 'protein' | 'fat' | 'carb' | 'sodium' | 'fiber';

export type Meal = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface Food {
  id: string;
  name: string;
  /** 每 100 g 的 6 项含量，单位见 config/nutrient-reference.ts 的 NUTRIENTS */
  per100g: Record<NutrientKey, number>;
}

export interface IntakeRecord {
  id: string;
  /** 记录日期 YYYY-MM-DD；按记录日期归属，不看录入时刻 */
  date: string;
  foodId: string;
  foodName: string;
  grams: number;
  meal: Meal;
  /** 单条估算值，落库前已按 0.1 舍入 */
  nutrients: Record<NutrientKey, number>;
}
