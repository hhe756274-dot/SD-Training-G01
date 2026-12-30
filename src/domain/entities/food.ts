import { Column, Entity, PrimaryColumn } from 'typeorm';
import type { Food, NutrientKey } from '../types.ts';

@Entity({ name: 'foods' })
export class FoodEntity {
  @PrimaryColumn('text')
  id!: string;

  @Column('text')
  name!: string;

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

  toFood(): Food {
    const per100g: Record<NutrientKey, number> = {
      energy: this.energy,
      protein: this.protein,
      fat: this.fat,
      carb: this.carb,
      sodium: this.sodium,
      fiber: this.fiber,
    };
    return { id: this.id, name: this.name, per100g };
  }

  static fromFood(food: Food): FoodEntity {
    const entity = new FoodEntity();
    entity.id = food.id;
    entity.name = food.name;
    entity.energy = food.per100g.energy;
    entity.protein = food.per100g.protein;
    entity.fat = food.per100g.fat;
    entity.carb = food.per100g.carb;
    entity.sodium = food.per100g.sodium;
    entity.fiber = food.per100g.fiber;
    return entity;
  }
}
