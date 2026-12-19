// Transfert de la propriete d'une campagne (le « MJ qui la detient »).
//  - { self: true }   : le superadmin se l'attribue (c'est ainsi qu'on reprend une campagne d'avant les comptes) ;
//  - { playerId }     : le MJ (ou le superadmin) la confie au compte rattache a ce personnage.
// L'ancien proprietaire n'y a plus d'acces, sauf s'il y incarne un personnage.
import prisma from '~/server/utils/db'
import { requireCampaignAccess } from '~/server/utils/campaignGuard'

export default defineEventHandler(async (event) => {
  const campaignId = Number(event.context.params?.id)
  const { user } = await requireCampaignAccess(event, campaignId, { write: true })
  const body = await readBody<{ self?: unknown; playerId?: unknown }>(event)

  if (body?.self === true) {
    if (!user.isSuperAdmin) {
      throw createError({ statusCode: 403, statusMessage: "Seul un administrateur peut s'attribuer une campagne" })
    }
    await prisma.campaign.update({ where: { id: campaignId }, data: { ownerId: user.id, ownerName: user.username } })
    return { success: true, ownerName: user.username }
  }

  const playerId = Number(body?.playerId)
  if (!Number.isInteger(playerId)) {
    throw createError({ statusCode: 400, statusMessage: 'Indiquez le personnage dont le joueur devient MJ' })
  }
  const target = await prisma.player.findFirst({
    where: { id: playerId, campaignId }, select: { userId: true, userName: true }
  })
  if (!target) throw createError({ statusCode: 404, statusMessage: 'Personnage introuvable' })
  if (!target.userId) {
    throw createError({ statusCode: 409, statusMessage: "Ce personnage n'est rattaché à aucun compte : invitez d'abord le joueur" })
  }
  await prisma.campaign.update({ where: { id: campaignId }, data: { ownerId: target.userId, ownerName: target.userName } })
  return { success: true, ownerName: target.userName }
})
