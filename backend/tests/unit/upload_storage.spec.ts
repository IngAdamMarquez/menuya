import { uploadPath } from '#services/upload_storage'
import env from '#start/env'
import app from '@adonisjs/core/services/app'
import { test } from '@japa/runner'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

test.group('MY-BE-02 · carpeta de las cartas', (group) => {
  group.each.setup(() => {
    const original = env.get('UPLOADS_DIR')
    return () => env.set('UPLOADS_DIR', original)
  })

  test('una ruta relativa parte de la raíz del backend', ({ assert }) => {
    env.set('UPLOADS_DIR', 'cartas')

    assert.equal(uploadPath('foto.jpg'), join(app.makePath(), 'cartas', 'foto.jpg'))
  })

  test('una ruta completa se respeta', ({ assert }) => {
    env.set('UPLOADS_DIR', join(tmpdir(), 'cartas'))

    assert.equal(uploadPath('foto.jpg'), join(tmpdir(), 'cartas', 'foto.jpg'))
  })
})
