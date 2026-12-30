/**
 * 全项目统一按 0.1 精度处理数值：先换成「十分位的整数」再比较或求和，
 * 避免 0.1 无法精确表示带来的累加误差与边界判反。
 */
export function toTenths(value: number): number {
  return Math.round(value * 10);
}

export function fromTenths(tenths: number): number {
  return tenths / 10;
}
