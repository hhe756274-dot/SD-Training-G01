import { Column, Entity, PrimaryColumn } from 'typeorm';

/**
 * 「当前选了哪一档参考值档案」——存的是档案键，不是目标值本身。
 * 目标值仍在 config/nutrient-reference.ts 里，改配置即生效，不必回刷数据库。
 * 单行表（id 固定为 current），避免出现多条互相矛盾的设定。
 */
@Entity({ name: 'user_profiles' })
export class UserProfileEntity {
  @PrimaryColumn('text')
  id!: string;

  /** 指向 config 里 PROFILES 的键，如 female-18-49-light */
  @Column('text')
  profileId!: string;
}
