// server/api/campaigns/[id].get.ts
import prisma from '~/server/utils/db'
import { present } from '~/server/utils/campaignAccess'
import { requireCampaignAccess } from '~/server/utils/campaignGuard'

export default defineEventHandler(async (event) => {
    const params = getRouterParams(event)
    const idParam = params.id

    const id = Number(idParam)

    if (!idParam || Number.isNaN(id)) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Invalid or missing id',
        })
    }

    // Avant tout acces a la base : « n'existe pas » et « pas pour vous » donnent la meme reponse.
    const { user, level } = await requireCampaignAccess(event, id)

    const campaign = await prisma.campaign.findUnique({
        where: { id },
        include: {
            players: true,
            campaignScenarios: {
                include: {
                    scenario: true,
                    game: {
                        include: {
                            monsterDeck: {
                                include: {
                                    cards: true
                                }
                            },
                            playerGames: true,
                            rounds: true
                        }
                    }
                }
            }
        },
    })

    // Cas "rien en DB" pour cet id
    if (!campaign) {
        throw createError({
            statusCode: 404,
            statusMessage: 'Campaign not found',
        })
    }

    return present(campaign, level, user.id)
})
