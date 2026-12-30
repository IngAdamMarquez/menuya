import db from '@adonisjs/lucid/services/db'

/** Espera a que alguna consulta quede en cola detrás de un bloqueo (o a que pasen 2 s). */
export async function waitUntilBlocked() {
  for (let attempt = 0; attempt < 40; attempt++) {
    const [{ blocked }] = await db
      .from('pg_stat_activity')
      .whereRaw(`datname = current_database() and wait_event_type = 'Lock'`)
      .count('* as blocked')
    if (Number(blocked) > 0) return
    await new Promise((resolve) => setTimeout(resolve, 50))
  }
}
