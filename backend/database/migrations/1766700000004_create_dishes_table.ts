import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'dishes'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.bigIncrements('id')
      table
        .bigInteger('category_id')
        .notNullable()
        .references('id')
        .inTable('categories')
        .onDelete('CASCADE')
      table.string('name', 120).notNullable()
      table.string('description', 500).nullable()
      // Centavos: sin errores de redondeo.
      table.integer('price_cents').notNullable()
      // false = «Agotado».
      table.boolean('is_available').notNullable().defaultTo(true)
      table.smallint('position').notNullable().defaultTo(0)
      table.timestamp('created_at', { useTz: true }).notNullable()
      table.timestamp('updated_at', { useTz: true }).notNullable()

      table.index(['category_id', 'position'])
      table.check('price_cents >= 0', [], 'dishes_price_cents_check')
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
