import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'restaurants'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.bigIncrements('id')
      // UNIQUE: en el MVP, un dueño tiene un solo restaurante.
      table
        .bigInteger('owner_id')
        .notNullable()
        .unique()
        .references('id')
        .inTable('users')
        .onDelete('CASCADE')
      table.string('name', 120).notNullable()
      table.string('slug', 60).notNullable().unique()
      table.string('tagline', 160).nullable()
      table.specificType('primary_color', 'char(7)').notNullable().defaultTo('#FF6B35')
      table.specificType('currency', 'char(3)').notNullable().defaultTo('MXN')
      // NULL = sin publicar.
      table.timestamp('published_at', { useTz: true }).nullable()
      // Se rellena la primera vez que se publica y nunca se borra: ya hay QR impresos.
      table.timestamp('slug_locked_at', { useTz: true }).nullable()
      table.timestamp('created_at', { useTz: true }).notNullable()
      table.timestamp('updated_at', { useTz: true }).notNullable()

      table.check(
        `slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 3 and 60`,
        [],
        'restaurants_slug_check'
      )
      table.check(`primary_color ~ '^#[0-9A-Fa-f]{6}$'`, [], 'restaurants_primary_color_check')
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
