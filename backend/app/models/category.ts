import { CategorySchema } from '#database/schema'
import Dish from '#models/dish'
import Restaurant from '#models/restaurant'
import { belongsTo, hasMany } from '@adonisjs/lucid/orm'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'

export default class Category extends CategorySchema {
  @belongsTo(() => Restaurant)
  declare restaurant: BelongsTo<typeof Restaurant>

  @hasMany(() => Dish)
  declare dishes: HasMany<typeof Dish>
}
