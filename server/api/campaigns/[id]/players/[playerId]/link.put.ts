// Le MJ rattache un personnage a un compte Cyrion Games EXISTANT.
// Le nom enregistre est celui de l'annuaire (prenom), pas celui que le client annonce.
import prisma from '~/server/utils/db'
import { requireCampaignAccess } from '~/server/utils/campaignGuard'

export default defineEventHandler(async (event) => {
  const campaignId = Number(event.context.params?.id)
  const playerId = Number(event.context.params?.playerId)
  await requireCampaignAccess(event, campaignId, { write: true })

  const body = await readBody<{ userId?: unknown }>(event)
  if (typeof body?.userId !== 'string' || !body.userId) {
    throw createError({ statusCode: 400, statusMessage: 'Indiquez le compte du joueur' })
  }

  const player = await prisma.player.findFirst({ where: { id: playerId, campaignId }, select: { id: true, userId: true } })
  if (!player) throw createError({ statusCode: 404, statusMessage: 'Personnage introuvable' })
  if (player.userId) throw createError({ statusCode: 409, statusMessage: 'Ce personnage est déjà rattaché : détachez-le d\'abord' })

  let account
  try {
    account = await useCyrionDirectory().get(body.userId)
  } catch {
    throw createError({ statusCode: 503, statusMessage: "L'annuaire des comptes ne répond pas, réessayez dans un instant" })
  }
  if (!account) {
    throw createError({ statusCode: 404, statusMessage: 'Compte introuvable. La personne doit d\'abord avoir un compte Cyrion Games.' })
  }

  // Compare-and-set : deux rattachements simultanes, un seul l'emporte.
  const done = await prisma.player.updateMany({ where: { id: playerId, userId: null }, data: { userId: account.id, userName: account.name } })
  if (done.count !== 1) throw createError({ statusCode: 409, statusMessage: 'Ce personnage vient d\'être rattaché' })
  return { success: true, userName: account.name }
})
