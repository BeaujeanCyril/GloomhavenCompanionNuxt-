<!-- pages/player/index.vue -->
<!-- Mes personnages : les campagnes où un personnage est rattaché à mon compte. -->
<script setup lang="ts">
const router = useRouter()
const { isDarkMode, initTheme } = useTheme()
const { isAuthenticated, initKeycloak, login } = useAuth()

interface CharacterEntry {
  key: string
  campaignId: number
  campaignName: string
  playerId: number
  playerName: string
  games: Array<{ scenarioId: number, scenarioName: string }>
}

interface CampaignLite {
  id: number
  companyName: string
  players: Array<{ id: number, name: string, isMine?: boolean }>
  campaignScenarios?: Array<{ scenarioId: number, isFinished: boolean, scenario?: { name?: string } | null }>
}

const isLoading = ref(true)
const error = ref<string | null>(null)
const entries = ref<CharacterEntry[]>([])

// Une partie est « en cours » si le MJ l'a ouverte (l'état de partie existe sur le serveur)
const isGameOpen = async (campaignId: number, scenarioId: number, playerId: number): Promise<boolean> => {
  try {
    const res = await $fetch<{ state: { players: Array<{ id: number }> } | null }>('/api/game-sync/state', {
      query: { campaignId, scenarioId }
    })
    return !!res.state?.players?.some(p => p.id === playerId)
  } catch {
    return false
  }
}

const load = async () => {
  isLoading.value = true
  error.value = null
  try {
    const campaigns = await $fetch<CampaignLite[]>('/api/campaigns')
    const list: CharacterEntry[] = []
    for (const c of campaigns) {
      for (const p of (c.players || []).filter(pl => pl.isMine)) {
        list.push({ key: `${c.id}-${p.id}`, campaignId: c.id, campaignName: c.companyName, playerId: p.id, playerName: p.name, games: [] })
      }
    }
    entries.value = list

    // Parties ouvertes : seulement les scénarios non terminés des campagnes concernées
    await Promise.all(list.map(async (entry) => {
      const campaign = campaigns.find(c => c.id === entry.campaignId)
      const open = (campaign?.campaignScenarios || []).filter(cs => !cs.isFinished)
      const checks = await Promise.all(open.map(async cs => (
        await isGameOpen(entry.campaignId, cs.scenarioId, entry.playerId)
          ? { scenarioId: cs.scenarioId, scenarioName: cs.scenario?.name || `Scénario ${cs.scenarioId}` }
          : null
      )))
      entry.games = checks.filter((g): g is { scenarioId: number, scenarioName: string } => g !== null)
    }))
  } catch (e) {
    const err = e as { data?: { statusMessage?: string } }
    error.value = err.data?.statusMessage || 'Impossible de charger vos personnages. Vérifiez votre connexion et réessayez.'
  } finally {
    isLoading.value = false
  }
}

onMounted(async () => {
  initTheme()
  await initKeycloak()
  if (!isAuthenticated.value) {
    login()
    return
  }
  await load()
})

const openGame = (entry: CharacterEntry, scenarioId: number) => {
  router.push({ path: `/player/${entry.campaignId}/${scenarioId}`, query: { playerId: entry.playerId } })
}
</script>

<template>
  <div
      class="min-h-screen p-4 transition-colors duration-300"
      :class="isDarkMode
        ? 'bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900'
        : 'bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50'">
    <div class="max-w-lg mx-auto">

      <div class="flex items-center justify-between mb-6">
        <button
            @click="router.push('/')"
            class="min-h-[44px] px-3 rounded-lg text-sm font-semibold transition-colors"
            :class="isDarkMode ? 'text-gray-300 hover:bg-white/10' : 'text-gray-700 hover:bg-gray-200'">
          ← Accueil
        </button>
        <button
            @click="load"
            :disabled="isLoading"
            class="min-h-[44px] px-3 rounded-lg text-sm font-semibold transition-colors disabled:opacity-50"
            :class="isDarkMode ? 'text-gray-300 hover:bg-white/10' : 'text-gray-700 hover:bg-gray-200'">
          ↻ Actualiser
        </button>
      </div>

      <div class="flex flex-col items-center mb-6">
        <img src="/img/General/gh.png" alt="Gloomhaven Logo" class="h-16 w-auto object-contain mb-3" />
        <h1 class="text-2xl font-bold" :class="isDarkMode ? 'text-white' : 'text-gray-800'">
          Mes personnages
        </h1>
      </div>

      <p v-if="isLoading" class="text-center py-10" :class="isDarkMode ? 'text-gray-400' : 'text-gray-600'">
        Chargement de vos personnages...
      </p>

      <div v-else-if="error" class="text-center py-6">
        <p class="text-sm mb-4 text-red-500" role="alert">{{ error }}</p>
        <button
            @click="load"
            class="min-h-[44px] px-6 rounded-xl font-semibold"
            :class="isDarkMode ? 'bg-amber-600 hover:bg-amber-500 text-white' : 'bg-indigo-600 hover:bg-indigo-500 text-white'">
          Réessayer
        </button>
      </div>

      <div
          v-else-if="entries.length === 0"
          class="text-center p-8 rounded-3xl"
          :class="isDarkMode ? 'bg-slate-800 border border-white/10' : 'bg-white border border-gray-200'">
        <p class="font-semibold mb-2" :class="isDarkMode ? 'text-white' : 'text-gray-800'">
          Aucun personnage n'est rattaché à votre compte.
        </p>
        <p class="text-sm" :class="isDarkMode ? 'text-gray-400' : 'text-gray-600'">
          Demandez au MJ de rattacher votre personnage à votre compte.
        </p>
      </div>

      <div v-else class="space-y-4">
        <div
            v-for="entry in entries"
            :key="entry.key"
            class="rounded-3xl p-5 shadow-2xl"
            :class="isDarkMode
              ? 'bg-gradient-to-br from-slate-800 to-slate-700 border border-white/10'
              : 'bg-white border border-gray-200'">
          <p class="text-sm" :class="isDarkMode ? 'text-gray-400' : 'text-gray-600'">
            Campagne : {{ entry.campaignName }}
          </p>
          <h2 class="text-2xl font-bold mb-4" :class="isDarkMode ? 'text-white' : 'text-gray-800'">
            {{ entry.playerName }}
          </h2>

          <template v-if="entry.games.length > 0">
            <button
                v-for="game in entry.games"
                :key="game.scenarioId"
                @click="openGame(entry, game.scenarioId)"
                class="w-full min-h-[44px] py-3 px-4 mb-2 rounded-xl font-semibold transition-all text-white"
                :class="isDarkMode
                  ? 'bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400'
                  : 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500'">
              ▶ Ouvrir la partie en cours : {{ game.scenarioName }}
            </button>
          </template>
          <p v-else class="text-sm" :class="isDarkMode ? 'text-gray-400' : 'text-gray-600'">
            Aucune partie en cours. Le MJ doit lancer un scénario, puis touchez « Actualiser ».
          </p>
        </div>
      </div>
    </div>
  </div>
</template>
