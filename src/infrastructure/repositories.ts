import { Between, type DataSource } from 'typeorm';
import { FoodEntity } from '../domain/entities/food.ts';
import { IntakeRecordEntity } from '../domain/entities/intake-record.ts';
import { UserProfileEntity } from '../domain/entities/user-profile.ts';
import type { Food, IntakeRecord } from '../domain/types.ts';

/** 档案设定是单行记录，固定用这个主键 */
const CURRENT_PROFILE_ID = 'current';

export class FoodRepository {
  constructor(private readonly dataSource: DataSource) {}

  async findById(id: string): Promise<Food | null> {
    const entity = await this.dataSource.getRepository(FoodEntity).findOne({ where: { id } });
    return entity ? entity.toFood() : null;
  }

  /** 供页面下拉框使用；顺序按插入顺序 */
  async findAll(): Promise<Food[]> {
    const rows = await this.dataSource.getRepository(FoodEntity).find({ order: { id: 'ASC' } });
    return rows.map((row) => row.toFood());
  }

  async saveAll(foods: readonly Food[]): Promise<void> {
    await this.dataSource.getRepository(FoodEntity).save(foods.map((food) => FoodEntity.fromFood(food)));
  }
}

export class IntakeRepository {
  constructor(private readonly dataSource: DataSource) {}

  async findByDate(date: string): Promise<IntakeRecord[]> {
    const rows = await this.dataSource
      .getRepository(IntakeRecordEntity)
      .find({ where: { date }, order: { id: 'ASC' } });
    return rows.map((row) => row.toRecord());
  }

  /** 闭区间查询，日期用 YYYY-MM-DD 字符串比较 */
  async findBetween(from: string, to: string): Promise<IntakeRecord[]> {
    const rows = await this.dataSource
      .getRepository(IntakeRecordEntity)
      .find({ where: { date: Between(from, to) }, order: { date: 'ASC', id: 'ASC' } });
    return rows.map((row) => row.toRecord());
  }

  async save(record: IntakeRecord): Promise<void> {
    await this.dataSource.getRepository(IntakeRecordEntity).save(IntakeRecordEntity.fromRecord(record));
  }

  /** 返回是否真的删掉了一条 */
  async deleteById(id: string): Promise<boolean> {
    const result = await this.dataSource.getRepository(IntakeRecordEntity).delete({ id });
    return (result.affected ?? 0) > 0;
  }
}

export class UserProfileRepository {
  constructor(private readonly dataSource: DataSource) {}

  /** 未设定过返回 null，汇总据此走「参考值未设定」分支 */
  async findProfileId(): Promise<string | null> {
    const row = await this.dataSource
      .getRepository(UserProfileEntity)
      .findOne({ where: { id: CURRENT_PROFILE_ID } });
    return row ? row.profileId : null;
  }

  /** 覆盖式写入：设定档案是「改成哪一档」，不是追加一条 */
  async saveProfileId(profileId: string): Promise<void> {
    await this.dataSource
      .getRepository(UserProfileEntity)
      .save({ id: CURRENT_PROFILE_ID, profileId });
  }
}
