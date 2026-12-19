// composables/useGameSync.ts
// Composable pour la synchronisation des données de jeu via HTTP polling

interface Effect {
  id?: number
  name: string
}

export const useGameSync = () => {
  const isConnected = ref(false)
  const lastSync = ref<Date | null>(null)
  const lastError = ref<string | null>(null)
  let pollInterval: NodeJS.Timeout | null = null

  // Game Master: Envoyer l'état du jeu au serveur
  const syncGameState = async (campaignId: number, scenarioId: number, players: Array<{
    id?: number
    name: string
    healthPoints: number
    healthPointsMax: number
    scenarioXp: number
    coins: number
    effects?: Effect[]
  }>) => {
    try {
      await $fetch('/api/game-sync/update', {
        method: 'POST',
        body: {
          campaignId,
          scenarioId,
          players: players.map(p => ({
            id: p.id,
            name: p.name,
            healthPoints: p.healthPoints,
            healthPointsMax: p.healthPointsMax,
            scenarioXp: p.scenarioXp,
            coins: p.coins,
            effects: p.effects || []
          }))
        }
      })
      lastSync.value = new Date()
      isConnected.value = true
    } catch (error) {
      console.error('Erreur sync game state:', error)
      isConnected.value = false
    }
  }

  // Game Master: Récupérer l'état du jeu (avec les modifs des joueurs)
  const fetchGameState = async (campaignId: number, scenarioId: number) => {
    try {
      const response = await $fetch<{
        success: boolean
        state: {
          players: Array<{
            id: number
            name: string
            healthPoints: number
            healthPointsMax: number
            scenarioXp: number
            coins: number
            effects?: Effect[]
          }>
          lastUpdate: string
        } | null
      }>('/api/game-sync/state', {
        query: { campaignId, scenarioId }
      })
      return response.state
    } catch (error) {
      console.error('Erreur fetch game state:', error)
      return null
    }
  }

  // Game Master: Démarrer le polling pour les mises à jour des joueurs
  const startGMPolling = (
    campaignId: number,
    scenarioId: number,
    onUpdate: (players: Array<{
      id: number
      name: string
      healthPoints: number
      healthPointsMax: number
      scenarioXp: number
      coins: number
      effects?: Effect[]
    }>) => void,
    intervalMs: number = 2000
  ) => {
    stopPolling()

    pollInterval = setInterval(async () => {
      const state = await fetchGameState(campaignId, scenarioId)
      if (state && state.players) {
        onUpdate(state.players)
        lastSync.value = new Date(state.lastUpdate)
      }
    }, intervalMs)

    isConnected.value = true
  }

  // Joueur : le personnage est celui rattaché à son compte (cookie de session)
  interface PlayerContext {
    campaignId: number
    scenarioId: number
    playerId?: number
  }

  const meQuery = (ctx: PlayerContext) => ({
    campaignId: ctx.campaignId,
    scenarioId: ctx.scenarioId,
    ...(ctx.playerId ? { playerId: ctx.playerId } : {})
  })

  const errorMessage = (error: unknown, fallback: string): string => {
    const err = error as { data?: { statusMessage?: string }, statusMessage?: string }
    return err?.data?.statusMessage || err?.statusMessage || fallback
  }

  // Joueur: Récupérer ses données
  const fetchPlayerData = async (ctx: PlayerContext) => {
    try {
      const response = await $fetch<{
        success: boolean
        session: {
          campaignId: number
          gameId: number
          playerId: number
          playerName: string
        }
        playerData: {
          id: number
          name: string
          healthPoints: number
          healthPointsMax: number
          scenarioXp: number
          coins: number
          effects?: Effect[]
        } | null
      }>('/api/game-sync/me', { query: meQuery(ctx) })

      lastSync.value = new Date()
      isConnected.value = true
      lastError.value = null
      return response
    } catch (error) {
      console.error('Erreur fetch player data:', error)
      lastError.value = errorMessage(error, 'Impossible de joindre la partie. Vérifiez votre connexion.')
      isConnected.value = false
      return null
    }
  }

  // Joueur: Mettre à jour ses stats
  const updatePlayerStats = async (ctx: PlayerContext, stats: {
    healthPoints?: number
    scenarioXp?: number
    coins?: number
    effects?: Effect[]
  }) => {
    try {
      const response = await $fetch<{
        success: boolean
        playerData: {
          id: number
          name: string
          healthPoints: number
          healthPointsMax: number
          scenarioXp: number
          coins: number
          effects?: Effect[]
        }
      }>('/api/game-sync/me', {
        method: 'POST',
        query: meQuery(ctx),
        body: stats
      })

      lastSync.value = new Date()
      return response.playerData
    } catch (error) {
      console.error('Erreur update player stats:', error)
      return null
    }
  }

  // Joueur: Démarrer le polling pour les mises à jour du GM
  const startPlayerPolling = (
    ctx: PlayerContext,
    onUpdate: (playerData: {
      id: number
      name: string
      healthPoints: number
      healthPointsMax: number
      scenarioXp: number
      coins: number
      effects?: Effect[]
    }) => void,
    intervalMs: number = 2000
  ) => {
    stopPolling()

    pollInterval = setInterval(async () => {
      const response = await fetchPlayerData(ctx)
      if (response && response.playerData) {
        onUpdate(response.playerData)
      }
    }, intervalMs)

    isConnected.value = true
  }

  // Arrêter le polling
  const stopPolling = () => {
    if (pollInterval) {
      clearInterval(pollInterval)
      pollInterval = null
    }
    isConnected.value = false
  }

  // WebSocket : connecte /_ws/game/<campaignId>/<scenarioId> et déclenche
  // onTrigger à chaque event reçu. Le polling reste actif en parallèle (failsafe).
  // Retourne une fonction stop.
  const startGameWebSocket = (
    campaignId: number,
    scenarioId: number,
    onTrigger: () => void
  ): (() => void) => {
    if (typeof window === 'undefined') return () => {}
    const { authenticate } = useCyrionWs()
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const url = `${proto}//${window.location.host}/_ws/game/${campaignId}/${scenarioId}`
    let socket: WebSocket | null = null
    let stopped = false
    let reconnectAttempts = 0
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null
    let pingTimer: ReturnType<typeof setInterval> | null = null

    const cleanup = () => {
      if (pingTimer) { clearInterval(pingTimer); pingTimer = null }
      if (reconnectTimer) { clearTimeout(reconnectTimer); reconnectTimer = null }
    }

    const scheduleReconnect = () => {
      if (stopped || reconnectTimer) return
      const delay = Math.min(30_000, 500 * 2 ** Math.min(reconnectAttempts, 6))
      reconnectAttempts++
      reconnectTimer = setTimeout(() => {
        reconnectTimer = null
        connect()
      }, delay)
    }

    const connect = () => {
      if (stopped) return
      try {
        socket = new WebSocket(url)
      } catch {
        scheduleReconnect()
        return
      }
      socket.onopen = () => {
        reconnectAttempts = 0
        // La connexion est authentifiee par le cookie de session. Si elle ne l'est
        // pas, on renonce au temps reel : le polling reste la, et reessayer en
        // boucle ne servirait a rien.
        const current = socket
        if (current) {
          authenticate(current).then((ok) => { if (!ok) stopped = true })
        }
        if (pingTimer) clearInterval(pingTimer)
        pingTimer = setInterval(() => {
          if (socket && socket.readyState === WebSocket.OPEN) {
            try { socket.send('ping') } catch {}
          }
        }, 30_000)
      }
      socket.onmessage = (ev) => {
        try {
          const evt = JSON.parse(ev.data) as { type?: string }
          if (evt.type === 'hello' || evt.type === 'pong' || evt.type === 'error') return
          onTrigger()
        } catch {
          // ignore
        }
      }
      socket.onclose = () => {
        if (pingTimer) { clearInterval(pingTimer); pingTimer = null }
        socket = null
        scheduleReconnect()
      }
      socket.onerror = () => {
        // onclose suivra
      }
    }

    connect()

    return () => {
      stopped = true
      cleanup()
      if (socket) {
        try { socket.close() } catch {}
        socket = null
      }
    }
  }

  return {
    isConnected,
    lastSync,
    lastError,
    syncGameState,
    fetchGameState,
    fetchPlayerData,
    updatePlayerStats,
    startGMPolling,
    startPlayerPolling,
    stopPolling,
    startGameWebSocket
  }
}
