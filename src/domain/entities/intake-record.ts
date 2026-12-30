import { Column, Entity, Index, PrimaryColumn } from 'typeorm';
import type { IntakeRecord, Meal, NutrientKey } from '../types.ts';

@Entity({ name: 'intake_records' })
export class IntakeRecordEntity {
  @PrimaryColumn('text')
  id!: string;

  /** 记录日期 YYYY-MM-DD，按此列聚合与回看，与录入时刻无关 */
  @Index()
  @Column('text')
  date!: string;

  @Column('text')
  foodId!: string;

  @Column('text')
  foodName!: string;

  @Column('real')
  grams!: number;

  @Column('text')
  meal!: Meal;

  @Column('real')
  energy!: number;

  @Column('real')
  protein!: number;

  @Column('real')
  fat!: number;

  @Column('real')
  carb!: number;

  @Column('real')
  sodium!: number;

  @Column('real')
  fiber!: number;

  toRecord(): IntakeRecord {
    const nutrients: Record<NutrientKey, number> = {
      energy: this.energy,
      protein: this.protein,
      fat: this.fat,
      carb: this.carb,
      sodium: this.sodium,
      fiber: this.fiber,
    };
    return {
      id: this.id,
      date: this.date,
      foodId: this.foodId,
      foodName: this.foodName,
      grams: this.grams,
      meal: this.meal,
      nutrients,
    };
  }

  static fromRecord(record: IntakeRecord): IntakeRecordEntity {
    const entity = new IntakeRecordEntity();
    entity.id = record.id;
    entity.date = record.date;
    entity.foodId = record.foodId;
    entity.foodName = record.foodName;
    entity.grams = record.grams;
    entity.meal = record.meal;
    entity.energy = record.nutrients.energy;
    entity.protein = record.nutrients.protein;
    entity.fat = record.nutrients.fat;
    entity.carb = record.nutrients.carb;
    entity.sodium = record.nutrients.sodium;
    entity.fiber = record.nutrients.fiber;
    return entity;
  }
}
