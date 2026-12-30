import env from '#start/env'
import type { ApplicationService } from '@adonisjs/core/types'

/**
 * Pone las tablas al día antes de atender a nadie, si lo pide MIGRATE_ON_START. Hacerlo aquí y no con
 * un comando aparte ahorra la mitad del arranque, que en el plan gratuito espera un comensal.
 */
export default class MigrationsProvider {
  constructor(protected app: ApplicationService) {}

  async start() {
    if (this.app.getEnvironment() !== 'web' || !env.get('MIGRATE_ON_START')) return

    const { MigrationRunner } = await import('@adonisjs/lucid/migration')
    const db = await this.app.container.make('lucid.db')
    const migrator = new MigrationRunner(db, this.app, { direction: 'up' })
    await migrator.run()
    if (migrator.error) throw migrator.error
  }
}
