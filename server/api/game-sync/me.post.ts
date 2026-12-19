// server/api/game-sync/me.post.ts
// Un joueur met a jour les stats de SON personnage uniquement.
import { getPlayerData, updatePlayerStats } from '~/server/utils/gameSync'
import { broadcast } from '~/server/utils/wsHub'
import { requireCampaignAccess } from '~/server/utils/campaignGuard'

const num = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? v : undefined)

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
    throw createError({ statusCode: 403, statusMessage: "Aucun personnage rattaché à votre compte dans cette campagne" })
  }

  const raw = await readBody<Record<string, unknown>>(event)
  // Seuls ces trois champs, et seulement des nombres : rien d'autre ne passe.
  const stats = { healthPoints: num(raw?.healthPoints), scenarioXp: num(raw?.scenarioXp), coins: num(raw?.coins) }

  if (!updatePlayerStats(campaignId, scenarioId, playerId, stats)) {
    throw createError({ statusCode: 404, statusMessage: 'Partie non trouvée ou personnage absent de la partie' })
  }

  broadcast(campaignId, scenarioId, { type: 'player.stats.updated', data: { playerId, stats } })
  return { success: true, playerData: getPlayerData(campaignId, scenarioId, playerId) }
})
