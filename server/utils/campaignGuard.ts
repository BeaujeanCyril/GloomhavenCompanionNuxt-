// Garde des routes de campagne : charge la campagne et applique les regles de campaignAccess.ts.
import type { H3Event } from 'h3'
import prisma from '~/server/utils/db'
import { canWrite, levelOf, type Level } from '~/server/utils/campaignAccess'

export async function requireCampaignAccess(event: H3Event, campaignId: number, opts: { write?: boolean } = {}) {
  const user = requireCyrionUser(event)
  if (!Number.isInteger(campaignId) || campaignId <= 0) {
    throw createError({ statusCode: 400, statusMessage: 'ID de campagne invalide' })
  }
  const campaign = await prisma.campaign.findUnique({
    where: { id: campaignId },
    select: { id: true, ownerId: true, players: { select: { id: true, userId: true } } }
  })
  const access = campaign ? levelOf(user, campaign) : null
  // Meme reponse pour « n'existe pas » et « pas pour vous » : on ne revele rien.
  if (!campaign || !access) throw createError({ statusCode: 404, statusMessage: 'Campagne introuvable' })
  if (opts.write && !canWrite(access.level)) {
    throw createError({ statusCode: 403, statusMessage: 'Seul le MJ peut modifier cette campagne' })
  }
  return { user, campaign, level: access.level as Level, playerIds: access.playerIds }
}
