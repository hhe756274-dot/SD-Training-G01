import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { FoodEntity } from '../domain/entities/food.ts';
import { IntakeRecordEntity } from '../domain/entities/intake-record.ts';
import { UserProfileEntity } from '../domain/entities/user-profile.ts';

/** synchronize 仅用于课程项目的本地库；测试传 ':memory:' */
export function createDataSource(database: string): DataSource {
  return new DataSource({
    type: 'better-sqlite3',
    database,
    entities: [FoodEntity, IntakeRecordEntity, UserProfileEntity],
    synchronize: true,
  });
}
