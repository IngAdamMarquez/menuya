import { MenuImportFileSchema } from '#database/schema'
import MenuImport from '#models/menu_import'
import { belongsTo } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'

export default class MenuImportFile extends MenuImportFileSchema {
  @belongsTo(() => MenuImport)
  declare menuImport: BelongsTo<typeof MenuImport>
}
