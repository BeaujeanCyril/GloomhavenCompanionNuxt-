// server/api/campaigns.get.ts
// Les campagnes de CE compte : celles qu'il anime, celles ou un personnage lui est rattache
// (le superadmin les voit toutes).
import prisma from '~/server/utils/db'
import { levelOf, present, visibleWhere } from '~/server/utils/campaignAccess'

export default defineEventHandler(async (event) => {
    const user = requireCyrionUser(event)
    const campaigns = await prisma.campaign.findMany({
        where: visibleWhere(user) as any,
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

    return campaigns.flatMap((c) => {
        const access = levelOf(user, c)
        return access ? [present(c, access.level, user.id)] : []
    })
})
