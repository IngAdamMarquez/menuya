import { type SchemaRules } from '@adonisjs/lucid/types/schema_generator'

/** Los `bigint` llegan como números: ver config/database.ts. */
export default {
  types: {
    bigint: { tsType: 'number', decorator: '@column()' },
  },
  columns: {
    id: { tsType: 'number', decorator: '@column({ isPrimary: true })' },
  },
  tables: {
    menu_imports: {
      columns: {
        draft: {
          tsType: 'MenuDraft',
          decorator: '@column()',
          imports: [{ source: '#extraction/menu_draft', typeImports: ['MenuDraft'] }],
        },
      },
    },
  },
} satisfies SchemaRules
