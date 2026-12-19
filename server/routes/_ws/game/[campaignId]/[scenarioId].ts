// WebSocket par scénario actif. Path : /_ws/game/<campaignId>/<scenarioId>
import { joinRoom, leaveRoom } from '~/server/utils/wsHub'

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
  authed(peer) {
    const url = peer.request?.url || peer.url || ''
    const ids = parseIds(String(url))
    if (!ids) {
      try { peer.send(JSON.stringify({ type: 'error', message: 'Invalid path' })) } catch {}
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
