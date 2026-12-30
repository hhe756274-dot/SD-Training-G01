import { describe, expect, it } from 'vitest';

import { assertValidProfile, PROFILES } from '../src/config/nutrient-reference.ts';
import { judgeTier } from '../src/domain/judge.ts';

describe('三档判定', () => {
  it('区间型：80% / 120% 两端都算「合理」', () => {
    // 目标 55 g：下限 44.0、上限 66.0
    expect(judgeTier(44.0, 55, 'range')).toBe('合理');
    expect(judgeTier(43.9, 55, 'range')).toBe('不足');
    expect(judgeTier(66.0, 55, 'range')).toBe('合理');
    expect(judgeTier(66.1, 55, 'range')).toBe('过量');
  });

  it('区间型：恰好 80% 的目标值不被浮点误差判反', () => {
    // 这些目标的 t*0.8 在双精度下略大于真值，裸写 value >= t*0.8 会把恰好 80% 判成「不足」
    const cases: Array<[number, number]> = [
      [3, 2.4],
      [6, 4.8],
      [7, 5.6],
      [12, 9.6],
      [14, 11.2],
    ];
    for (const [target, eighty] of cases) {
      expect(judgeTier(eighty, target, 'range'), `目标 ${target} 的 80%`).toBe('合理');
      expect(judgeTier(eighty * 1.5, target, 'range'), `目标 ${target} 的 120%`).toBe('合理');
      expect(judgeTier(eighty - 0.1, target, 'range'), `目标 ${target} 的 80% 少 0.1`).toBe('不足');
    }
  });

  it('上限型：只在超限时判「过量」，永不判「不足」', () => {
    expect(judgeTier(0, 2000, 'upper')).toBe('合理');
    expect(judgeTier(1999, 2000, 'upper')).toBe('合理');
    expect(judgeTier(2000, 2000, 'upper')).toBe('合理');
    expect(judgeTier(2001, 2000, 'upper')).toBe('过量');
  });

  it('参考值缺失时返回「未设定」，不套默认档', () => {
    expect(judgeTier(44.0, null, 'range')).toBe('未设定');
    expect(judgeTier(2001, undefined, 'upper')).toBe('未设定');
  });

  it('参考值配置校验：目标值非正整数时拒绝加载', () => {
    const base = PROFILES['female-18-49-light'];
    expect(() => assertValidProfile({ ...base, targets: { ...base.targets, protein: 55.5 } })).toThrow(
      /须为正整数/,
    );
    expect(() => assertValidProfile({ ...base, targets: { ...base.targets, sodium: 0 } })).toThrow(
      /须为正整数/,
    );
  });
});
