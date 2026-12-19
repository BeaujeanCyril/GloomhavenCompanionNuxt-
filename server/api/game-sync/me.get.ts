// server/api/game-sync/me.get.ts
// Un joueur recupere SES donnees de partie (remplace l'ancien acces par code PIN).
import { getPlayerData } from '~/server/utils/gameSync'
import { requireCampaignAccess } from '~/server/utils/campaignGuard'
import prisma from '~/server/utils/db'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const campaignId = Number(query.campaignId)
  const scenarioId = Number(query.scenarioId)
  if (!campaignId || !scenarioId) {
    throw createError({ statusCode: 400, statusMessage: 'campaignId et scenarioId requis' })
  }

  const { playerIds } = await requireCampaignAccess(event, campaignId)
  const wanted = Number(query.playerId)
  const playerId = playerIds.includes(wanted) ? wanted : playerIds[0]
  if (!playerId) {
    throw createError({ statusCode: 404, statusMessage: "Aucun personnage rattaché à votre compte dans cette campagne" })
  }

  const player = await prisma.player.findUnique({ where: { id: playerId }, select: { id: true, name: true } })
  return {
    success: true,
    session: { campaignId, gameId: scenarioId, playerId, playerName: player?.name ?? '' },
    playerData: getPlayerData(campaignId, scenarioId, playerId) || null
  }
})
