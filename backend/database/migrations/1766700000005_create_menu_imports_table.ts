import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'menu_imports'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.bigIncrements('id')
      table
        .bigInteger('restaurant_id')
        .notNullable()
        .references('id')
        .inTable('restaurants')
        .onDelete('CASCADE')
      table.string('status', 16).notNullable()
      table.string('model', 64).nullable()
      table.jsonb('draft').nullable()
      table.string('error_code', 40).nullable()
      // Para vigilar el coste y la latencia de la IA.
      table.integer('input_tokens').nullable()
      table.integer('output_tokens').nullable()
      table.integer('duration_ms').nullable()
      table.timestamp('created_at', { useTz: true }).notNullable()
      table.timestamp('updated_at', { useTz: true }).notNullable()
      table.timestamp('confirmed_at', { useTz: true }).nullable()

      table.check(
        `status in ('processing', 'ready', 'failed', 'confirmed', 'discarded')`,
        [],
        'menu_imports_status_check'
      )
    })

    // Para contar las de la última hora (límite de uso) sin recorrer toda la tabla.
    this.schema.raw(
      'create index menu_imports_restaurant_id_created_at_index on menu_imports (restaurant_id, created_at desc)'
    )
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
