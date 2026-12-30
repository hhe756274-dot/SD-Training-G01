import type { DataSource } from 'typeorm';

/** 所有路由共用的依赖；today 由外部注入，测试里固定成 2026-12-30 */
export interface RouteContext {
  dataSource: DataSource;
  today: () => string;
}
