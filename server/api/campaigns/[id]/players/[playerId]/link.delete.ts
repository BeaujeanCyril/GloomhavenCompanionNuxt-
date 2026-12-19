// Le MJ detache un personnage de son compte (le joueur perd l'acces, le personnage reste).
import prisma from '~/server/utils/db'
import { requireCampaignAccess } from '~/server/utils/campaignGuard'

export default defineEventHandler(async (event) => {
  const campaignId = Number(event.context.params?.id)
  const playerId = Number(event.context.params?.playerId)
  await requireCampaignAccess(event, campaignId, { write: true })
  const owned = await prisma.player.findFirst({ where: { id: playerId, campaignId }, select: { id: true } })
  if (!owned) throw createError({ statusCode: 404, statusMessage: 'Personnage introuvable' })
  await prisma.player.update({ where: { id: playerId }, data: { userId: null, userName: null } })
  return { success: true }
})
