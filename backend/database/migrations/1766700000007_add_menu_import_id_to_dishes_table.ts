import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'dishes'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      // De qué importación salió; NULL si se creó a mano.
      table
        .bigInteger('menu_import_id')
        .nullable()
        .references('id')
        .inTable('menu_imports')
        .onDelete('SET NULL')
    })
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.dropColumn('menu_import_id')
    })
  }
}
