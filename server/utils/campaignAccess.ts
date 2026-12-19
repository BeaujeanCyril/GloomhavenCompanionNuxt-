// Qui a le droit de quoi sur une campagne : regles PURES (sans base ni Nitro), donc testables seules.
//
//  - admin  : superadmin, voit et gere TOUT (y compris les campagnes d'avant les comptes) ;
//  - owner  : le MJ qui a cree la campagne, ecrit et gere les invitations ;
//  - player : un compte rattache a un personnage de la campagne, lit et ne modifie que son personnage.
// Tout autre compte n'y a aucun acces, et la campagne lui est INVISIBLE (404, pas 403).

export interface Actor { id: string; isSuperAdmin: boolean; hasAppRole: boolean }
export interface CampaignFacts { ownerId: string | null; players: Array<{ id: number; userId: string | null }> }
export type Level = 'admin' | 'owner' | 'player'

export function levelOf(actor: Actor, campaign: CampaignFacts): { level: Level; playerIds: number[] } | null {
  const playerIds = campaign.players.filter(p => p.userId !== null && p.userId === actor.id).map(p => p.id)
  if (actor.isSuperAdmin) return { level: 'admin', playerIds }
  if (campaign.ownerId !== null && campaign.ownerId === actor.id) return { level: 'owner', playerIds }
  if (playerIds.length > 0) return { level: 'player', playerIds }
  return null
}

export const canWrite = (level: Level): boolean => level === 'admin' || level === 'owner'

/** Heberger (creer une campagne) est le droit du module : `gloomhaven.access`. */
export const canHost = (actor: Pick<Actor, 'hasAppRole'>): boolean => actor.hasAppRole

/** Filtre Prisma des campagnes visibles ; `undefined` = toutes (superadmin). */
export function visibleWhere(actor: Actor): object | undefined {
  if (actor.isSuperAdmin) return undefined
  return { OR: [{ ownerId: actor.id }, { players: { some: { userId: actor.id } } }] }
}

/**
 * Ce qu'un acteur a le droit de voir d'une campagne. Un joueur ne recoit ni l'identifiant
 * Keycloak de ses co-joueurs ni celui du MJ : seulement leurs noms et `isMine`.
 */
export function present<T extends { ownerId?: string | null; players: Array<{ userId?: string | null }> }>(
  campaign: T, level: Level, actorId: string
): T & { level: Level } {
  const manager = canWrite(level)
  const players = campaign.players.map(p => {
    const { userId, ...rest } = p as { userId?: string | null } & Record<string, unknown>
    return manager ? { ...rest, userId: userId ?? null, isMine: userId === actorId } : { ...rest, isMine: userId === actorId, linked: userId != null }
  })
  const { ownerId, ...others } = campaign as Record<string, unknown>
  return { ...others, ...(manager ? { ownerId: ownerId ?? null } : {}), players, level } as unknown as T & { level: Level }
}
