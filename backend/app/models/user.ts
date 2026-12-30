import { UserSchema } from '#database/schema'
import Restaurant from '#models/restaurant'
import { withAuthFinder } from '@adonisjs/auth/mixins/lucid'
import { compose } from '@adonisjs/core/helpers'
import hash from '@adonisjs/core/services/hash'
import { beforeSave, hasOne } from '@adonisjs/lucid/orm'
import type { HasOne } from '@adonisjs/lucid/types/relations'

/** La cuenta del dueño. `withAuthFinder` guarda la contraseña como hash (scrypt). */
export default class User extends compose(UserSchema, withAuthFinder(hash)) {
  @hasOne(() => Restaurant, { foreignKey: 'ownerId' })
  declare restaurant: HasOne<typeof Restaurant>

  /** Un correo es el mismo con mayúsculas o sin ellas: así el UNIQUE lo detecta siempre. */
  @beforeSave()
  static normalizeEmail(user: User) {
    if (user.$dirty.email) {
      user.email = user.email.trim().toLowerCase()
    }
  }
}
