// WebSocket par scénario actif. Path : /_ws/game/<campaignId>/<scenarioId>
import { joinRoom, leaveRoom } from '~/server/utils/wsHub'
import prisma from '~/server/utils/db'
import { levelOf } from '~/server/utils/campaignAccess'

function parseIds(url: string | undefined): { campaignId: number; scenarioId: number } | null {
  if (!url) return null
  const m = url.match(/_ws\/game\/(\d+)\/(\d+)/)
  if (!m) return null
  const c = parseInt(m[1])
  const s = parseInt(m[2])
  if (isNaN(c) || isNaN(s)) return null
  return { campaignId: c, scenarioId: s }
}

type GamePeer = { send: (d: string) => void; close?: () => void; request?: { url?: string }; url?: string }

// Le pair doit presenter un jeton Keycloak valide (cyrion-core) avant de
// rejoindre la room : voir defineCyrionWebSocket.
export default defineCyrionWebSocket<GamePeer>({
  async authed(peer, user) {
    const url = peer.request?.url || peer.url || ''
    const ids = parseIds(String(url))
    if (!ids) {
      try { peer.send(JSON.stringify({ type: 'error', message: 'Invalid path' })) } catch {}
      peer.close?.()
      return
    }
    // Etre connecte ne suffit pas : il faut etre MJ, joueur de CETTE campagne, ou superadmin.
    const campaign = await prisma.campaign.findUnique({
      where: { id: ids.campaignId }, select: { ownerId: true, players: { select: { id: true, userId: true } } }
    })
    if (!campaign || !levelOf(user, campaign)) {
      try { peer.send(JSON.stringify({ type: 'error', message: 'Accès refusé' })) } catch {}
      peer.close?.()
      return
    }
    ;(peer as any)._campaignId = ids.campaignId
    ;(peer as any)._scenarioId = ids.scenarioId
    joinRoom(ids.campaignId, ids.scenarioId, peer as any)
    try { peer.send(JSON.stringify({ type: 'hello', ...ids })) } catch {}
  },
  leave(peer) {
    const c = (peer as any)._campaignId
    const s = (peer as any)._scenarioId
    if (typeof c === 'number' && typeof s === 'number') leaveRoom(c, s, peer as any)
  }
})
