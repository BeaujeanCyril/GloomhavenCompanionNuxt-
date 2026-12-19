// server/api/game-sync/state.get.ts
// Endpoint pour que le Game Master (ou un joueur de la campagne) récupère l'état actuel
import { getGameState } from '~/server/utils/gameSync'
import { requireCampaignAccess } from '~/server/utils/campaignGuard'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const campaignId = Number(query.campaignId)
  const scenarioId = Number(query.scenarioId)

  if (!campaignId || !scenarioId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'campaignId et scenarioId requis'
    })
  }

  await requireCampaignAccess(event, campaignId)

  const state = getGameState(campaignId, scenarioId)

  return {
    success: true,
    state: state || null
  }
})
