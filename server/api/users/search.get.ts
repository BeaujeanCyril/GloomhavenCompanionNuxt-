// Recherche d'un compte a rattacher a un personnage. Reservee aux MJ (droit du module) et aux
// administrateurs : un joueur simple n'a pas a parcourir l'annuaire. Prenom + pseudo seulement.
export default defineEventHandler(async (event) => {
  const user = requireCyrionUser(event)
  if (!user.hasAppRole) {
    throw createError({ statusCode: 403, statusMessage: 'Réservé aux MJ' })
  }
  const q = String(getQuery(event).q ?? '')
  try {
    return await useCyrionDirectory().search(q, 20, user.id)
  } catch {
    throw createError({ statusCode: 503, statusMessage: "L'annuaire des comptes ne répond pas, réessayez dans un instant" })
  }
})
