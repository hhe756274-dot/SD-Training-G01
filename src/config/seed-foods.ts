import type { Food } from '../domain/types.ts';

/**
 * 演示用种子食物：与验收判据里的数值一致（米饭 150 g → 能量 174.0 kcal、蛋白质 3.9 g）。
 * 含量为课程示例口径，未查食物成分表——报告里不当作实测数据引用（见证据 §4 / agent-notes B2）。
 */
export const SEED_FOODS: readonly Food[] = [
  { id: 'f-rice', name: '米饭', per100g: { energy: 116, protein: 2.6, fat: 0.3, carb: 25.9, sodium: 2.5, fiber: 0.3 } },
  { id: 'f-greens', name: '炒青菜', per100g: { energy: 15, protein: 1.5, fat: 0.3, carb: 2.4, sodium: 63, fiber: 1.1 } },
  { id: 'f-soymilk', name: '豆浆', per100g: { energy: 31, protein: 3.0, fat: 1.6, carb: 1.2, sodium: 3, fiber: 0 } },
];
