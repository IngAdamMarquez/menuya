import { DishSchema } from '#database/schema'
import Category from '#models/category'
import { belongsTo } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'

export default class Dish extends DishSchema {
  @belongsTo(() => Category)
  declare category: BelongsTo<typeof Category>
}
