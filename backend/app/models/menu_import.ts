import { MenuImportSchema } from '#database/schema'
import MenuImportFile from '#models/menu_import_file'
import Restaurant from '#models/restaurant'
import { belongsTo, hasMany } from '@adonisjs/lucid/orm'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'

/** Un intento de cargar la carta con IA, con su borrador. */
export default class MenuImport extends MenuImportSchema {
  @belongsTo(() => Restaurant)
  declare restaurant: BelongsTo<typeof Restaurant>

  @hasMany(() => MenuImportFile)
  declare files: HasMany<typeof MenuImportFile>
}
