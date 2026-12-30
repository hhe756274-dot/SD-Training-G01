import type { NutrientKey } from '../domain/types.ts';

/** range：80%–120% 闭区间三档；upper：只在超过上限时判「过量」，永不判「不足」 */
export type NutrientKind = 'range' | 'upper';

export interface NutrientMeta {
  key: NutrientKey;
  label: string;
  unit: 'kcal' | 'g' | 'mg';
  kind: NutrientKind;
}

/**
 * 6 项营养素的名称、单位与判定方向；展示顺序即此顺序。
 * 六项构成照 PRD v0.3 §4.3（GB 28050 强制标示 5 项 + 膳食纤维）。
 * 判定方向放在这里而不是判定函数里：加一项或改一项类型只动配置，不动代码。
 */
export const NUTRIENTS: readonly NutrientMeta[] = [
  { key: 'energy', label: '能量', unit: 'kcal', kind: 'range' },
  { key: 'protein', label: '蛋白质', unit: 'g', kind: 'range' },
  { key: 'fat', label: '脂肪', unit: 'g', kind: 'range' },
  { key: 'carb', label: '碳水化合物', unit: 'g', kind: 'range' },
  { key: 'sodium', label: '钠', unit: 'mg', kind: 'upper' },
  { key: 'fiber', label: '膳食纤维', unit: 'g', kind: 'range' },
];

const META_BY_KEY = new Map<NutrientKey, NutrientMeta>(NUTRIENTS.map((meta) => [meta.key, meta]));

export function nutrientMeta(key: NutrientKey): NutrientMeta {
  const meta = META_BY_KEY.get(key);
  if (!meta) throw new Error(`未知营养素：${key}`);
  return meta;
}

export interface ReferenceProfile {
  id: string;
  label: string;
  /** 目标值或上限值，单位同 NUTRIENTS；必须是正整数 */
  targets: Record<NutrientKey, number>;
}

/**
 * 参考值档案（属配置，不入库）。
 *
 * 取值与来源见 PRD v0.3 §4.3——不是 §8（§8 是技术栈约束，《整体迭代计划》§1 的「见 PRD §8」指向有误）。
 * 六项构成与目标值照 §4.3：能量 1800 kcal、蛋白质 55 g、脂肪 60 g、碳水化合物 250 g、钠上限 2000 mg；
 * 其中钠是唯一的上限型，只判合理/过量，永不判不足。
 *
 * 膳食纤维 §4.3 只列了构成、没给目标值，此处 25 g 为组内暂定（与 GB 28050 的 NRV 25 g 一致），
 * 待 §4.3 补上后再定稿。
 *
 * 两个未决项只影响本文件、不影响判定逻辑：碳水改 300 g（PRD §11 Q2）、脂肪改上限型（§11 Q3）。
 */
export const PROFILES: Record<string, ReferenceProfile> = {
  'female-18-49-light': {
    id: 'female-18-49-light',
    label: '女 / 18–49 岁 / 轻体力',
    targets: { energy: 1800, protein: 55, fat: 60, carb: 250, sodium: 2000, fiber: 25 },
  },
};

export function getProfile(id: string | null | undefined): ReferenceProfile | null {
  if (!id) return null;
  return Object.prototype.hasOwnProperty.call(PROFILES, id) ? PROFILES[id] : null;
}

/** 目标值要参与 8×/12× 的整数运算，非正整数会让边界失去确定含义，因此在加载时直接拒绝 */
export function assertValidProfile(profile: ReferenceProfile): void {
  for (const meta of NUTRIENTS) {
    const target = profile.targets[meta.key];
    if (!Number.isInteger(target) || target <= 0) {
      throw new Error(`参考值配置非法：${profile.label} 的「${meta.label}」目标值须为正整数，实际为 ${target}`);
    }
  }
}

for (const profile of Object.values(PROFILES)) assertValidProfile(profile);
