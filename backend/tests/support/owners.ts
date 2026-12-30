import User from '#models/user'

export const PASSWORD = 'una-clave-de-prueba'

export const registration = {
  email: 'ana@ejemplo.test',
  password: PASSWORD,
  fullName: 'Ana Prueba',
  restaurantName: 'La Trattoria',
}

/** Crea directamente en la base un dueño con su restaurante, para los tests que ya parten de una cuenta. */
export async function createOwner(
  overrides: { email?: string; name?: string; slug?: string } = {}
): Promise<User> {
  const user = await User.create({
    email: overrides.email ?? registration.email,
    password: PASSWORD,
    fullName: registration.fullName,
  })
  await user.related('restaurant').create({
    name: overrides.name ?? registration.restaurantName,
    slug: overrides.slug ?? 'la-trattoria',
  })
  await user.load('restaurant')
  return user
}
