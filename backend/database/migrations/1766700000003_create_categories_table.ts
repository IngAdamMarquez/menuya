import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'categories'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.bigIncrements('id')
      table
        .bigInteger('restaurant_id')
        .notNullable()
        .references('id')
        .inTable('restaurants')
        .onDelete('CASCADE')
      table.string('name', 60).notNullable()
      table.smallint('position').notNullable().defaultTo(0)
      table.timestamp('created_at', { useTz: true }).notNullable()
      table.timestamp('updated_at', { useTz: true }).notNullable()
    })

    // «Bebidas» y «bebidas » son la misma categoría. Knex no sabe crear índices sobre expresiones.
    this.schema.raw(
      `create unique index categories_restaurant_id_name_unique
         on categories (restaurant_id, lower(trim(name)))`
    )
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
