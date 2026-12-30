import type { Food } from '../domain/types.ts';

/**
 * 演示用种子食物：每 100 g 的六项含量按常见食物成分表的量级填，**未逐条查表核对**，
 * 用途是让下拉框有东西可选、让演示走得下去，报告与答辩里不当作实测数据引用。
 * 真要准数，改这一个文件即可（判定逻辑不读食物表、只读汇总值与参考值）。
 */
export const SEED_FOODS: readonly Food[] = [
  // 主食
  { id: 'f-rice', name: '米饭', per100g: { energy: 116, protein: 2.6, fat: 0.3, carb: 25.9, sodium: 2.5, fiber: 0.3 } },
  { id: 'f-noodle', name: '面条（煮）', per100g: { energy: 110, protein: 2.7, fat: 0.2, carb: 24.3, sodium: 1.5, fiber: 0.4 } },
  { id: 'f-mantou', name: '馒头', per100g: { energy: 223, protein: 7.0, fat: 1.1, carb: 47.0, sodium: 165, fiber: 1.3 } },
  { id: 'f-bread', name: '全麦面包', per100g: { energy: 246, protein: 9.0, fat: 3.5, carb: 44.0, sodium: 400, fiber: 6.0 } },
  { id: 'f-corn', name: '玉米（鲜）', per100g: { energy: 112, protein: 4.0, fat: 1.2, carb: 22.8, sodium: 1.1, fiber: 2.9 } },
  { id: 'f-sweetpotato', name: '红薯', per100g: { energy: 99, protein: 1.1, fat: 0.2, carb: 24.7, sodium: 28, fiber: 1.6 } },
  // 蛋白
  { id: 'f-egg', name: '鸡蛋', per100g: { energy: 144, protein: 13.3, fat: 8.8, carb: 2.8, sodium: 131, fiber: 0 } },
  { id: 'f-chicken', name: '鸡胸肉', per100g: { energy: 133, protein: 19.4, fat: 5.0, carb: 2.5, sodium: 63, fiber: 0 } },
  { id: 'f-tofu', name: '北豆腐', per100g: { energy: 116, protein: 12.2, fat: 4.8, carb: 4.2, sodium: 7.2, fiber: 0.5 } },
  { id: 'f-fish', name: '清蒸鲈鱼', per100g: { energy: 105, protein: 18.6, fat: 3.4, carb: 0, sodium: 144, fiber: 0 } },
  // 蔬菜
  { id: 'f-greens', name: '炒青菜', per100g: { energy: 15, protein: 1.5, fat: 0.3, carb: 2.4, sodium: 63, fiber: 1.1 } },
  { id: 'f-broccoli', name: '西兰花', per100g: { energy: 36, protein: 4.1, fat: 0.6, carb: 4.3, sodium: 18.8, fiber: 1.6 } },
  { id: 'f-tomato', name: '西红柿', per100g: { energy: 15, protein: 0.9, fat: 0.2, carb: 3.3, sodium: 5.0, fiber: 0.5 } },
  { id: 'f-cucumber', name: '黄瓜', per100g: { energy: 16, protein: 0.8, fat: 0.2, carb: 2.9, sodium: 4.9, fiber: 0.5 } },
  // 水果
  { id: 'f-apple', name: '苹果', per100g: { energy: 53, protein: 0.2, fat: 0.2, carb: 13.5, sodium: 1.6, fiber: 1.2 } },
  { id: 'f-banana', name: '香蕉', per100g: { energy: 93, protein: 1.4, fat: 0.2, carb: 22.0, sodium: 0.8, fiber: 1.2 } },
  // 饮品
  { id: 'f-soymilk', name: '豆浆（无糖）', per100g: { energy: 31, protein: 3.0, fat: 1.6, carb: 1.2, sodium: 3.0, fiber: 0 } },
  { id: 'f-milk', name: '牛奶', per100g: { energy: 54, protein: 3.0, fat: 3.2, carb: 3.4, sodium: 37.2, fiber: 0 } },
  { id: 'f-yogurt', name: '酸奶', per100g: { energy: 72, protein: 2.5, fat: 2.7, carb: 9.3, sodium: 39, fiber: 0 } },
];
