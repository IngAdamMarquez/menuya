import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'menu_import_files'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.bigIncrements('id')
      table
        .bigInteger('menu_import_id')
        .notNullable()
        .references('id')
        .inTable('menu_imports')
        .onDelete('CASCADE')
      // Nombre aleatorio, fuera de la carpeta pública.
      table.string('storage_path', 255).notNullable()
      table.string('mime_type', 64).notNullable()
      table.integer('size_bytes').notNullable()
      table.smallint('position').notNullable()

      table.index(['menu_import_id', 'position'])
      table.check(
        `mime_type in ('image/jpeg', 'image/png', 'image/webp', 'application/pdf')`,
        [],
        'menu_import_files_mime_type_check'
      )
      // 10 MB
      table.check('size_bytes <= 10485760', [], 'menu_import_files_size_bytes_check')
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
